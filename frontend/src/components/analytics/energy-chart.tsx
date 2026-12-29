"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useSimulationStore } from "@/providers/simulation-provider";

export default function EnergyChart() {
  const energy = useSimulationStore((state) => state.environment.energy);

  // Mock relative consumption across 12 intervals.
  const weights = [18, 20, 22, 24, 21, 23, 19, 20, 18, 21, 17, 17];

  const totalWeight = weights.reduce((sum, value) => sum + value, 0);

  const data = weights.map((weight, index) => {
    const minutes = 120 - (index + 1) * 10;

    return {
      time: minutes === 0 ? "Now" : `-${minutes}m`,
      energy: (weight / totalWeight) * energy,
    };
  });

  return (
    <div className="h-[146px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{
            top: 10,
            right: 4,
            left: -10,
            bottom: 5,
          }}
          barCategoryGap="28%"
        >
          <defs>
            <linearGradient id="energy-bars" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#66f3bf" stopOpacity={1} />

              <stop offset="100%" stopColor="#249575" stopOpacity={0.45} />
            </linearGradient>
          </defs>

          <CartesianGrid
            stroke="#ffffff12"
            vertical={false}
            strokeDasharray="3 4"
          />

          <XAxis
            dataKey="time"
            ticks={["-90m", "-60m", "-30m", "Now"]}
            axisLine={false}
            tickLine={false}
            tickMargin={10}
            tick={{
              fill: "#a3a3aa",
              fontSize: 10,
            }}
          />

          <YAxis
            width={45}
            axisLine={false}
            tickLine={false}
            tickMargin={5}
            tick={{
              fill: "#a3a3aa",
              fontSize: 10,
            }}
            tickFormatter={(value) => Number(value).toFixed(2)}
          />

          <Tooltip
            cursor={{
              fill: "rgba(255,255,255,0.035)",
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
            itemStyle={{
              color: "#66f3bf",
            }}
            labelFormatter={(value) => `Interval ending ${value}`}
            formatter={(value) => [`${Number(value).toFixed(3)} kWh`, "Energy"]}
          />

          <Bar
            dataKey="energy"
            fill="url(#energy-bars)"
            radius={[4, 4, 0, 0]}
            maxBarSize={22}
            animationDuration={600}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
