"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useSimulationStore } from "@/providers/simulation-provider";

export default function TemperatureChart() {
  const temperature = useSimulationStore(
    (state) => state.environment.indoorTemperature,
  );

  const forecast = useSimulationStore(
    (state) => state.forecast.predictedTemperature,
  );

  const minutes = useSimulationStore((state) => state.forecast.forecastMinutes);

  // Illustrative historical temperature profile.
  const historyOffsets = [
    1.0, 0.83, 0.68, 0.57, 0.48, 0.4, 0.32, 0.24, 0.17, 0.12, 0.07, 0.03,
  ];

  const history = historyOffsets.map((offset, index) => ({
    time: -60 + index * 5,
    simulated: Number((temperature + offset).toFixed(2)),
    predicted: null as number | null,
  }));

  const current = {
    time: 0,
    simulated: temperature,
    predicted: temperature,
  };

  // Visual interpolation toward the mock forecast.
  const future = Array.from({ length: 6 }, (_, index) => {
    const progress = (index + 1) / 6;
    const curve = 1 - Math.pow(1 - progress, 1.6);

    return {
      time: Math.round(minutes * progress),
      simulated: null,
      predicted: Number(
        (temperature + (forecast - temperature) * curve).toFixed(2),
      ),
    };
  });

  const data = [...history, current, ...future];

  const minimum = Math.floor(Math.min(temperature, forecast) - 0.5);

  const maximum = Math.ceil(Math.max(temperature + 1, forecast) + 0.5);

  return (
    <div className="w-full min-w-0">
      <div className="mb-4 flex flex-wrap items-center gap-4 text-[11px] text-zinc-400">
        <div className="flex items-center gap-2">
          <span className="h-[2px] w-5 bg-cyan-400" />
          Simulated
        </div>

        <div className="flex items-center gap-2">
          <span className="w-5 border-t-2 border-dashed border-cyan-400" />
          Forecast
        </div>
      </div>

      <div className="h-[160px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{
              top: 10,
              right: 18,
              left: -8,
              bottom: 5,
            }}
          >
            <defs>
              <linearGradient id="forecast-region" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#66f3bf" stopOpacity={0.16} />
                <stop offset="100%" stopColor="#66f3bf" stopOpacity={0.025} />
              </linearGradient>
            </defs>

            <CartesianGrid
              stroke="#ffffff12"
              strokeDasharray="3 4"
              vertical={false}
            />

            <XAxis
              dataKey="time"
              type="number"
              domain={[-60, minutes]}
              ticks={[-60, -30, 0, minutes]}
              tickFormatter={(value) => {
                if (value === 0) return "Now";
                if (value > 0) return `+${value}m`;
                return `${value}m`;
              }}
              axisLine={false}
              tickLine={false}
              tickMargin={10}
              tick={{
                fill: "#a3a3aa",
                fontSize: 10,
              }}
            />

            <YAxis
              domain={[minimum, maximum]}
              width={43}
              axisLine={false}
              tickLine={false}
              tickMargin={6}
              tickFormatter={(value) => `${value}°`}
              tick={{
                fill: "#a3a3aa",
                fontSize: 11,
              }}
            />

            <ReferenceArea
              x1={0}
              x2={minutes}
              fill="url(#forecast-region)"
              fillOpacity={1}
            />

            <ReferenceLine
              x={0}
              stroke="#a1a1aa"
              strokeDasharray="4 4"
              strokeWidth={1}
            />

            <Tooltip
              cursor={{
                stroke: "#64748b",
                strokeDasharray: "3 3",
              }}
              contentStyle={{
                background: "#121314",
                border: "1px solid #303844",
                borderRadius: "12px",
                fontSize: "12px",
                color: "#ffffff",
              }}
              labelStyle={{
                color: "#a1a1aa",
                marginBottom: "6px",
              }}
              labelFormatter={(value) => {
                const time = Number(value);

                if (time === 0) return "Current temperature";
                if (time > 0) return `In ${time} minutes`;

                return `${Math.abs(time)} minutes ago`;
              }}
              formatter={(value, name) => [
                `${Number(value).toFixed(2)} °C`,
                name === "simulated" ? "Simulated" : "Forecast",
              ]}
            />

            <Line
              type="monotone"
              dataKey="simulated"
              stroke="#66f3bf"
              strokeWidth={2.5}
              dot={false}
              activeDot={{
                r: 4,
                fill: "#66f3bf",
                stroke: "#0c1117",
                strokeWidth: 2,
              }}
              animationDuration={600}
            />

            <Line
              type="monotone"
              dataKey="predicted"
              stroke="#66f3bf"
              strokeWidth={2.5}
              strokeDasharray="5 5"
              dot={false}
              activeDot={{
                r: 4,
                fill: "#66f3bf",
                stroke: "#0c1117",
                strokeWidth: 2,
              }}
              animationDuration={600}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
