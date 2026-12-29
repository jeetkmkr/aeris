"use client";

import { Blinds, Sun } from "lucide-react";

import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";

import { useSimulationStore } from "@/providers/simulation-provider";

import {
  calculateSolarGain,
  getAutomaticCurtainPosition,
  getWindowDimensions,
} from "@/utils/solar";

export default function CurtainControls() {
  const room = useSimulationStore((state) => state.room);

  const devices = useSimulationStore((state) => state.devices);

  const updateDevices = useSimulationStore((state) => state.updateDevices);

  const live = useSimulationStore((s) => s.dataSource === "backend");
  const preview = useSimulationStore((s) => s.previewSun);
  const irradiance = preview?.flux ?? devices.solarIrradiance;
  const bays = useSimulationStore((s) => (s.lab ? 3 : 1));
  const windowSize = getWindowDimensions(room.length, room.height);

  const solarGain = calculateSolarGain(
    irradiance,
    windowSize.area * bays,
    devices.curtainOpenness,
    devices.curtainTransmittance,
  );

  const maximumGain = calculateSolarGain(
    irradiance,
    windowSize.area * bays,
    100,
    devices.curtainTransmittance,
  );

  const blockedHeat = Math.max(0, maximumGain - solarGain);

  function setOpenness(value: number) {
    updateDevices({
      curtainOpenness: value,
      curtainAutoMode: false,
    });
  }

  function toggleAutomatic(enabled: boolean) {
    updateDevices({
      curtainAutoMode: enabled,

      curtainOpenness: enabled
        ? getAutomaticCurtainPosition(irradiance, devices.curtainOpenness)
        : devices.curtainOpenness,
    });
  }

  return (
    <div className="mt-3 border-b border-white/10 pb-3">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Blinds size={21} strokeWidth={1.6} className="text-zinc-300" />

          <span className="font-medium">Curtains</span>
        </div>

        <span className="font-mono text-sm text-blue-400">{devices.curtainOpenness}%</span>
      </div>

      <Slider
        aria-label="Curtain openness"
        min={0}
        max={100}
        step={1}
        value={[devices.curtainOpenness]}
        onValueChange={(values) => setOpenness(values[0])}
      />

      <details className="mt-3">
        <summary>Sunlight &amp; automation {devices.curtainAutoMode ? " · Auto" : ""}</summary>
        <div className="mt-4 grid grid-cols-3 gap-1 rounded-lg border border-white/10 bg-black/20 p-1">
          {[
            { label: "Closed", value: 0 },
            { label: "Half", value: 50 },
            { label: "Open", value: 100 },
          ].map((preset) => (
            <button
              key={preset.value}
              onClick={() => setOpenness(preset.value)}
              aria-pressed={devices.curtainOpenness === preset.value}
              className={`rounded-md py-2 text-xs font-medium transition-colors ${
                devices.curtainOpenness === preset.value
                  ? "aeris-selected"
                  : "text-zinc-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between">
          <span className="text-sm text-zinc-300">Automatic control</span>

          <Switch
            aria-label="Automatic curtain control"
            checked={devices.curtainAutoMode}
            onCheckedChange={toggleAutomatic}
          />
        </div>

        <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.025] p-3">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sun size={16} className="text-amber-400" />

              <span className="text-xs text-zinc-400">Window irradiance</span>
            </div>

            <span className="font-mono text-xs text-amber-300">{Math.round(irradiance)} W/m²</span>
          </div>

          <p className="text-xs text-zinc-400">
            {preview || !live
              ? "Change the date, time or window direction to preview sunlight."
              : "Sunlight follows the ERA5 clock."}
          </p>
          <div className="mt-4 flex items-center justify-between">
            <span className="text-xs text-zinc-400">Est. solar gain</span>

            <span className="font-mono text-xs text-orange-300">{Math.round(solarGain)} W</span>
          </div>

          <div className="mt-2 flex items-center justify-between">
            <span className="text-xs text-zinc-400">Heat blocked</span>

            <span className="font-mono text-xs text-emerald-400">{Math.round(blockedHeat)} W</span>
          </div>
        </div>

        {devices.curtainAutoMode && (
          <div className="mt-3 rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-xs text-blue-300">
            Automatic sunlight control active
          </div>
        )}
      </details>
    </div>
  );
}
