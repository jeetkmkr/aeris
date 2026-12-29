import type { Run } from "./live-panel";

export const targets = ["temp_30_C", "rh_30_pct", "energy_30_kWh"] as const;
export const units = ["°C", "pp", "kWh"];
export type Check = {
  issued: number;
  solar: number;
  startEnergy: number;
  baseline: number[];
  prediction: number[];
  low: number[];
  high: number[];
  weather: boolean;
  edited: boolean;
  observed?: number[];
};
export function record(
  previous: Check[],
  mode: string,
  session: Run["session"],
  base: Run["analysis"]["options"][number],
) {
  const { environment: e, devices: d } = session.ui;
  const issued = session.seconds / 60;
  const checks = (mode === "start" ? [] : previous)
    .filter((c) => c.issued !== issued)
    .map((c) => ({ ...c }));
  for (const p of [
    ...(session.samples ?? []),
    {
      minute: issued,
      temp_C: e.indoorTemperature,
      humidity: e.humidity,
      next_kWh: e.energy,
      solar: d.solarIrradiance,
    },
  ]) {
    for (const c of checks) {
      if (c.observed) continue;
      const age = p.minute - c.issued;
      if (age === 30) c.observed = [p.temp_C, p.humidity, p.next_kWh - c.startEnergy];
      else if (age > 0 && age < 30) {
        c.weather ||= p.solar !== c.solar || p.minute % 60 === 0;
        c.edited ||=
          mode === "edit" ||
          mode === "approve" ||
          session.decisions.some((e) => e.minute === p.minute);
      }
    }
  }
  if (issued <= 1410)
    checks.push({
      issued,
      solar: d.solarIrradiance,
      startEnergy: e.energy,
      baseline: [e.indoorTemperature, e.humidity, e.power / 2],
      prediction: targets.map((t) => base[`ml_${t}`]),
      low: targets.map((t) => base[`low_${t}`]),
      high: targets.map((t) => base[`high_${t}`]),
      weather: false,
      edited: false,
    });
  return checks;
}
export function score(rows: Check[], i: number) {
  const done = rows.filter((c) => c.observed);
  if (!done.length) return;
  function errors(key: "prediction" | "baseline") {
    const abs = done.map((c) => Math.abs(c[key][i] - c.observed![i]));
    return {
      mae: abs.reduce((a, b) => a + b, 0) / abs.length,
      rmse: Math.sqrt(abs.reduce((a, b) => a + b * b, 0) / abs.length),
    };
  }
  return {
    n: done.length,
    model: errors("prediction"),
    baseline: errors("baseline"),
    covered: done.filter((c) => c.low[i] <= c.observed![i] && c.observed![i] <= c.high[i]).length,
  };
}
