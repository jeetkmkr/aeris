"use client";
import { useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { useQuery } from "@tanstack/react-query";
import type { Run } from "./live-panel";
import { request } from "./request";

type Point = {
  minute: number;
  utc: string;
  temp: number;
  outdoor: number;
  solar: number;
  energy: number;
  humidity: number;
};
type Series = { felt: number | null; comfortable: number; points: Point[] };
type Replay = { baseline: Series; alternative: Series };
const select = "block mt-2 w-full rounded-lg border border-white/15 bg-zinc-900 p-2 text-white";
const time = (p: Point) => p.utc.slice(0, 16).replace("T", " ");
const metrics = [
  ["temp", "Room temperature", "°C"],
  ["energy", "Cumulative electricity", "kWh"],
  ["humidity", "Indoor humidity", "% RH"],
  ["solar", "Outdoor irradiance", "W/m²"],
] as const;
export default function Reports({ run, compare }: { run: Run; compare: boolean }) {
  const actions = run.analysis.options
    .map((o) => o.action)
    .filter((a) => a !== "Keep settings" && run.analysis.trajectories[a]);
  const [action, setAction] = useState(
    actions.includes(run.analysis.recommended ?? "")
      ? run.analysis.recommended!
      : (actions[0] ?? "Keep settings"),
  );
  const [hours, setHours] = useState(6);
  const { id, revision, token } = run.session;
  const choice = compare ? action : "Keep settings";
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ["replay", id, revision, choice, hours],
    queryFn: () =>
      request<Replay>("/v2/rooms/" + id + "/replay", { revision, hours, action: choice }, token),
    staleTime: 300000,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const site = run.weather.site;
  const points = data?.baseline.points;
  const last = points?.at(-1);
  const other = data?.alternative.points.at(-1);
  return (
    <section className="space-y-5 pb-10">
      <div className="text-xs tracking-widest text-cyan-300 uppercase">
        ERA5 · {site.id} · {site.state} · {site.lat}° N, {site.lon}° E
      </div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            {compare ? "Compare scenarios" : "Room analytics"}
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Hourly weather · 10-minute samples · simulated results
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3 text-sm text-zinc-400">
          {compare && (
            <label className="min-w-0">
              Alternative
              <select className={select} value={action} onChange={(e) => setAction(e.target.value)}>
                {actions.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
          )}
          <label>
            Replay length
            <select
              className={select}
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
            >
              {[1, 3, 6, 12, 24].map((h) => (
                <option key={h} value={h}>
                  {h} h
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      {isFetching && <p role="status">Running historical simulation…</p>}
      {error && (
        <p role="alert" className="text-amber-300">
          {error.message}{" "}
          <button className="underline" onClick={() => refetch()}>
            Retry
          </button>
        </p>
      )}
      {data && points && last && other && (
        <>
          <p className="text-sm text-zinc-300">
            {time(points[0])} — {time(last)} UTC
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {[
              ["Final temperature", last.temp.toFixed(2) + " °C", other.temp.toFixed(2) + " °C"],
              [
                "Electricity used",
                last.energy.toFixed(3) + " kWh",
                other.energy.toFixed(3) + " kWh",
              ],
              [
                "Air + RH in range · min",
                data.baseline.comfortable + " / " + hours * 60,
                data.alternative.comfortable + " / " + hours * 60,
              ],
              [
                "Estimated feel + RH · min",
                data.baseline.felt === null
                  ? "Unoccupied"
                  : data.baseline.felt + " / " + hours * 60,
                data.alternative.felt === null
                  ? "Unoccupied"
                  : data.alternative.felt + " / " + hours * 60,
              ],
            ].map(([label, value, alt]) => (
              <div className="aeris-panel" key={label}>
                <p className="text-sm text-zinc-400">{label}</p>
                <p className="mt-2 text-2xl font-semibold text-cyan-200">{value}</p>
                {compare && <p className="mt-1 text-lg text-amber-200">{alt}</p>}
              </div>
            ))}
          </div>
          {compare && (
            <div className="space-y-2 text-sm">
              <span className="text-cyan-200">● Current settings</span> ·{" "}
              <span className="text-amber-200">● {action}</span>
              <p>
                Alternative uses {Math.abs(last.energy - other.energy).toFixed(3)} kWh{" "}
                {other.energy > last.energy ? "more" : "less"} and changes comfort by{" "}
                {data.alternative.comfortable - data.baseline.comfortable} min. Preview only. Room
                settings are unchanged.
              </p>
            </div>
          )}
          <div className="grid gap-4 lg:grid-cols-2">
            {metrics.map(([key, label, unit]) => {
              const second = compare && key !== "solar";
              const outdoor = !compare && key === "temp";
              return (
                <article key={key} className="aeris-panel min-w-0">
                  <h2 className="mb-4 font-semibold">
                    {label} · {unit}{" "}
                    {outdoor && <small className="text-amber-200"> / Outdoor</small>}
                  </h2>
                  <div className="h-52 text-xs">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={points.map((p, i) => ({
                          minute: p.minute,
                          utc: time(p),
                          base: p[key],
                          alt: outdoor ? p.outdoor : data.alternative.points[i][key],
                        }))}
                        margin={{ right: 16, top: 6 }}
                      >
                        <CartesianGrid vertical={false} stroke="#ffffff12" />
                        <XAxis
                          dataKey="minute"
                          tickFormatter={(m) => (m / 60).toFixed(1) + "h"}
                          minTickGap={25}
                        />
                        <YAxis
                          width={48}
                          domain={["auto", "auto"]}
                          tickFormatter={(n) => Number(n).toFixed(1)}
                        />
                        <Tooltip
                          contentStyle={{ background: "#10141a", border: "1px solid #334155" }}
                          labelFormatter={(_, items) => items[0]?.payload.utc + " UTC"}
                          formatter={(n) => Number(n).toFixed(3) + " " + unit}
                        />
                        <Line
                          dataKey="base"
                          name={key === "solar" ? "ERA5" : "Current settings"}
                          stroke="#67e8f9"
                          strokeWidth={2}
                          dot={false}
                          isAnimationActive={false}
                        />
                        {(second || outdoor) && (
                          <Line
                            dataKey="alt"
                            name={outdoor ? "Outdoor" : action}
                            stroke="#fcd34d"
                            strokeWidth={2}
                            dot={false}
                            isAnimationActive={false}
                          />
                        )}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="text-xs text-zinc-400">
            Comfort is counted each minute at {band(run.session.policy)}. Replay holds the chosen
            controls without further Autopilot decisions and uses the physics model with archived
            weather and the current occupancy. The simulator’s LightGBM forecast has a separate
            30-minute horizon.
          </p>
        </>
      )}
    </section>
  );
}

import { band } from "./comfort";
