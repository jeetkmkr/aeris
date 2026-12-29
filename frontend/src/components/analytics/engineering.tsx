import { useState } from "react";
import { Area, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Run } from "./live-panel";
import { Evaluation } from "./about";
import { targets, score, units, type Check } from "./verification";
import Climate from "./climate-report";
import physics from "./physics.json";

const title = "text-xl font-semibold text-white";
const card = "aeris-panel space-y-4";
const label = "text-xs tracking-widest text-emerald-200";
const names = ["Temperature", "Humidity", "Electricity"];
export function Bands({ base }: { base: Run["analysis"]["options"][number] }) {
  return (
    <div className="text-xs leading-5 text-zinc-300">
      <p className={label}>EMPIRICAL RANGES · 30 MIN</p>
      {targets.map((t, i) => (
        <div key={t} className="flex justify-between">
          <span>{names[i]}</span>
          {base[`low_${t}`].toFixed(i === 2 ? 3 : 2)} – {base[`high_${t}`].toFixed(i === 2 ? 3 : 2)}{" "}
          {i === 1 ? "% RH" : units[i]}
        </div>
      ))}
    </div>
  );
}
export function LiveCheck({ checks }: { checks: Check[] }) {
  const c = checks.filter((c) => c.observed).at(-1);
  return (
    <div className="rounded-lg bg-cyan-300/5 p-3 text-xs leading-5 text-cyan-100">
      <p className="font-semibold">30-minute forecast check</p>
      {c?.observed ? (
        <>
          <p>
            Minute {c.issued + 30} · predicted {c.prediction[0].toFixed(2)}°C
          </p>
          <p>
            Replay {c.observed[0].toFixed(2)}°C · error{" "}
            {Math.abs(c.observed[0] - c.prediction[0]).toFixed(2)}°C
          </p>
          {(c.weather || c.edited) && (
            <p className="text-amber-200">
              {[c.weather && "Weather or sunlight", c.edited && "Room settings"]
                .filter(Boolean)
                .join(" + ")}{" "}
              changed
            </p>
          )}
        </>
      ) : (
        <p>First result at minute 30. Keep playback running.</p>
      )}
      <p className="text-zinc-400">Open Engineering for the full comparison.</p>
    </div>
  );
}
export function Decision({ run }: { run: Run }) {
  const a = run.analysis;
  return (
    <div className="space-y-2 text-xs leading-5">
      <p>
        For occupied rooms, the simulator requires comfort at the end and for at least 27 of 30
        minutes. Manual ranking uses the selected priority ({run.session.policy.priority}). Energy
        minimizes kWh. Comfort favors forecasts near the target. Balanced weighs both. Empty rooms
        skip the comfort requirement.
      </p>
      <div className="max-h-72 overflow-auto">
        <table className="w-full text-left tabular-nums">
          <thead className="sticky top-0 bg-zinc-900">
            <tr>
              {["Action", "Comfort (min)", "kWh", "Decision"].map((t) => (
                <th className="p-2" key={t}>
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {a.options.map((o) => (
              <tr
                key={o.action}
                className={
                  o.action === a.recommended
                    ? "bg-emerald-300/10 text-emerald-200"
                    : "border-t border-white/10"
                }
              >
                <td className="p-2">{o.action}</td>
                <td>{o.minutes_in_band ?? "—"}</td>
                <td className="pr-2">{o.kWh?.toFixed(3) ?? "—"}</td>
                <td>
                  {o.action === a.recommended
                    ? "Selected"
                    : o.action === a.partial_action
                      ? "Preview only"
                      : o.reason}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
function download(run: Run, checks: Check[], latency: number) {
  const { session, analysis, weather } = run;
  const report = {
    model: "LightGBM N19",
    reference: "N21 simulated room",
    start: weather,
    currentWeather: session.weather,
    elapsedSeconds: session.seconds,
    currentRoom: session.ui,
    policy: session.policy,
    decisionLog: run.events,
    perceivedComfort: session.sensation,
    acMeter: session.meter,
    compressorWatts: session.loads.compressor_W,
    latestRequestMs: latency,
    targets,
    forecastMinutes: 30,
    checks,
    metrics: targets.map((target, i) => ({ target, ...score(checks, i) })),
    recommendation: analysis.recommended,
    explanation: analysis.explanation,
    options: analysis.options,
  };
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }),
  );
  link.download = "AERIS-" + weather.site.id + "-" + session.seconds + "s.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export default function Engineering({
  run,
  checks,
  latency,
}: {
  run?: Run;
  checks: Check[];
  latency: number;
}) {
  const [i, select] = useState(0);
  const [stable, filter] = useState(false);
  const done = checks.filter((c) => c.observed);
  const rows = done.filter((c) => !stable || (!c.edited && !c.weather));
  const stats = score(rows, i);
  const data = rows.map((c) => ({
    minute: c.issued + 30,
    Range: [c.low[i], c.high[i]],
    LightGBM: c.prediction[i],
    Replay: c.observed![i],
    Persistence: c.baseline[i],
  }));
  const unit = i === 1 ? "% RH" : units[i];
  return (
    <article className="mx-auto max-w-5xl space-y-6 py-6 text-sm leading-relaxed text-zinc-300">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className={label}>AERIS / ENGINEERING</p>
          <h1 className="mt-2 text-3xl font-semibold text-white">How close was the forecast?</h1>
        </div>
        {run && (
          <button
            className="rounded-full bg-emerald-200 px-4 py-2 font-semibold text-zinc-950"
            onClick={() => download(run, checks, latency)}
          >
            Download report · JSON
          </button>
        )}
      </div>
      <p>
        ERA5 supplies outdoor weather. Indoor readings come from a heat and moisture simulation.
        These comparisons measure agreement with that simulation. Field accuracy remains unverified.
      </p>
      <section className={card}>
        <div className="flex flex-wrap justify-between gap-3">
          <h2 className={title}>Replay verification</h2>
          <span className={label}>
            {run
              ? run.weather.site.id +
                " · " +
                run.session.seconds / 60 +
                " MIN · LAST UPDATE " +
                latency +
                " MS"
              : "NO ACTIVE RUN"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {names.map((n, j) => (
            <button
              key={n}
              aria-pressed={i === j}
              className="rounded-full border border-white/15 px-3 py-1 aria-pressed:border-cyan-200 aria-pressed:text-cyan-200"
              onClick={() => select(j)}
            >
              {n}
            </button>
          ))}
          <label className="ml-auto">
            <input type="checkbox" checked={stable} onChange={(e) => filter(e.target.checked)} />{" "}
            Unchanged inputs only
          </label>
        </div>
        <p>
          {rows.length} of {done.length} matched forecasts shown ·{" "}
          {done.filter((c) => c.weather).length} weather refreshes or sunlight changes ·{" "}
          {done.filter((c) => c.edited).length} with room edits
        </p>
        {stats ? (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                ["LightGBM", stats.model],
                ["Persistence", stats.baseline],
              ].map(([name, m]) =>
                typeof m === "string" ? null : (
                  <div key={String(name)}>
                    <p>{String(name)} MAE</p>
                    <strong className="text-2xl text-white">
                      {m.mae.toFixed(3)} {units[i]}
                    </strong>
                    <p>
                      RMSE {m.rmse.toFixed(3)} {units[i]}
                    </p>
                  </div>
                ),
              )}
              <div>
                <p>Inside empirical range</p>
                <strong className="text-2xl text-white">
                  {((100 * stats.covered) / stats.n).toFixed(1)}%
                </strong>
                <p>
                  {stats.covered} of {stats.n} outcomes
                </p>
              </div>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={data}>
                  <XAxis dataKey="minute" type="number" domain={["dataMin", "dataMax"]} unit="m" />
                  <YAxis domain={["auto", "auto"]} tickFormatter={(v) => Number(v).toFixed(2)} />
                  <Tooltip
                    contentStyle={{ background: "#14181d", border: "none" }}
                    labelFormatter={(v) => "Minute " + v + " · " + unit}
                  />
                  <Area
                    dataKey="Range"
                    stroke="none"
                    fill="#67e8f9"
                    fillOpacity={0.16}
                    isAnimationActive={false}
                  />
                  {["LightGBM", "Replay", "Persistence"].map((key, j) => (
                    <Line
                      key={key}
                      dataKey={key}
                      stroke={["#67e8f9", "#6ee7b7", "#fcd34d"][j]}
                      dot={{ r: 2 }}
                      isAnimationActive={false}
                    />
                  ))}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <p>
              <span className="text-cyan-200">LightGBM + shaded range</span> ·{" "}
              <span className="text-emerald-200">Simulated replay</span> ·{" "}
              <span className="text-amber-200">Persistence</span> · {unit} by elapsed minute
            </p>
          </>
        ) : (
          <p className="rounded-xl bg-white/5 p-5">
            {stable && done.length
              ? "No unchanged windows. Clear the filter or try a nighttime run."
              : "Start or resume Simulator and let 30 simulated minutes pass to see the first result."}
          </p>
        )}
        <p className="text-xs text-zinc-400">
          Each forecast is paired with the reading 30 minutes later. Persistence holds temperature,
          humidity or current power constant. Electricity covers just that half hour. Humidity
          errors use percentage points. Forecasts assume fixed inputs. Overlapping windows are
          correlated and the ranges can miss, especially after changes.
        </p>
      </section>
      {run && (
        <section className={card}>
          <h2 className={title}>Decision at minute {run.session.seconds / 60}</h2>
          <p>{run.analysis.explanation}</p>
          <Decision run={run} />
        </section>
      )}
      <section className={card}>
        <h2 className={title}>From weather to action</h2>
        <div className="grid gap-2 md:grid-cols-4">
          {[
            "ERA5 archive|3,000 Indian grid points · hourly Parquet",
            "FastAPI room|N21 heat and moisture balance · 10 s steps",
            "Two outputs|N19 forecasts the room. N21 compares actions.",
            "Next.js dashboard|Review alternatives and approve a change.",
          ].map((s, j) => (
            <div key={s} className="rounded-xl bg-white/5 p-4">
              <p className="mb-2 font-medium text-emerald-200">
                {j + 1} · {s.split("|")[0]} {j < 3 ? "→" : ""}
              </p>
              {s.split("|")[1]}
            </div>
          ))}
        </div>
        <p>
          Training used 2,090 sites and 100,320 examples. Validation used 449 sites and 10,776
          examples. The test partition had 461 sites. N20 reused test locations at new hours.
        </p>
      </section>
      <section className={card}>
        <h2 className={title}>What does the fan change?</h2>
        <p>
          For an occupied room, each fan step adds up to 0.35°C of estimated cooling sensation. The
          effect rises from zero at 22°C to full strength at 26°C. Above 50% humidity, each
          additional percentage point reduces the effect by 1%. Lab estimates average the five fan
          zones.
        </p>
        <p>
          These are assumptions for exploring controls. We have no measured airflow or occupant
          votes. The fan motor still adds heat and consumes electricity. N19 continues to forecast
          physical conditions. Autopilot uses the estimate when choosing airflow and deciding
          whether early AC startup can wait.
        </p>
      </section>
      <Climate />
      <Evaluation />
      <section className={card}>
        <h2 className={title}>Physics checks · {Object.keys(physics).length} passed</h2>
        {Object.entries(physics).map(([name, value]) => (
          <div key={name} className="flex justify-between gap-3 border-b border-white/10 pb-2">
            <span>{name}</span>
            <span className="text-emerald-200">{value}</span>
          </div>
        ))}
        <p className="text-xs">
          Recorded by ml/service/test_physics.py using the bedroom fixture and IN1795 on 15 May 2024
          at 07:30 and 21:30 IST. These check expected behavior. On 30 condensation cases,
          temperature range coverage fell to 43%.
        </p>
      </section>
      <section className={card}>
        <h2 className={title}>Local API performance</h2>
        <p>
          Median analysis latency across three requests per client on this machine. The live update
          timer above includes all browser requests for the last room update.
        </p>
        <div className="grid grid-cols-3 gap-3">
          {[451, 1719, 2809].map((v, j) => (
            <div key={v}>
              <p>{[1, 4, 8][j]} concurrent</p>
              <strong className="text-lg text-cyan-200">{v} ms</strong>
            </div>
          ))}
        </div>
        <p>
          Six simultaneous writes to one revision produced one success and five rejected conflicts.
          Rooms expire after 30 minutes of inactivity. This short local test cannot establish
          hosting capacity.
        </p>
      </section>
    </article>
  );
}
