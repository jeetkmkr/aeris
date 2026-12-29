"use client";
import SitePicker, { nearby } from "./site-picker";
import Engineering, { Bands, Decision, LiveCheck } from "./engineering";
import { record, type Check } from "./verification";
import { Comfort, Log, defaults, band, type DecisionEntry, type Policy } from "./comfort";
import { Duty } from "./duty";
import About from "./about";
import { useState, useEffect, useRef, useEffectEvent } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { env } from "@/config/env";
import { useSimulationApi, useSimulationStore } from "@/providers/simulation-provider";
import type { SimulationStore } from "@/store/simulation-store";

type Site = { id: string; state: string; lat: number; lon: number };
type Weather = {
  site: Site;
  utc: string;
  air_C: number;
  rh_pct: number;
  solar_W_m2: number;
  pressure_hPa: number;
};
type Snapshot = Pick<SimulationStore, "room" | "devices" | "lab" | "environment">;
type Session = {
  sensation: { feels_C: number; relief_C: number } | null;
  loads: { compressor_W: number; watts: { fan: number; heater: number } };
  meter: null | {
    running: number;
    enabled: number;
    starts: number;
    ac_kWh: number;
    compressor_kWh: number;
  };
  policy: Policy;
  decisions: DecisionEntry[];
  analysis?: Analysis;
  samples?: (Point & { humidity: number; solar: number })[];
  token: string;
  weather: Weather;
  id: string;
  revision: number;
  seconds: number;
  ui: Snapshot;
};
type Forecast = {
  action: string;
  eligible: boolean;
  reason: string;
  kWh: number | null;
  low_temp_30_C: number;
  low_rh_30_pct: number;
  low_energy_30_kWh: number;
  high_temp_30_C: number;
  high_rh_30_pct: number;
  high_energy_30_kWh: number;
  ml_temp_30_C: number;
  ml_energy_30_kWh: number;
  ml_rh_30_pct: number;
  minutes_in_band: number;
};
type Point = { minute: number; temp_C: number; next_kWh: number };
type Analysis = {
  recommended: string | null;
  partial_action: string | null;
  explanation: string;
  options: Forecast[];
  trajectories: Record<string, Point[]>;
};
export type Run = {
  events: DecisionEntry[];
  session: Session;
  weather: Weather;
  analysis: Analysis;
  key: string;
};

import { request } from "./request";
function release({ id, token }: Session) {
  void fetch(env.apiUrl + "/v2/rooms/" + id, {
    method: "DELETE",
    headers: { Authorization: "Bearer " + token },
    keepalive: true,
  }).catch(() => {});
}
function controls(s: Snapshot) {
  return JSON.stringify([s.room, s.devices, s.lab]);
}

function Plot({ points, energy = false }: { points: Point[]; energy?: boolean }) {
  return (
    <div className="h-32 text-xs text-zinc-400">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ right: 12, top: 8 }}>
          <XAxis dataKey="minute" minTickGap={20} unit="m" />
          <YAxis
            width={44}
            domain={["auto", "auto"]}
            tickFormatter={(n) => Number(n).toFixed(energy ? 2 : 1)}
          />
          <Tooltip
            contentStyle={{ background: "#17171b", border: "none" }}
            formatter={(n) => Number(n).toFixed(3)}
          />
          <Line
            dataKey={energy ? "next_kWh" : "temp_C"}
            name={energy ? "kWh" : "°C"}
            stroke={energy ? "#6ee7b7" : "#67e8f9"}
            strokeWidth={2}
            dot={points.length < 3}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

import Reports from "./reports";
export default function LivePanel({
  section,
  back,
  guided,
}: {
  section: string;
  back: () => void;
  guided: boolean;
}) {
  const api = useSimulationApi();
  const signature = useSimulationStore(controls);
  const labMode = useSimulationStore((s) => Boolean(s.lab));
  const source = useSimulationStore((s) => s.dataSource);
  const playing = useSimulationStore((s) => s.playback.isPlaying);
  const toggle = useSimulationStore((s) => s.updatePlayback);
  const [policy, setPolicy] = useState(defaults);
  const [pace, setPace] = useState(5);
  const [history, setHistory] = useState<Point[]>([]);
  const [setup, setSetup] = useState(true);
  const [notice, setNotice] = useState("");
  const panel = useRef<HTMLElement>(null);
  const pending = useRef(false);
  const [sites, setSites] = useState<Site[]>([]);
  const [site, setSite] = useState("IN1795");
  const [hour, setHour] = useState("2024-05-15T08:00");
  const [checks, setChecks] = useState<Check[]>([]);
  const [latency, setLatency] = useState(0);
  const [run, setRun] = useState<Run>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const current = useRef<Session | null>(null);
  const facing = useSimulationStore((s) => s.devices.windowFacing ?? 270);
  const preview = useSimulationStore((s) => s.previewSun);
  useEffect(() => {
    if ((!setup && source === "backend") || !site || !hour.endsWith(":00")) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      request<NonNullable<Snapshot["devices"]["sun"]>>(
        "/v2/sky?" + new URLSearchParams({ location_id: site, hour, facing: String(facing) }),
      )
        .then((value) => {
          if (!cancelled) api.setState({ previewSun: value });
        })
        .catch(() => {
          if (!cancelled) api.setState({ previewSun: undefined });
        });
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      api.setState({ previewSun: undefined });
    };
  }, [setup, site, hour, facing, api, source]);

  useEffect(() => {
    let active = true;
    request<Site[]>("/v2/locations")
      .then((list) => {
        if (active) setSites(list);
      })
      .catch(() => {
        if (active) setError("Weather archive offline. Check the API and reload.");
      });
    return () => {
      active = false;
      if (current.current) release(current.current);
    };
  }, []);
  const same =
    run &&
    source === "backend" &&
    site === run.weather.site.id &&
    hour === run.weather.utc.slice(0, 16);
  const fresh =
    same && run.key === signature && JSON.stringify(policy) === JSON.stringify(run.session.policy);
  const demoStarted = useRef(false);
  const startDemo = useEffectEvent(() => {
    if (!demoStarted.current) {
      demoStarted.current = true;
      void execute("start");
    }
  });
  useEffect(() => {
    if (guided && sites.length) startDemo();
  }, [guided, sites.length]);
  const tick = useEffectEvent((target: number) => {
    if (pending.current || !fresh || !run || !playing || document.hidden) return;
    const remaining = Math.min(target, guided ? 1200 : 86400) - run.session.seconds;
    if (remaining >= 600) void execute("advance", Math.min(3600, remaining));
  });
  useEffect(() => {
    if (!playing) return;
    if (!fresh || section !== "Simulator") {
      toggle({ isPlaying: false });
      return;
    }
    const start = performance.now();
    const origin = api.getState().playback.elapsedSeconds;
    // Derive time from the monotonic clock and serialize writes by revision.
    const timer = setInterval(
      () => tick(origin + 600 * Math.floor(((performance.now() - start) * 6) / (pace * 1000))),
      100,
    );
    const stop = () => {
      if (document.hidden) toggle({ isPlaying: false });
    };
    document.addEventListener("visibilitychange", stop);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [playing, pace, fresh, section, toggle, api]);
  async function execute(mode: "start" | "edit" | "advance" | "approve", advanceBy = 600) {
    if (pending.current) return;
    const started = performance.now();
    pending.current = true;
    if (mode !== "advance") toggle({ isPlaying: false });
    if (mode !== "advance") setNotice("");
    setBusy(true);
    setError("");
    const before = api.getState();
    const { room, devices, lab } = before;
    try {
      const weather =
        mode === "start"
          ? await request<Weather>(
              "/v2/weather?" + new URLSearchParams({ location_id: site, hour }),
            )
          : run!.session.weather;
      if (weather.solar_W_m2 < 0)
        throw Error("Solar input outside engine limits. Choose another hour.");
      const ui = {
        room,
        lab,
        devices: { ...devices, solarIrradiance: Math.min(1000, weather.solar_W_m2) },
        environment: {
          ...before.environment,
          outdoorTemperature: weather.air_C,
          outdoorHumidity: weather.rh_pct,
          indoorTemperature: 26.4,
          humidity: 62,
          energy: 0,
        },
      };
      let session: Session;
      if (mode === "start") {
        session = await request<Session>("/v2/rooms", {
          ui,
          policy,
          analyze: true,
          pressure_hPa: weather.pressure_hPa,
          location_id: site,
          hour,
        });
        if (current.current) release(current.current);
        current.current = session;
      } else {
        const { id, revision, seconds, token } = run!.session;
        session = await request<Session>(
          "/v2/rooms/" + id + (mode === "approve" ? "/approve" : "/event"),
          mode === "approve"
            ? {
                revision,
                analyze: true,
                action: run!.analysis.recommended,
                priority: policy.priority,
              }
            : {
                revision,
                policy,
                analyze: true,
                at_seconds: seconds + (mode === "advance" ? advanceBy : 0),
                ui: mode === "edit" ? { ...ui, environment: before.environment } : undefined,
              },
          token,
        );
        session.token = token;
      }
      const analysis =
        session.analysis ??
        (await request<Analysis>(
          "/v2/rooms/" + session.id + "/analyze",
          {
            revision: session.revision,
            priority: policy.priority,
          },
          session.token,
        ));
      if (current.current?.id !== session.id) return;
      const latest = api.getState();
      if (latest.environment !== before.environment) {
        release(session);
        current.current = null;
        setRun(undefined);
        return;
      }
      const dirty = controls(latest) !== controls(before);
      const local = new Date(
        Date.parse(session.weather.utc) + (330 + (session.seconds % 3600) / 60) * 60000,
      );
      session.ui.devices.daylightHour = local.getUTCHours() + local.getUTCMinutes() / 60;
      const base = analysis.options.find((o) => o.action === "Keep settings");
      if (!base || !Number.isFinite(base.ml_temp_30_C))
        throw Error("No forecast for these conditions. Choose another scenario.");
      api.setState({
        ...session.ui,
        ...(dirty ? { room: latest.room, devices: latest.devices, lab: latest.lab } : {}),
        dataSource: "backend",
        playback: {
          ...latest.playback,
          isPlaying:
            !dirty &&
            (mode === "start" || latest.playback.isPlaying) &&
            session.seconds < 86400 &&
            !(guided && session.seconds >= 1200),
          elapsedSeconds: session.seconds,
          durationSeconds: 86400,
        },
        forecast: {
          model: "lightgbm",
          forecastMinutes: 30,
          predictedTemperature: base.ml_temp_30_C,
        },
      });
      setLatency(Math.round(performance.now() - started));
      setChecks((prev) => record(prev, mode, session, base));
      const events: DecisionEntry[] = mode === "start" ? [] : [...(run?.events ?? [])];
      if (mode === "start" || mode === "edit")
        events.push({
          minute: session.seconds / 60,
          action: policy.mode === "auto" ? "Autopilot" : "Manual",
          reason:
            (mode === "start" ? "Run started" : "Settings updated") +
            " · " +
            band(policy) +
            " · " +
            policy.priority,
          delta: null,
        });
      events.push(...session.decisions);
      setRun({
        events,
        session,
        analysis,
        weather: mode === "start" ? weather : run!.weather,
        key: controls(session.ui),
      });
      const sample = {
        minute: session.seconds / 60,
        temp_C: session.ui.environment.indoorTemperature,
        next_kWh: session.ui.environment.energy,
      };
      setHistory((prev) =>
        mode === "start"
          ? [sample]
          : [
              ...prev.filter((p) => p.minute < sample.minute),
              ...(session.samples ?? []),
              sample,
            ].slice(-37),
      );
      if (mode === "start") {
        setSetup(false);
        panel.current?.scrollTo(0, 0);
      }
      if (mode === "approve") setNotice("Applied · " + run!.analysis.recommended);
      if (mode === "edit") setNotice("Room updated");
      if (session.seconds >= 86400) setNotice("24-hour run complete");
    } catch (e) {
      toggle({ isPlaying: false });
      if (mode === "start" || (e instanceof Error && /expired|changed. Start/.test(e.message))) {
        setRun(undefined);
        setSetup(true);
      }
      setError(
        e instanceof TypeError
          ? "API disconnected. Check port 8000 and retry."
          : e instanceof Error
            ? e.message
            : "Run failed",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  const base = run?.analysis.options.find((o) => o.action === "Keep settings");
  if (section === "Engineering")
    return <Engineering run={run} checks={run ? checks : []} latency={latency} />;
  if (section === "About") return <About />;
  if (section !== "Simulator")
    return fresh && run ? (
      <Reports
        key={run.session.id + ":" + run.session.revision}
        run={run}
        compare={section === "Compare"}
      />
    ) : (
      <div className="aeris-panel mx-auto mt-16 max-w-lg space-y-4">
        <h1 className="text-2xl">{section}</h1>
        <p>Start an ERA5 run or apply your changes to explore this room.</p>
        <button className="text-cyan-300" onClick={back}>
          Open simulator →
        </button>
      </div>
    );
  const air = run?.session.ui.environment;
  const elapsed = (run?.session.seconds ?? 0) / 60;
  const clock = run
    ? new Date(Date.parse(run.weather.utc) + elapsed * 60000).toLocaleString("en-GB", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
  const button =
    "w-full rounded-lg border border-white/15 bg-white/5 px-2 py-2 text-sm hover:bg-white/10 disabled:opacity-50";
  const primary = button + " !bg-emerald-200 !text-zinc-950 font-semibold";
  const ready = run && fresh && !setup;
  const rec = run?.analysis.recommended;
  const completed = elapsed >= 1440;
  function changeSetup() {
    toggle({ isPlaying: false });
    setSetup(true);
    setError("");
    setNotice("");
    panel.current?.scrollTo(0, 0);
  }
  function play() {
    if (playing) {
      toggle({ isPlaying: false });
      return;
    }
    if (setup || !same || completed || Boolean(run?.session.ui.lab) !== labMode)
      void execute("start");
    else if (!fresh) void execute("edit");
    else toggle({ isPlaying: true });
  }
  const comfort = (
    <Comfort
      value={policy}
      disabled={busy && !playing}
      change={(next) => {
        toggle({ isPlaying: false });
        setPolicy(next);
      }}
    />
  );
  const speed = (
    <label className="flex items-center justify-between gap-2 text-xs text-zinc-300">
      One simulated hour
      <select
        aria-label="Playback speed"
        className="rounded-lg border border-white/10 px-2 py-1.5"
        value={pace}
        onChange={(e) => setPace(Number(e.target.value))}
      >
        {[5, 10, 20, 30, 60].map((t) => (
          <option key={t} value={t}>
            {t} seconds
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <aside ref={panel} id="run-panel" className="aeris-panel space-y-3 text-sm">
      {setup || !run || source !== "backend" ? (
        <>
          <h2 className="text-xl font-semibold">Set up a simulation</h2>
          <p className="text-xs leading-relaxed text-zinc-400">
            Choose an ERA5 weather point. The room starts at 26.4°C and 62% humidity.
          </p>
          <fieldset disabled={busy} className="min-w-0 space-y-4">
            <SitePicker sites={sites} site={site} choose={setSite} hour={hour} setHour={setHour} />
            {preview && (
              <p className="text-xs text-amber-100">
                Window preview ·{" "}
                {preview.altitude < -6
                  ? "Night"
                  : preview.altitude < 3
                    ? "Twilight"
                    : preview.altitude < 22
                      ? preview.azimuth < 180
                        ? "Morning"
                        : "Evening"
                      : preview.azimuth < 180
                        ? "Morning"
                        : "Afternoon"}{" "}
                · {preview.flux.toFixed(0)} W/m²
              </p>
            )}
            {comfort}
            {speed}
            <button
              id="play-control"
              disabled={!sites.length || !site || !hour || !hour.endsWith(":00")}
              className={primary}
              onClick={play}
            >
              {busy ? "Loading room…" : "Start simulation"}
            </button>
            {hour && !hour.endsWith(":00") && <p>Choose a whole UTC hour.</p>}
            {run && source === "backend" && (
              <button
                className={button}
                onClick={() => {
                  setSite(run.weather.site.id);
                  setHour(run.weather.utc.slice(0, 16));
                  setSetup(false);
                }}
              >
                Back to current run
              </button>
            )}
          </fieldset>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2">
            <strong>{nearby(site)}</strong>
            <button className="text-xs text-emerald-200 underline" onClick={changeSetup}>
              Change run
            </button>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/25 p-3">
            <div className="flex justify-between text-xs text-emerald-200">
              <span role="status">
                {playing ? "● Playing" : completed ? "Complete" : busy ? "Updating…" : "Paused"}
              </span>
              <span>
                {Math.floor(elapsed / 60)}h {elapsed % 60}m elapsed
              </span>
            </div>
            <div className="mt-2 text-xl font-medium">{clock} IST</div>
            {history.length > 1 && (
              <div className="mt-2 flex items-center gap-2">
                <svg
                  role="img"
                  aria-label="Live temperature trend"
                  viewBox="0 0 180 33"
                  className="h-8 min-w-0 flex-1"
                  preserveAspectRatio="none"
                >
                  <polyline
                    fill="none"
                    stroke="#6ee7b7"
                    strokeWidth="2"
                    points={history
                      .map((v, i) => {
                        const temps = history.map((h) => h.temp_C);
                        const lo = Math.min(...temps);
                        const span = Math.max(0.1, Math.max(...temps) - lo);
                        return [
                          2 + (i * 176) / (history.length - 1),
                          30 - (27 * (v.temp_C - lo)) / span,
                        ].join(",");
                      })
                      .join(" ")}
                  />
                </svg>
                <span className="text-xs text-zinc-300">°C trend</span>
              </div>
            )}
            <progress
              aria-label="Day progress"
              className="mt-2 h-1 w-full accent-emerald-300"
              value={elapsed}
              max={1440}
            />
          </div>
          {comfort}
          {speed}
          <div className="flex gap-2">
            <button
              id="play-control"
              disabled={busy && !playing}
              className={primary}
              onClick={play}
            >
              {playing
                ? "Pause"
                : completed
                  ? "Restart"
                  : !fresh
                    ? Boolean(run.session.ui.lab) !== labMode
                      ? "New room"
                      : "Apply edits"
                    : "Resume"}
            </button>
            <button
              className={button}
              disabled={!!(playing || busy || !fresh || completed)}
              onClick={() => execute("advance")}
            >
              +10 min
            </button>
          </div>
          {!fresh && (
            <p className="text-amber-200">Settings changed. Apply edits to refresh the forecast.</p>
          )}
          {notice && (
            <p role="status" className="text-emerald-200">
              {notice}
            </p>
          )}
          <Log events={run.events} start={run.weather.utc} />
          {ready && air && base && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-xs text-zinc-400">Room · simulated</p>
                  <strong className="text-2xl">{air.indoorTemperature.toFixed(2)}°C</strong>
                  <p>{air.humidity.toFixed(1)}% RH</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-400">Electricity used</p>
                  <strong className="text-xl">{air.energy.toFixed(3)} kWh</strong>
                  <p>{air.power.toFixed(2)} kW now</p>
                </div>
              </div>
              <div className="rounded-lg border border-white/10 p-3 text-xs">
                <p className="flex justify-between">
                  <strong>
                    Fan{" "}
                    {run.session.ui.devices.fan
                      ? "· speed " + run.session.ui.devices.fanSpeed + "/5"
                      : "off"}
                  </strong>
                  <span>
                    {run.session.loads.watts.fan} W · Heater {run.session.loads.watts.heater} W
                  </span>
                </p>
                {run.session.sensation ? (
                  <div className="my-2 rounded-lg bg-cyan-200/5 p-2">
                    <p className="flex justify-between text-cyan-200">
                      Estimated feel <strong>{run.session.sensation.feels_C.toFixed(2)}°C</strong>
                    </p>
                    <p className="mt-1">
                      Fan effect · {run.session.sensation.relief_C.toFixed(2)}°C cooler than still
                      air
                    </p>
                    <p className="mt-1 text-zinc-400">
                      Illustrative airflow estimate · air temperature stays separate.
                    </p>
                  </div>
                ) : (
                  <p>No occupants · no comfort estimate</p>
                )}
                <p className="mt-1 text-zinc-400">
                  {policy.mode === "auto"
                    ? run.session.ui.devices.heater
                      ? "Heating active · fan locked off"
                      : "Autopilot adjusts airflow as the room warms."
                    : "Manual airflow · change speed and apply edits."}
                </p>
              </div>
              <Duty session={run.session} />
              <LiveCheck checks={checks} />
              {run.session.ui.devices.sun && (
                <p className="text-xs text-amber-100">
                  Sun {run.session.ui.devices.sun.altitude.toFixed(1)}° elevation ·{" "}
                  {run.session.ui.devices.sun.azimuth.toFixed(0)}° azimuth
                  <br />
                  Window {run.session.ui.devices.sun.flux.toFixed(0)} W/m² · direct{" "}
                  {run.session.ui.devices.sun.beam.toFixed(0)} W/m²
                </p>
              )}
              <div className="rounded-xl border border-emerald-200/25 bg-emerald-200/5 p-3">
                <p className="mb-1 text-xs font-semibold tracking-wide text-emerald-200">
                  {policy.mode === "auto" ? "ALTERNATIVE · PREVIEW ONLY" : "RECOMMENDATION"}
                </p>
                <strong>
                  {rec ??
                    (run.analysis.partial_action
                      ? "Preview · " + run.analysis.partial_action
                      : "No eligible action")}
                </strong>
                <p className="my-2 text-xs leading-relaxed text-zinc-300">
                  {run.analysis.explanation}
                </p>
                {policy.mode === "auto" ? (
                  <p className="text-xs text-zinc-400">
                    Autopilot evaluates thermostat and shade settings separately. See the log for
                    applied changes.
                  </p>
                ) : rec && rec !== "Keep settings" ? (
                  <button
                    className={button}
                    disabled={busy && !playing}
                    onClick={() => {
                      if (playing) {
                        toggle({ isPlaying: false });
                        return;
                      }
                      void execute("approve");
                    }}
                  >
                    {playing ? "Pause to review" : "Apply recommendation"}
                  </button>
                ) : (
                  <p className="text-xs text-zinc-400">
                    {rec ? "No changes needed." : "Preview only. No changes can be applied."}
                  </p>
                )}
              </div>
              <details>
                <summary className="cursor-pointer text-xs text-emerald-200">
                  Why this choice? Compare options
                </summary>
                <Decision run={run} />
              </details>
              <p className="text-xs text-zinc-300">
                ERA5 · {air.outdoorTemperature.toFixed(1)}°C outdoors ·{" "}
                {air.outdoorHumidity.toFixed(1)}% RH · {run.session.weather.solar_W_m2.toFixed(0)}{" "}
                W/m²
              </p>
              <div className="rounded-lg border border-white/10 p-3">
                <p className="text-xs text-emerald-200">LightGBM N19 · next 30 min</p>
                <p className="mt-1">
                  {base.ml_temp_30_C.toFixed(2)}°C · {base.ml_rh_30_pct.toFixed(1)}% RH ·{" "}
                  {base.ml_energy_30_kWh.toFixed(3)} kWh
                </p>
              </div>
              <Bands base={base} />
              <h2 className="font-semibold">Live history · elapsed minutes</h2>
              <p className="text-xs text-zinc-400">Temperature · °C</p>
              <Plot points={history} />
              <p className="text-xs text-zinc-400">Energy used · kWh</p>
              <Plot points={history} energy />
            </>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-amber-300/10 p-2 text-amber-200">
          {error}
        </p>
      )}
    </aside>
  );
}
