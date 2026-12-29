import { type Lab, assignPCs, newLab, labState } from "./lab";
import { createStore } from "zustand/vanilla";

import type {
  RoomConfig,
  DeviceState,
  EnvironmentState,
  ForecastState,
  PlaybackState,
  ControlStrategy,
  ViewMode,
} from "@/types/simulation";

interface SimulationState {
  previewSun?: DeviceState['sun'];
  lab: Lab | null;
  musicMuted: boolean;
  room: RoomConfig;
  devices: DeviceState;
  environment: EnvironmentState;
  forecast: ForecastState;
  playback: PlaybackState;
  viewMode: ViewMode;
  strategy: ControlStrategy;
  dataSource: "mock" | "backend";
}

interface SimulationActions {
  selectPreset: (size: Omit<RoomConfig, "occupants"> | null) => void;
  updateLab: (fn: (lab: Lab) => Lab) => void;
  setMusicMuted: (muted: boolean) => void;
  updateRoom: (value: Partial<RoomConfig>) => void;
  updateDevices: (value: Partial<DeviceState>) => void;
  updateEnvironment: (value: Partial<EnvironmentState>) => void;
  updateForecast: (value: Partial<ForecastState>) => void;
  updatePlayback: (value: Partial<PlaybackState>) => void;
  setViewMode: (mode: ViewMode) => void;
  setStrategy: (strategy: ControlStrategy) => void;
  setDataSource: (source: "mock" | "backend") => void;
  resetSimulation: () => void;
}

export type SimulationStore = SimulationState & SimulationActions;

function initialState(): SimulationState {
  return {
    lab: null,
    musicMuted: true,
    room: {
      length: 4.8,
      width: 4.2,
      height: 3,
      occupants: 1,
    },

    devices: {
      curtainOpenness: 100,
      curtainAutoMode: false,
      curtainTransmittance: 0.3,
      solarIrradiance: 550,
      windowFacing: 270,
      ac: true,
      heater: false,
      heaterMode: "low",
      heaterTarget: 22,
      acTemperature: 24,
      flapAngle: 30,
      autoSwing: true,
      fan: true,
      fanSpeed: 3,
      lights: false,
      computer: true,
      router: true,
    },

    // Illustrative values from the approved dashboard concept.
    environment: {
      indoorTemperature: 26.4,
      outdoorTemperature: 32,
      humidity: 62,
      outdoorHumidity: 74,
      power: 1.2,
      energy: 2.4,
    },

    forecast: {
      predictedTemperature: 25.1,
      forecastMinutes: 30,
      model: "mlp",
    },

    playback: {
      isPlaying: false,
      speed: 1,
      elapsedSeconds: 0,
      durationSeconds: 3600,
    },

    viewMode: "3d",
    strategy: "manual",
    dataSource: "mock",
  };
}

export const createSimulationStore = () =>
  createStore<SimulationStore>()((set) => ({
    ...initialState(),
    setMusicMuted: (musicMuted) => set({ musicMuted }),

    updateRoom: (value) =>
      set((state) => ({
        room: { ...state.room, ...value },
      })),

    updateDevices: (value) =>
      set((state) => ({
        devices: {
          ...state.devices,
          ...value,
          ...(value.ac ? { heater: false } : value.heater ? { ac: false } : {}),
        },
      })),

    updateEnvironment: (value) =>
      set((state) => ({
        environment: { ...state.environment, ...value },
      })),

    updateForecast: (value) =>
      set((state) => ({
        forecast: { ...state.forecast, ...value },
      })),

    updatePlayback: (value) =>
      set((state) => ({
        playback: { ...state.playback, ...value },
      })),

    setViewMode: (viewMode) => set({ viewMode }),

    setStrategy: (strategy) => set({ strategy }),

    setDataSource: (dataSource) => set({ dataSource }),

    selectPreset: (size) =>
      set((s) => {
        const previous = s.lab?.previous ?? {
          room: s.room,
          devices: s.devices,
        };
        if (!size)
          return labState(
            newLab(previous.room, previous.devices),
            previous.devices,
          );
        return {
          lab: null,
          room: { ...previous.room, ...size },
          devices: previous.devices,
        };
      }),
    updateLab: (fn) =>
      set((s) => (s.lab ? labState(assignPCs(fn(s.lab)), s.devices) : s)),
    resetSimulation: () =>
      set((s) =>
        s.lab
          ? {
              ...initialState(),
              ...labState(
                newLab(s.lab.previous.room, s.lab.previous.devices),
                initialState().devices,
              ),
            }
          : initialState(),
      ),
  }));

// Illustrative electrical input in watts. Replace with calibrated device profiles when available.
export const demoWatts = {
  heaterLow: 750,
  heaterHigh: 1500,
  acIdle: 90,
  acMax: 1450,
  perDegree: 400,
  fan: [0, 12, 21, 35, 51, 70],
  computer: 115,
  lights: 18,
};

export function heaterWatts(d: DeviceState, indoor: number) {
  if (!d.heater || d.ac) return 0;
  if (d.heaterMode === "auto") {
    const gap = d.heaterTarget - indoor;
    return gap <= 0 ? 0 : gap > 2 ? demoWatts.heaterHigh : demoWatts.heaterLow;
  }
  return d.heaterMode === "high" ? demoWatts.heaterHigh : demoWatts.heaterLow;
}
export function heaterPosition(
  length: number,
  width: number,
): [number, number, number] {
  return [length / 2 - 0.39, 0.014, width / 2 - 0.46];
}
export function estimatePower(
  d: DeviceState,
  indoor: number,
  lab?: Lab | null,
) {
  if (lab) {
    const items = [
      ...lab.acs.map((a, i) => ({
        name: "AC " + (i + 1),
        watts: a.on
          ? Math.min(
              demoWatts.acMax,
              Math.round(
                demoWatts.acIdle +
                  Math.max(0, indoor - a.temp) * demoWatts.perDegree,
              ),
            )
          : 0,
        color: "#38bdf8",
      })),
      ...lab.fans.map((a, i) => ({
        name: "Fan " + (i + 1),
        watts: a.on ? demoWatts.fan[a.speed] : 0,
        color: "#cb93ff",
      })),
      ...lab.lights.map((on, i) => ({
        name: "Light " + (i + 1),
        watts: on ? 36 : 0,
        color: "#fbbf24",
      })),
      {
        name: "Wi-Fi",
        watts: lab.routers.filter(Boolean).length * 10,
        color: "#32cfdb",
      },
      {
        name: "PCs",
        watts: lab.pcs.filter(Boolean).length * demoWatts.computer,
        color: "#34d399",
      },
    ];
    const total = items.reduce((sum, i) => sum + i.watts, 0);
    return {
      total,
      items: items.map((i) => ({
        ...i,
        share: total ? (100 * i.watts) / total : 0,
      })),
    };
  }
  const w = demoWatts;
  const ac = d.ac
    ? Math.round(
        Math.min(
          w.acMax,
          w.acIdle + Math.max(0, indoor - d.acTemperature) * w.perDegree,
        ),
      )
    : 0;
  const items = [
    { name: "AC", watts: ac, color: "#38bdf8" },
    {
      name: "Fan",
      watts: d.fan ? (w.fan[d.fanSpeed] ?? 0) : 0,
      color: "#34d399",
    },
    { name: "PC", watts: d.computer ? w.computer : 0, color: "#c4a1ff" },
    { name: "Lights", watts: d.lights ? w.lights : 0, color: "#fbbf24" },
    { name: "Heater", watts: heaterWatts(d, indoor), color: "#ff7654" },
    { name: "Wi-Fi", watts: d.router ? 10 : 0, color: "#52e5dd" },
  ];
  const total = items.reduce((sum, item) => sum + item.watts, 0);
  return {
    total,
    items: items.map((item) => ({
      ...item,
      share: total ? (100 * item.watts) / total : 0,
    })),
  };
}
