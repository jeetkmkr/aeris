# Weather data preparation

Jyotirmoy leads collection and processing on the `data` branch.

## Weather pilot

The proposed India-only ERA5 archive spans 1996–2025 at hourly resolution. Verify a small sample before scaling. Track location, UTC timestamps, provenance, quality flags and units separately from the 25 candidate weather variables.

- **11 source fields** — air temperature, dew point, surface pressure, eastward and northward wind, global and direct horizontal solar radiation, downward longwave radiation, cloud cover, precipitation and skin temperature.
- **14 derived fields** — relative humidity, wet-bulb temperature, humidity ratio, moist-air enthalpy, vapour pressure, air density, wind speed and direction, diffuse horizontal and direct normal irradiance, solar elevation and azimuth, daylight flag and estimated outdoor illuminance.

Check accumulation intervals before converting radiation and precipitation. Faster simulation steps do not increase weather resolution.
