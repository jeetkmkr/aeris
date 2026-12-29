export type Policy = {
  mode: "manual" | "auto";
  target: number;
  tolerance: number;
  dry: number;
  humid: number;
  priority: "energy" | "balanced" | "comfort";
  lighting: boolean;
};
export type DecisionEntry = {
  minute: number;
  action: string;
  reason: string;
  delta: number | null;
};
export const defaults: Policy = {
  mode: "manual",
  target: 25,
  tolerance: 2,
  dry: 35,
  humid: 65,
  priority: "energy",
  lighting: true,
};
export function band(p: Policy) {
  return (
    p.target -
    p.tolerance +
    "–" +
    (p.target + p.tolerance) +
    "°C · " +
    p.dry +
    "–" +
    p.humid +
    "% RH"
  );
}
export function Comfort({
  value: p,
  change,
  disabled,
}: {
  value: Policy;
  change: (p: Policy) => void;
  disabled: boolean;
}) {
  const field = (
    key: "target" | "tolerance" | "dry" | "humid",
    name: string,
    min: number,
    max: number,
  ) => (
    <label className="flex items-center justify-between gap-1">
      {name}
      <select
        value={p[key]}
        onChange={(e) => change({ ...p, [key]: Number(e.target.value) })}
        className="rounded bg-zinc-800 p-1"
      >
        {Array.from({ length: max - min + 1 }, (_, j) => (
          <option key={j}>{min + j}</option>
        ))}
      </select>
    </label>
  );
  return (
    <fieldset
      disabled={disabled}
      className="space-y-2 rounded-xl border border-white/10 p-3 text-xs"
    >
      <legend className="px-1 text-emerald-200">Room control</legend>
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-black/30 p-1">
        {(["manual", "auto"] as const).map((m) => (
          <button
            key={m}
            aria-pressed={p.mode === m}
            className="rounded-md py-2 aria-pressed:bg-emerald-200 aria-pressed:font-semibold aria-pressed:text-zinc-950"
            onClick={() => change({ ...p, mode: m })}
          >
            {m === "manual" ? "Manual" : "Autopilot"}
          </button>
        ))}
      </div>
      <details>
        <summary className="cursor-pointer text-zinc-200">Comfort · {band(p)}</summary>
        <div className="mt-3 space-y-2">
          {field("target", "Target °C", 18, 30)}
          {field("tolerance", "Tolerance ±°C", 1, 4)}
          {field("dry", "Minimum RH %", 20, p.humid - 1)}
          {field("humid", "Maximum RH %", p.dry + 1, 80)}
          <label className="flex items-center justify-between">
            Priority
            <select
              className="rounded bg-zinc-800 p-1"
              value={p.priority}
              onChange={(e) => change({ ...p, priority: e.target.value as Policy["priority"] })}
            >
              <option value="energy">Energy saving</option>
              <option value="balanced">Balanced</option>
              <option value="comfort">Comfort</option>
            </select>
          </label>
          <p className="text-zinc-400">
            Humidity influences the score. This room has no dedicated humidity control. Labs have
            cooling only.
          </p>
        </div>
      </details>
      {p.mode === "auto" ? (
        <>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={p.lighting}
              onChange={(e) => change({ ...p, lighting: e.target.checked })}
            />
            Automatic lighting
          </label>
          <p className="leading-4 text-zinc-400">
            Checks every 10 min · {p.priority} priority. Heating and cooling modes hold for at least
            30 simulated minutes. The AC setting adapts to heat gain and can differ from your room
            target. Fans adjust with indoor warmth and stop during heating. Vacant rooms shut down
            HVAC, fans and computers immediately.
          </p>
        </>
      ) : (
        <p className="text-zinc-400">Review and approve suggestions · {p.priority} priority</p>
      )}
    </fieldset>
  );
}
export function Log({ events, start }: { events: DecisionEntry[]; start: string }) {
  return (
    <section className="space-y-2 rounded-lg bg-white/5 p-3 text-xs">
      <h3 className="font-medium text-emerald-200">Decision log · {events.length}</h3>
      <div className="max-h-44 space-y-3 overflow-y-auto" key={events.length}>
        {[...events].reverse().map((e, i) => (
          <div key={i}>
            <strong>
              {new Date(Date.parse(start) + e.minute * 60000).toLocaleTimeString("en-GB", {
                timeZone: "Asia/Kolkata",
                hour: "2-digit",
                minute: "2-digit",
              })}{" "}
              IST · {e.action}
            </strong>
            <p className="text-zinc-300">{e.reason}</p>
            {e.delta !== null && (
              <p className="text-cyan-200">
                Estimated {e.delta > 0 ? "+" : ""}
                {e.delta.toFixed(3)} kWh over 30 min
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
