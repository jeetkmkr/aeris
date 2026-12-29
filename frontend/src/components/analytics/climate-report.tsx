import { useState } from "react";
import results from "./climate.json";

export default function Climate() {
  const [place, setPlace] = useState("");
  const [date, setDate] = useState("");
  const rows = results.filter((r) => (!place || r.place === place) && (!date || r.date === date));
  const total = (side: "auto" | "baseline", key: keyof (typeof results)[number]["auto"]) =>
    rows.reduce((sum, r) => sum + r[side][key], 0);
  const savings = 100 * (1 - total("auto", "kWh") / total("baseline", "kWh"));
  const share = (side: "auto" | "baseline", key: "thermal" | "comfort" | "felt") =>
    (total(side, key) / (rows.length * 14.4)).toFixed(1) + "%";
  return (
    <section className="aeris-panel space-y-4">
      <p className="text-xs tracking-widest text-emerald-200">ERA5 / PAIRED REPLAYS</p>
      <h2 className="text-xl font-semibold text-white">Autopilot vs conventional thermostat</h2>
      <div className="flex flex-wrap gap-3">
        <select
          className="rounded-lg bg-zinc-800 p-2"
          aria-label="Benchmark location"
          value={place}
          onChange={(e) => setPlace(e.target.value)}
        >
          <option value="">All locations</option>
          {Array.from(new Set(results.map((r) => r.place))).map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <select
          className="rounded-lg bg-zinc-800 p-2"
          aria-label="Benchmark date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        >
          <option value="">All dates</option>
          {Array.from(new Set(results.map((r) => r.date))).map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      <p className="text-lg text-white">
        {Math.abs(savings).toFixed(1)}% {savings >= 0 ? "less" : "more"} room electricity with
        Autopilot · {rows.length} paired {rows.length === 1 ? "day" : "days"}
      </p>
      <table className="w-full text-left text-xs tabular-nums">
        <thead>
          <tr>
            <th>Metric</th>
            <th>Conventional</th>
            <th>Autopilot</th>
          </tr>
        </thead>
        <tbody>
          {(["kWh", "ac", "thermal", "comfort", "felt", "duty", "starts", "switches"] as const).map(
            (k, i) => (
              <tr className="border-b border-white/10" key={k}>
                <td className="py-2">
                  {
                    [
                      "Total room kWh",
                      "AC kWh",
                      "Temperature in range",
                      "Temperature + RH in range",
                      "Estimated feel + RH in range",
                      "Compressor duty",
                      "AC starts",
                      "HVAC changes",
                    ][i]
                  }
                </td>
                {(["baseline", "auto"] as const).map((side) => (
                  <td key={side}>
                    {k === "thermal" || k === "comfort" || k === "felt"
                      ? share(side, k)
                      : k === "duty"
                        ? (total(side, k) / rows.length).toFixed(1) + "%"
                        : total(side, k).toFixed(k === "ac" || k === "kWh" ? 2 : 0)}
                  </td>
                ))}
              </tr>
            ),
          )}
        </tbody>
      </table>
      <details>
        <summary className="cursor-pointer text-emerald-200">Daily results and weather</summary>
        <div className="max-h-72 overflow-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="sticky top-0 bg-zinc-900">
              <tr>
                {[
                  "Grid near",
                  "Start",
                  "Mean outdoor",
                  "Conventional kWh",
                  "Auto kWh",
                  "Auto change",
                ].map((h) => (
                  <th className="p-2" key={h}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.site + r.date}>
                  <td className="p-2">
                    {r.place} · {r.site}
                  </td>
                  <td>{r.date}</td>
                  <td>
                    {r.air}°C · {r.rh}%
                  </td>
                  <td>{r.baseline.kWh.toFixed(2)}</td>
                  <td>{r.auto.kWh.toFixed(2)}</td>
                  <td
                    className={r.auto.kWh > r.baseline.kWh ? "text-amber-200" : "text-emerald-200"}
                  >
                    {(r.auto.kWh - r.baseline.kWh).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <p className="text-xs text-zinc-400">
        Recorded 24-hour simulations from 13:30 IST on four dates per site. Same west-facing
        bedroom, one occupant, lighting rules and weather. Conventional cooling starts at 26°C and
        stops at 25°C with a 23°C AC setting. Heating starts at 24°C and stops at 24.8°C. Both
        enforce a 30-minute hold. Autopilot uses energy priority, predictive control and automatic
        shading and fan control. Both are scored at 23–27°C and 35–65% RH every minute. Results
        include shading and fan effects and represent these dates only. No measured building savings
        are implied.
      </p>
    </section>
  );
}
