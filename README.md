# AERIS

**How much electricity does it take to keep a room comfortable?** AERIS pairs historical weather across India with a 3D room simulator, 30-minute LightGBM forecasts and a controller that can change cooling, heating, airflow, lighting and shading.

[Local setup](deployment/LOCAL.md) · [ML workflow](ml/README.md) · [Paired results](deployment/CLIMATE_RESULTS.csv) · [Test notes](deployment/LOCAL_RESULTS.md)

![AERIS room controls and live simulation](docs/simulator.jpg)

## Try a run

The full simulation requires the separately supplied N19 model bundle, processed ERA5 Parquet archive and location manifest. This repository includes the application, training notebooks, tests and aggregate results. The screenshots and results are available without the external assets.

1. Follow the [local guide](deployment/LOCAL.md) to start FastAPI and Next.js. Open [the simulator](http://127.0.0.1:3000/simulator).
2. Choose **Guided demo** to review a recommendation, apply it and compare alternatives. In Manual mode, room changes require approval or an explicit edit.
3. Start **Autopilot** at IN1795 on 15 May 2024 at 12:00 UTC to observe sunset. Watch the decision log, fan power and compressor duty cycle.
4. After 30 simulated minutes, open **Engineering** to compare forecasts against replay and persistence. Filter out changed inputs or download the run as JSON.

## How it works

```mermaid
flowchart LR
    A[Hourly ERA5 archive] --> B[FastAPI room session]
    C[Next.js and Three.js] <-->|Room controls and observations| B
    B --> D[N21 heat and moisture simulation]
    D --> E[N19 LightGBM forecasts]
    D --> F[Control policy]
    E --> F
    F -->|Manual approval or Autopilot| B
    D --> G[Replay and verification]
    E --> G
```

The simulator integrates heat, moisture and electrical loads every ten seconds. Autopilot checks conditions every ten simulated minutes. The model predicts room temperature, relative humidity and electricity under fixed conditions. Changing weather or controls can invalidate that assumption during replay.

![Engineering view comparing LightGBM with replay and persistence](docs/engineering.jpg)

## Evidence and limits

The [N20 evaluation](ml/results/metrics.csv) covers 3,688 simulated outcomes at new hours on previously tested sites. Mean absolute errors were 0.051°C, 0.610 percentage points of relative humidity and 0.00883 kWh. This evaluation predates directional window projection. It measures agreement with a simulator. Independent sensor or building-model validation remains open.

The [controller benchmark](ml/service/benchmark_climate.py) pairs 24-hour replays near five Indian cities on 15 January, May, July and October 2024. Both controllers use the same weather, bedroom, occupancy, lighting rules and HVAC hardware. Autopilot also changes fans and curtains. The conventional controller uses fixed thermostat thresholds.

| Across 20 paired days | Conventional | Autopilot |
| --- | ---: | ---: |
| Simulated room electricity | 351.64 kWh | 299.37 kWh |
| AC starts | 215 | 75 |
| Minutes inside 23–27°C | 88.0% | 89.4% |
| Minutes also inside 35–65% RH | 26.4% | 30.1% |

Autopilot used 14.9% less electricity in aggregate but used more in Srinagar in January. Humidity control remains limited. The [perceived comfort estimate](ml/service/PERCEIVED_COMFORT.md) uses assumed fan effects. These selected dates cannot establish annual savings or real occupant comfort.

## Team and data

- **Jeet** — ML pipeline, feature engineering and evaluation
- **Jyotirmoy** — weather collection and processing
- **Sayan** — frontend and 3D dashboard

Outdoor inputs derive from Copernicus ERA5 reanalysis. Place labels are approximate and derived from [GeoNames](https://www.geonames.org/) via geonamescache 3.0.2 under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Grid points do not represent individual buildings.

See [contributing](CONTRIBUTING.md) for the review workflow. [Hosting notes](deployment/README.md) describe a proposed deployment. The tested application runs locally.
