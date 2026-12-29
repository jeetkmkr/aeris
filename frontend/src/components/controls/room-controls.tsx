"use client";

import { calls } from "@/store/lab";
import { Flame, Wifi, WifiOff } from "lucide-react";
import { heaterWatts } from "@/store/simulation-store";
import { changeCount, replaceAt, type Lab } from "@/store/lab";
import CurtainControls from "./curtain-controls";

import {
  AirVent,
  Fan,
  Lightbulb,
  Monitor,
  Users,
  Minus,
  Plus,
  RotateCcw,
} from "lucide-react";

import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";

import { useSimulationStore } from "@/providers/simulation-provider";

const presets = [
  {
    name: "Studio",
    length: 4.2,
    width: 3.8,
    height: 2.8,
  },
  {
    name: "Hostel Room",
    length: 3.6,
    width: 3.2,
    height: 2.8,
  },
  {
    name: "Bedroom",
    length: 4.8,
    width: 4.2,
    height: 3,
  },
];

interface StepperProps {
  value: number;
  min: number;
  max: number;
  unit?: string;
  label: string;
  onChange: (value: number) => void;
}

function Stepper({
  value,
  min,
  max,
  unit = "",
  label,
  onChange,
}: StepperProps) {
  return (
    <div className="flex h-9 items-center overflow-hidden rounded-lg border border-white/15 bg-white/[0.03]">
      <button
        aria-label={`Decrease ${label}`}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        className="flex h-full w-9 items-center justify-center transition-colors hover:bg-white/10 disabled:opacity-30"
      >
        <Minus size={15} />
      </button>

      <span className="min-w-14 text-center font-mono text-sm font-medium">
        {value}
        {unit}
      </span>

      <button
        aria-label={`Increase ${label}`}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        className="flex h-full w-9 items-center justify-center transition-colors hover:bg-white/10 disabled:opacity-30"
      >
        <Plus size={15} />
      </button>
    </div>
  );
}

interface DimensionProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

function DimensionControl({
  label,
  value,
  min,
  max,
  onChange,
}: DimensionProps) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <label className="w-14 shrink-0 text-sm font-medium text-zinc-200">
          {label}
        </label>

        <Slider
          aria-label={label}
          value={[value]}
          min={min}
          max={max}
          step={0.1}
          onValueChange={(values) => onChange(values[0])}
          className="min-w-0 flex-1"
        />
      </div>

      <div className="flex h-8 w-20 items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/[0.03] px-2">
        <input
          key={value}
          aria-label={`${label} in metres`}
          type="number"
          min={min}
          max={max}
          step={0.1}
          defaultValue={value.toFixed(1)}
          onBlur={(event) => {
            const next = event.currentTarget.valueAsNumber;

            if (!Number.isFinite(next)) {
              event.currentTarget.value = value.toFixed(1);
              return;
            }

            const bounded = Math.min(max, Math.max(min, next));

            const rounded = Number(bounded.toFixed(1));

            event.currentTarget.value = rounded.toFixed(1);
            onChange(rounded);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
            }
          }}
          className="w-full min-w-0 [appearance:textfield] bg-transparent text-center font-mono text-sm outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />

        <span className="text-xs text-zinc-400">m</span>
      </div>
    </div>
  );
}

export default function RoomControls() {
  const room = useSimulationStore((state) => state.room);
  const devices = useSimulationStore((state) => state.devices);
  const indoor = useSimulationStore((s) => s.environment.indoorTemperature);
  const heat = heaterWatts(devices, indoor);

  const updateRoom = useSimulationStore((state) => state.updateRoom);

  const updateDevices = useSimulationStore((state) => state.updateDevices);

  const resetSimulation = useSimulationStore((state) => state.resetSimulation);

  const area = room.length * room.width;
  const volume = area * room.height;

  const lab = useSimulationStore((s) => s.lab);
  const selectPreset = useSimulationStore((s) => s.selectPreset);
  const currentPreset = lab
    ? "Computer Lab"
    : (presets.find(
        (preset) =>
          preset.length === room.length &&
          preset.width === room.width &&
          preset.height === room.height,
      )?.name ?? "Custom");

  return (
    <aside className="aeris-panel">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xl font-semibold">Room setup</h2>

        <button
          aria-label="Reset simulation"
          title="Reset simulation"
          onClick={resetSimulation}
          className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <RotateCcw size={16} />
        </button>
      </div>

      <label className="mb-3 block text-xs text-zinc-400">Window facing
      <select aria-label="Window facing" className="mt-1 block w-full rounded-lg border border-white/15 p-2 text-sm text-white" value={devices.windowFacing??270} onChange={e=>updateDevices({windowFacing:Number(e.target.value)})}>
      {["North","North-east","East","South-east","South","South-west","West","North-west"].map((v,i)=><option key={v} value={i*45}>{v} · {i*45}°</option>)}</select></label>
      <select
        aria-label="Room preset"
        value={currentPreset}
        onChange={(event) => {
          if (event.target.value === "Computer Lab") {
            selectPreset(null);
            return;
          }
          const preset = presets.find(
            (item) => item.name === event.target.value,
          );

          if (preset) {
            selectPreset({
              length: preset.length,
              width: preset.width,
              height: preset.height,
            });
          }
        }}
        className="mb-4 h-10 w-full cursor-pointer rounded-lg border border-white/15 bg-[#191d23] px-3 text-sm text-white outline-none focus:border-blue-500"
      >
        {presets.map((preset) => (
          <option key={preset.name} value={preset.name}>
            {preset.name}
          </option>
        ))}

        <option value="Computer Lab">Computer Lab</option>
        <option value="Custom" disabled>
          Custom
        </option>
      </select>
      {lab ? (
        <LabControls lab={lab} />
      ) : (
        <>
          <div className="space-y-2">
            <DimensionControl
              label="Length"
              value={room.length}
              min={2}
              max={10}
              onChange={(length) => updateRoom({ length })}
            />

            <DimensionControl
              label="Width"
              value={room.width}
              min={2}
              max={10}
              onChange={(width) => updateRoom({ width })}
            />

            <DimensionControl
              label="Height"
              value={room.height}
              min={2.2}
              max={5}
              onChange={(height) => updateRoom({ height })}
            />
          </div>

          <div className="mt-4 flex justify-between px-1">
            <div>
              <p className="text-xs text-zinc-400">Floor area</p>
              <p className="mt-1 text-base font-semibold">
                {area.toFixed(2)} m²
              </p>
            </div>

            <div className="w-px bg-white/10" />

            <div>
              <p className="text-xs text-zinc-400">Volume</p>
              <p className="mt-1 text-base font-semibold">
                {volume.toFixed(2)} m³
              </p>
            </div>
          </div>

          <div className="my-4 h-px bg-white/10" />

          <h2 className="mb-2 text-xl font-semibold">Devices</h2>

          {/* AIR CONDITIONER */}

          <div
            className={`rounded-xl border p-3 transition-colors ${
              devices.ac
                ? "border-blue-500/25 bg-blue-500/[0.05]"
                : "border-white/10 bg-white/[0.02]"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AirVent
                  size={22}
                  strokeWidth={1.6}
                  className={devices.ac ? "text-cyan-300" : "text-zinc-400"}
                />

                <span className="text-sm font-medium">Air conditioner</span>
              </div>

              <Switch
                aria-label="Air conditioner"
                checked={devices.ac}
                onCheckedChange={(ac) => updateDevices({ ac })}
              />
            </div>

            {devices.ac && (
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-xs text-zinc-400">Setpoint</span>

                <Stepper
                  label="AC temperature"
                  value={devices.acTemperature}
                  min={16}
                  max={30}
                  unit="°C"
                  onChange={(acTemperature) => updateDevices({ acTemperature })}
                />
              </div>
            )}
            {devices.ac && (
              <div className="mt-3 border-t border-white/10 pt-3">
                <div className="flex items-center justify-between text-xs">
                  <span>Auto swing</span>
                  <Switch
                    aria-label="AC auto swing"
                    checked={devices.autoSwing}
                    onCheckedChange={(autoSwing) =>
                      updateDevices({ autoSwing })
                    }
                  />
                </div>
                {!devices.autoSwing && (
                  <>
                    <div className="mt-3 mb-2 flex justify-between text-xs text-zinc-400">
                      <span>Flap angle</span>
                      <span className="font-mono text-cyan-300">
                        {devices.autoSwing
                          ? "10° – 65°"
                          : devices.flapAngle + "°"}
                      </span>
                    </div>
                    <Slider
                      aria-label="AC flap angle"
                      min={10}
                      max={65}
                      step={5}
                      value={[devices.flapAngle]}
                      disabled={devices.autoSwing}
                      onValueChange={([flapAngle]) =>
                        updateDevices({ flapAngle })
                      }
                    />
                    <div className="mt-1.5 flex justify-between text-[10px] text-zinc-400">
                      <span>Across room</span>
                      <span>Downward</span>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          <div
            className={
              "my-1 rounded-xl border px-1 py-2 " +
              (devices.heater
                ? "border-orange-400/30 bg-orange-400/5"
                : "border-transparent")
            }
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Flame
                  size={21}
                  className={
                    devices.heater ? "text-orange-400" : "text-zinc-400"
                  }
                />
                <span className="text-sm font-medium">Room heater</span>
              </div>
              <Switch
                aria-label="Room heater"
                checked={devices.heater}
                onCheckedChange={(heater) => updateDevices({ heater })}
              />
            </div>
            {devices.heater && (
              <>
                <div className="my-3 flex rounded-lg border border-white/10 bg-black/20 p-1">
                  {(["low", "high", "auto"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={devices.heaterMode === mode}
                      onClick={() => updateDevices({ heaterMode: mode })}
                      className={
                        "flex-1 rounded-md py-1.5 text-xs capitalize " +
                        (devices.heaterMode === mode
                          ? "bg-orange-400 text-black"
                          : "text-zinc-300 hover:bg-white/10")
                      }
                    >
                      {mode}
                    </button>
                  ))}
                </div>
                {devices.heaterMode === "auto" && (
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs text-zinc-400">Target</span>
                    <Stepper
                      label="Heater temperature"
                      value={devices.heaterTarget}
                      min={16}
                      max={30}
                      unit="°C"
                      onChange={(heaterTarget) =>
                        updateDevices({ heaterTarget })
                      }
                    />
                  </div>
                )}
                <div
                  aria-live="polite"
                  className="flex justify-between text-xs text-orange-300"
                >
                  <span>{heat ? "Heating" : "Target reached"}</span>
                  <span className="font-mono">{heat} W</span>
                </div>
                <p className="mt-2 text-[11px] text-zinc-400">
                  AC off while heater is enabled
                </p>
              </>
            )}
          </div>
          {/* CEILING FAN */}

          <div className="border-b border-white/10 px-1 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Fan
                  size={22}
                  strokeWidth={1.6}
                  className={
                    devices.fan
                      ? "text-cyan-300 motion-safe:animate-spin"
                      : "text-zinc-400"
                  }
                  style={{
                    animationDuration: `${3 / devices.fanSpeed}s`,
                  }}
                />

                <span className="text-sm font-medium">Ceiling fan</span>
              </div>

              <Switch
                aria-label="Ceiling fan"
                checked={devices.fan}
                onCheckedChange={(fan) => updateDevices({ fan })}
              />
            </div>

            {devices.fan && (
              <div className="mt-2 flex items-center gap-3">
                <span className="text-xs text-zinc-400">Speed</span>

                <Slider
                  aria-label="Fan speed"
                  min={1}
                  max={5}
                  step={1}
                  value={[devices.fanSpeed]}
                  onValueChange={(values) =>
                    updateDevices({ fanSpeed: values[0] })
                  }
                  className="flex-1"
                />

                <span className="font-mono text-sm">{devices.fanSpeed}</span>
              </div>
            )}
          </div>

          <p className="px-1 pb-2 text-xs text-zinc-400">
            {devices.fan ? [0,12,21,35,51,70][devices.fanSpeed] : 0} W selected · Airflow changes how you feel. The fan does not refrigerate the air. Autopilot overrides manual speed.
          </p>
          {/* LIGHTS */}

          <div className="flex items-center justify-between border-b border-white/10 px-1 py-3">
            <div className="flex items-center gap-3">
              <Lightbulb
                size={22}
                strokeWidth={1.6}
                className={devices.lights ? "text-amber-300" : "text-zinc-400"}
              />

              <span className="text-sm font-medium">Lights</span>
            </div>

            <Switch
              aria-label="Lights"
              checked={devices.lights}
              onCheckedChange={(lights) => updateDevices({ lights })}
            />
          </div>

          {/* COMPUTER */}

          <div className="flex items-center justify-between border-b border-white/10 px-1 py-3">
            <div className="flex items-center gap-3">
              <Monitor
                size={22}
                strokeWidth={1.6}
                className={devices.computer ? "text-blue-400" : "text-zinc-400"}
              />

              <span className="text-sm font-medium">Computer</span>
            </div>

            <Switch
              aria-label="Computer"
              checked={devices.computer}
              onCheckedChange={(computer) => updateDevices({ computer })}
            />
          </div>

          <div className="flex items-center justify-between border-b border-white/10 px-1 py-3">
            <div className="flex items-center gap-3">
              {devices.router ? (
                <Wifi size={22} className="text-teal-400" />
              ) : (
                <WifiOff size={22} className="text-zinc-400" />
              )}
              <span className="text-sm font-medium">Wi-Fi router</span>
            </div>
            <Switch
              aria-label="Wi-Fi router"
              checked={devices.router}
              onCheckedChange={(router) => updateDevices({ router })}
            />
          </div>
          <CurtainControls />

          {/* OCCUPANTS */}

          <div className="mt-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-medium">
                <Users size={20} />
                Occupants
              </span>

              <Stepper
                label="occupants"
                value={room.occupants}
                min={0}
                max={6}
                onChange={(occupants) => updateRoom({ occupants })}
              />
            </div>
          </div>
        </>
      )}
    </aside>
  );
}
function LabControls({ lab }: { lab: Lab }) {
  const update = useSimulationStore((s) => s.updateLab);
  const total = useSimulationStore((s) => s.room.occupants);
  const students = lab.students.filter(Boolean).length;
  const groups = ["Teacher", "TA"] as const;
  const row = "flex items-center justify-between gap-1 py-2 text-sm";
  const grid = "grid grid-cols-6 gap-1 py-2";
  const chip =
    "rounded-md border border-white/10 py-1.5 text-xs tabular-nums text-zinc-400 aria-pressed:border-cyan-400/50 aria-pressed:bg-cyan-400/10 aria-pressed:text-cyan-200";
  return (
    <div className="space-y-5 pb-8">
      <p className="text-xs text-zinc-400">
        11 × 12 × 3.8 m · 30 PCs · 40 people max
      </p>
      <section>
        <div className={row}>
          <h3 className="font-semibold">Occupants</h3>
          <Stepper
            value={total}
            label="occupants"
            min={0}
            max={40}
            onChange={(n) => update((l) => changeCount(l, n > total))}
          />
        </div>
        {groups.map((name, i) => {
          const key = i ? "ta" : "teacher";
          return (
            <div className={row} key={name}>
              {name}
              <Switch
                aria-label={name}
                checked={lab[key]}
                onCheckedChange={(v) => update((l) => ({ ...l, [key]: v }))}
              />
            </div>
          );
        })}
        <div className={row}>
          Students
          <Stepper
            value={students}
            label="students"
            min={0}
            max={38}
            onChange={(n) => update((l) => changeCount(l, n > students, true))}
          />
        </div>
        <details>
          <summary className="cursor-pointer text-xs text-cyan-300">
            Choose student seats
          </summary>
          <div className={grid}>
            {lab.students.map((present, i) => (
              <button
                className={chip}
                key={i}
                aria-label={"Student " + (i + 1)}
                aria-pressed={present}
                onClick={() =>
                  update((l) => ({
                    ...l,
                    students: replaceAt(l.students, i, !present),
                  }))
                }
              >
                {i + 1}
              </button>
            ))}
          </div>
          <p className="text-xs text-zinc-400">
            1–30 at PCs · 31–38 at side stools
          </p>
        </details>
      </section>
      <section className="border-t border-white/10 pt-4">
        <h3 className="text-sm font-semibold">
          Computers · {lab.pcs.filter(Boolean).length}/30 on
        </h3>
        {calls(lab).length > 0 && (
          <p role="status" className="mt-2 text-xs text-orange-300">
            {lab.ta ? "TA requested" : "TA absent"} · PC{" "}
            {calls(lab)
              .map((i) => i + 1)
              .join(", ")}
          </p>
        )}
        <p className="mt-1 text-xs text-zinc-400">
          Front row first · dot marks an assigned PC
        </p>
        <div className={grid}>
          {lab.pcs.map((on, i) => (
            <button
              className={chip + " relative"}
              key={i}
              aria-label={"PC " + (i + 1)}
              aria-pressed={on}
              onClick={() =>
                update((l) => ({ ...l, pcs: replaceAt(l.pcs, i, !on) }))
              }
            >
              {i + 1}
              {lab.students[i] && (
                <span
                  className={
                    "absolute right-1 top-1 size-1.5 rounded-full " +
                    (on ? "bg-cyan-300" : "bg-orange-400")
                  }
                />
              )}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {[true, false].map((v) => (
            <button
              className={chip + " flex-1"}
              key={String(v)}
              onClick={() => update((l) => ({ ...l, pcs: l.pcs.map(() => v) }))}
            >
              All {v ? "on" : "off"}
            </button>
          ))}
        </div>
      </section>
      <details className="border-t border-white/10 pt-4">
        <summary>
          Air conditioners
          <span>
            {lab.acs.filter((item) => item.on).length} / {lab.acs.length} on
          </span>
        </summary>
        {lab.acs.map((a, i) => {
          const label = "AC " + (i + 1);
          const set = (v: Partial<typeof a>) =>
            update((l) => ({
              ...l,
              acs: replaceAt(l.acs, i, { ...l.acs[i], ...v }),
            }));
          return (
            <div key={label} className={row}>
              <span>{label}</span>
              {a.on ? (
                <Stepper
                  label={label + " temperature"}
                  min={16}
                  max={30}
                  unit="°C"
                  value={a.temp}
                  onChange={(temp) => set({ temp })}
                />
              ) : (
                <span className="text-xs text-zinc-500">Off</span>
              )}
              <Switch
                aria-label={label}
                checked={a.on}
                onCheckedChange={(on) => set({ on })}
              />
            </div>
          );
        })}
      </details>
      <details className="border-t border-white/10 pt-4">
        <summary>
          Ceiling fans
          <span>
            {lab.fans.filter((item) => item.on).length} / {lab.fans.length} on
          </span>
        </summary>
        {lab.fans.map((a, i) => {
          const label = "Fan " + (i + 1);
          const set = (v: Partial<typeof a>) =>
            update((l) => ({
              ...l,
              fans: replaceAt(l.fans, i, { ...l.fans[i], ...v }),
            }));
          return (
            <div key={label} className={row}>
              {label}
              {a.on ? (
                <Stepper
                  label={label + " speed"}
                  min={1}
                  max={5}
                  value={a.speed}
                  onChange={(speed) => set({ speed })}
                />
              ) : (
                <span>Off</span>
              )}
              <Switch
                aria-label={label}
                checked={a.on}
                onCheckedChange={(on) => set({ on })}
              />
            </div>
          );
        })}
      </details>
      <details className="border-t border-white/10 pt-4">
        <summary>
          Lighting
          <span>
            {lab.lights.filter(Boolean).length} / {lab.lights.length} on
          </span>
        </summary>
        {lab.lights.map((on, i) => (
          <div className={row} key={i}>
            Light {i + 1}
            <Switch
              aria-label={"Light " + (i + 1)}
              checked={on}
              onCheckedChange={(v) =>
                update((l) => ({ ...l, lights: replaceAt(l.lights, i, v) }))
              }
            />
          </div>
        ))}
      </details>
      <details className="border-t border-white/10 pt-4">
        <summary>
          Wi-Fi routers
          <span>
            {lab.routers.filter(Boolean).length} / {lab.routers.length} on
          </span>
        </summary>
        <div className={row}>
          Lab chatter
          <Switch
            aria-label="Lab chatter"
            checked={lab.chatter}
            onCheckedChange={(chatter) => update((l) => ({ ...l, chatter }))}
          />
        </div>
        <p className="mt-1 mb-2 text-xs text-zinc-400">
          {lab.routers.filter(Boolean).length} of 4 powered · simulated
        </p>
        {lab.routers.map((on, i) => (
          <div key={i} className={row}>
            Wi-Fi {i + 1}
            <Switch
              aria-label={"Wi-Fi " + (i + 1)}
              checked={on}
              onCheckedChange={(v) =>
                update((l) => ({ ...l, routers: replaceAt(l.routers, i, v) }))
              }
            />
          </div>
        ))}
      </details>
      <CurtainControls />
    </div>
  );
}
