import type { Run } from "./live-panel";

export function Duty({ session: s }: { session: Run["session"] }) {
  const m = s.meter;
  const pct = (n: number) => (s.seconds ? ((100 * n) / s.seconds).toFixed(1) + "%" : "—");
  const duration = (n: number) => Math.floor(n / 3600) + "h " + Math.floor((n % 3600) / 60) + "m";
  return (
    <section className="space-y-2 rounded-xl border border-white/10 p-3 text-xs">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-emerald-200">AC duty cycle</h3>
        <span>
          {s.ui.devices.ac ? (s.loads.compressor_W > 0 ? "Cooling" : "Idle") : "Off"} ·{" "}
          {s.loads.compressor_W.toFixed(0)} W compressor
        </span>
      </div>
      <div className="flex h-1.5 overflow-hidden rounded bg-white/10">
        <div className="bg-cyan-300" style={{ width: pct(m?.running ?? 0) }} />
        <div
          className="bg-amber-200"
          style={{ width: pct((m?.enabled ?? 0) - (m?.running ?? 0)) }}
        />
      </div>
      <div className="grid grid-cols-2 gap-1 tabular-nums">
        <span>Compressor duty</span>
        <strong>{pct(m?.running ?? 0)}</strong>
        <span>Cooling</span>
        <span>{duration(m?.running ?? 0)}</span>
        <span>Enabled, idle</span>
        <span>{duration((m?.enabled ?? 0) - (m?.running ?? 0))}</span>
        <span>AC off</span>
        <span>{duration(s.seconds - (m?.enabled ?? 0))}</span>
        <span>AC electricity</span>
        <span>{(m?.ac_kWh ?? 0).toFixed(3)} kWh</span>
        <span>AC starts</span>
        <span>{m?.starts ?? 0}</span>
      </div>
      <p className="text-zinc-400">
        Duty measures time drawing compressor power. A long run at low power can use less
        electricity than shorter bursts.
        {s.ui.lab ? " Counts time with any compressor running." : ""}
      </p>
    </section>
  );
}
