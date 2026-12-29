export type ViewMode = "3d" | "thermal" | "energy";

export type PlaybackSpeed = 1 | 2 | 5 | 10 | 30 | 60;

export type ControlStrategy = "manual" | "thermostat" | "return-ready" | "guarded-return-ready";

export interface RoomConfig {
  length: number;
  width: number;
  height: number;
  occupants: number;
}

export interface DeviceState {
  curtainOpenness: number;
  curtainAutoMode: boolean;
  curtainTransmittance: number;
  solarIrradiance: number;
  daylightHour?: number;
  windowFacing?: number;
  sun?: { altitude: number; azimuth: number; beam: number; flux: number };
  ac: boolean;
  heater: boolean;
  heaterMode: "low" | "high" | "auto";
  heaterTarget: number;
  acTemperature: number;
  flapAngle: number;
  autoSwing: boolean;
  fan: boolean;
  fanSpeed: number;
  lights: boolean;
  computer: boolean;
  router: boolean;
}

export interface EnvironmentState {
  indoorTemperature: number;
  outdoorTemperature: number;
  humidity: number;
  outdoorHumidity: number;
  power: number;
  energy: number;
}

export interface ForecastState {
  predictedTemperature: number;
  forecastMinutes: number;
  model: "persistence" | "ridge" | "mlp" | "lightgbm";
}

export interface PlaybackState {
  isPlaying: boolean;
  speed: PlaybackSpeed;
  elapsedSeconds: number;
  durationSeconds: number;
}
