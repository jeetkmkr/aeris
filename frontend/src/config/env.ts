export const env = {
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? "AERIS",

  appVersion: process.env.NEXT_PUBLIC_APP_VERSION ?? "0.1.0",

  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000",

  useMockData: process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true",

  defaultCity: process.env.NEXT_PUBLIC_DEFAULT_CITY ?? "Kolkata",

  timezone: process.env.NEXT_PUBLIC_DEFAULT_TIMEZONE ?? "Asia/Kolkata",

  simulationInterval: Number(process.env.NEXT_PUBLIC_SIMULATION_INTERVAL ?? 5000),

  forecastMinutes: Number(process.env.NEXT_PUBLIC_FORECAST_MINUTES ?? 30),
} as const;
