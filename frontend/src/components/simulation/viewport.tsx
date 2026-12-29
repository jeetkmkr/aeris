"use client";

import { estimatePower, heaterWatts } from "@/store/simulation-store";
import dynamic from "next/dynamic";

import { useState } from "react";

import { Maximize, Minimize, RotateCcw, Mouse, LoaderCircle } from "lucide-react";

import { useSimulationStore } from "@/providers/simulation-provider";

import type { ViewMode } from "@/types/simulation";

const Scene = dynamic(() => import("./scene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3">
      <LoaderCircle size={30} className="animate-spin text-blue-400" />

      <p className="text-sm text-zinc-400">Loading 3D room</p>
    </div>
  ),
});

const modes: {
  id: ViewMode;
  label: string;
}[] = [
  { id: "3d", label: "3D View" },
  { id: "thermal", label: "Thermal" },
  { id: "energy", label: "Energy" },
];

export default function Viewport() {
  const devicesPower = useSimulationStore((s) => s.devices);
  const indoor = useSimulationStore((s) => s.environment.indoorTemperature);
  const lab = useSimulationStore((s) => s.lab);
  const power = estimatePower(devicesPower, indoor, lab);
  const viewMode = useSimulationStore((state) => state.viewMode);

  const setViewMode = useSimulationStore((state) => state.setViewMode);

  const room = useSimulationStore((state) => state.room);

  const [expanded, setExpanded] = useState(false);

  const [resetKey, setResetKey] = useState(0);

  return (
    <section
      className={`aeris-viewport min-w-0 ${
        expanded
          ? "fixed inset-0 z-50 h-dvh w-screen"
          : "relative h-[65dvh] min-h-[480px] lg:h-[calc(100dvh-64px)] lg:min-h-0"
      }`}
    >
      {/* SILVER AURA */}

      {expanded && <div className="aeris-aura" aria-hidden="true" />}

      {/* VIEW MODES */}

      <div className="view-tools absolute top-5 left-1/2 z-20 -translate-x-1/2">
        <div className="flex rounded-xl border border-white/15 bg-[#101011]/95 p-1 shadow-lg">
          {modes.map((mode) => (
            <button
              key={mode.id}
              onClick={() => setViewMode(mode.id)}
              aria-pressed={viewMode === mode.id}
              className={`rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-200 xl:px-7 ${
                viewMode === mode.id
                  ? "aeris-selected"
                  : "text-zinc-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* CAMERA CONTROLS */}

      <div className="camera-tools absolute top-5 right-4 z-20 flex items-center gap-2">
        <button
          aria-label="Reset camera"
          title="Reset camera"
          onClick={() => setResetKey((key) => key + 1)}
          className="rounded-lg border border-white/10 bg-black/20 p-2.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
        >
          <RotateCcw size={18} />
        </button>

        <button
          aria-label={expanded ? "Exit fullscreen" : "Fullscreen"}
          title="Toggle fullscreen"
          onClick={() => setExpanded(!expanded)}
          className="rounded-lg border border-white/10 bg-black/20 p-2.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
        >
          {expanded ? <Minimize size={18} /> : <Maximize size={18} />}
        </button>
      </div>

      {/* 3D RENDERING AREA */}

      <div className="absolute inset-0 cursor-grab active:cursor-grabbing">
        <Scene resetKey={resetKey} />
      </div>

      {/* VIEWPORT STATUS */}

      <div className="view-info absolute right-5 bottom-5 left-5 z-20 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 text-xs text-zinc-500 xl:flex">
            <Mouse size={15} />

            <span className="hidden sm:inline">Drag to rotate · Scroll to zoom</span>
          </div>
        </div>{" "}
        <div className="rounded-lg border border-white/10 bg-black/25 px-3 py-2 font-mono text-xs text-zinc-300">
          {room.length.toFixed(1)} × {room.width.toFixed(1)} × {room.height.toFixed(1)} m
        </div>
      </div>

      {viewMode === "thermal" && (
        <div className="view-legend pointer-events-none absolute top-20 left-1/2 z-20 w-64 max-w-[92%] -translate-x-1/2 rounded-xl border border-white/10 bg-[#101011]/95 px-4 py-2 text-xs text-zinc-200">
          <div className="text-center">Heat &amp; airflow · Illustrative</div>
          <div
            className="my-1.5 h-1.5 rounded-full"
            style={{
              background: "linear-gradient(90deg,#2367ef,#18c5da,#3a495e,#ffae41,#ff523f)",
            }}
          />
          <div className="flex justify-between text-[11px]">
            <span>Cooling</span>
            <span>Neutral</span>
            <span>Heating</span>
          </div>
          <div className="mt-2 flex justify-between gap-1 border-t border-white/10 pt-2 text-[11px] font-medium">
            {[
              {
                name: lab
                  ? "AC"
                  : devicesPower.heater
                    ? "Heater"
                    : devicesPower.autoSwing
                      ? "AC swing"
                      : "AC " + devicesPower.flapAngle + "°",
                color: devicesPower.heater ? "#ff6747" : "#25ddff",
                on: devicesPower.ac || heaterWatts(devicesPower, indoor) > 0,
              },
              { name: "Fan", color: "#cb93ff", on: devicesPower.fan },
              {
                name: lab ? "Lights" : "Return",
                color: "#ffbd45",
                on: lab ? devicesPower.lights : devicesPower.ac || devicesPower.fan,
              },
            ].map((item) => (
              <span
                key={item.name}
                className="flex items-center gap-1"
                style={{ color: item.on ? item.color : "#9096a0" }}
              >
                <span className="size-1.5 rounded-full bg-current" />
                {item.on ? item.name : item.name.split(" ")[0] + " off"}
              </span>
            ))}
          </div>
        </div>
      )}
      {viewMode === "energy" && (
        <div className="view-legend absolute top-20 left-1/2 z-20 -translate-x-1/2 rounded-full border border-white/10 bg-black/60 px-4 py-1.5 text-xs whitespace-nowrap text-zinc-300">
          <span className="text-zinc-400">Estimated load</span>{" "}
          <strong className="mx-2 text-emerald-300 tabular-nums">{power.total} W</strong> ·{" "}
          {(power.total / 1000).toFixed(3)} kWh in 1 h
        </div>
      )}
    </section>
  );
}
