"use client";

import { estimatePower } from "@/store/simulation-store";
import {
  Droplets,
  Zap,
  ArrowDownRight,
  ArrowUpRight,
  Minus,
} from "lucide-react";

import TemperatureChart from "./temperature-chart";
import EnergyChart from "./energy-chart";

import { useSimulationStore } from "@/providers/simulation-provider";

export default function AnalyticsPanel() {
  const environment = useSimulationStore((state) => state.environment);

  const forecast = useSimulationStore((state) => state.forecast);

  const dataSource = useSimulationStore((state) => state.dataSource);

  const devicesPower = useSimulationStore((s) => s.devices);
  const indoor = useSimulationStore((s) => s.environment.indoorTemperature);
  const lab = useSimulationStore((s) => s.lab);
  const power = estimatePower(devicesPower, indoor, lab);
  const energyMode = useSimulationStore((s) => s.viewMode === "energy");
  const difference =
    forecast.predictedTemperature - environment.indoorTemperature;

  const TrendIcon =
    difference < 0 ? ArrowDownRight : difference > 0 ? ArrowUpRight : Minus;

  return (
    <aside className="aeris-panel">
      {/* ROOM CONDITIONS */}

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Room conditions</h2>

        {dataSource === "mock" && (
          <span className="rounded-md border border-white/10 px-2 py-1 text-[10px] font-medium text-zinc-400">
            Demo
          </span>
        )}
      </div>

      <div className="mt-3 flex items-start gap-2">
        <span className="text-6xl font-semibold tracking-[-0.06em] tabular-nums">
          {environment.indoorTemperature.toFixed(1)}
        </span>

        <span className="mt-1 text-3xl font-medium">°C</span>
      </div>

      <p className="mt-2 text-xs text-zinc-400">
        Outdoor {environment.outdoorTemperature.toFixed(1)}°C
      </p>

      {/* HUMIDITY AND POWER */}

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="flex items-center gap-3">
          <Droplets
            size={26}
            strokeWidth={1.5}
            className="shrink-0 text-cyan-400"
          />

          <div>
            <p className="text-xs text-zinc-400">Humidity</p>

            <p className="mt-1 text-xl font-medium tabular-nums">
              {environment.humidity}%
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 border-l border-white/10 pl-3">
          <Zap
            size={25}
            strokeWidth={1.5}
            className="shrink-0 text-emerald-400"
          />

          <div>
            <p className="text-xs text-zinc-400">
              {dataSource === "mock" ? "Est. power" : "Power"}
            </p>

            <p className="mt-1 text-lg font-medium whitespace-nowrap tabular-nums">
              {dataSource === "mock"
                ? power.total + " W"
                : environment.power.toFixed(2) + " kW"}
            </p>
          </div>
        </div>
      </div>

      <div className="my-4 h-px bg-white/10" />

      {/* TEMPERATURE GRAPH */}

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Temperature</h2>

        <span className="font-mono text-xs text-zinc-400">°C</span>
      </div>

      <TemperatureChart />

      {/* FORECAST CARD */}

      <div className="mt-4 rounded-xl border border-emerald-300/30 bg-emerald-300/[0.065] px-4 py-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-blue-100">
            {forecast.forecastMinutes} min forecast
          </span>

          <span className="font-mono text-lg font-semibold text-white">
            {forecast.predictedTemperature.toFixed(1)}°C
          </span>
        </div>

        <div className="mt-2 flex items-center gap-1">
          <TrendIcon
            size={15}
            className={difference <= 0 ? "text-cyan-400" : "text-orange-400"}
          />

          <span
            className={`font-mono text-xs ${difference <= 0 ? "text-cyan-400" : "text-orange-400"}`}
          >
            {difference > 0 ? "+" : ""}
            {difference.toFixed(1)}°C
          </span>

          <span className="ml-1 text-xs text-zinc-400">from current</span>
        </div>
      </div>

      <div className="my-4 h-px bg-white/10" />

      {/* ENERGY CONSUMPTION */}

      {energyMode ? (
        <section>
          <h2 className="text-lg font-semibold">Device breakdown</h2>
          <p className="mt-1 text-xs text-zinc-400">
            Demo estimates · current settings
          </p>
          <div className="my-4 flex h-2 overflow-hidden rounded-full bg-white/10">
            {power.items.map((i) => (
              <div
                key={i.name}
                className="transition-[width] duration-300"
                style={{ background: i.color, width: i.share + "%" }}
              />
            ))}
          </div>
          {power.items.map((i) => (
            <div
              key={i.name}
              className="flex items-center gap-2 py-1.5 text-sm tabular-nums"
            >
              <span
                className="size-2 rounded-full"
                style={{ background: i.color }}
              />
              {i.name}
              <span className="ml-auto">{i.watts} W</span>
              <span className="w-16 text-right text-zinc-400">
                {i.share.toFixed(1)}%
              </span>
            </div>
          ))}
          <div className="mt-4 rounded-xl border border-emerald-300/20 bg-emerald-400/5 p-3">
            <p className="text-xs text-zinc-300">Next hour at constant power</p>
            <p className="mt-1 text-xl font-semibold text-emerald-300">
              {(power.total / 1000).toFixed(3)} kWh
            </p>
          </div>
        </section>
      ) : (
        <>
          <h2 className="text-lg font-semibold">
            {dataSource === "mock" ? "Demo energy history" : "Estimated energy"}
          </h2>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-4xl font-semibold tracking-tight tabular-nums">
              {environment.energy.toFixed(1)}
            </span>

            <span className="text-xl text-zinc-300">kWh</span>
          </div>

          <p className="mt-1 mb-4 text-xs text-zinc-400">
            Last 2 hours · 10-minute intervals
          </p>

          <EnergyChart />
        </>
      )}
    </aside>
  );
}
