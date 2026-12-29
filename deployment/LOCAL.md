# Local AERIS demo

From the repository root use PowerShell with Python 3.13 and Node installed. On a fresh checkout install dependencies in an isolated Python environment with `python -m pip install -r ml/service/requirements.txt` and run `npm ci --prefix frontend` once. Keep the archive outside Git.

1. Run `.\deployment\local-api.ps1 -ProjectRoot "C:\path\to\assets"` in the activated environment. The launcher verifies and installs the five N19 assets, sets the local N03 archive and manifest paths and serves FastAPI on 127.0.0.1:8000. Alternatively, set AERIS_PROJECT_ROOT or save the absolute asset folder path in deployment/project-root.local.
2. In another terminal run `npm --prefix frontend run dev -- --hostname 127.0.0.1`. Keep port 3000 free. Use the defaults in frontend/.env.example. Restart Next.js after changing any public variables.
3. Open [Simulator](http://127.0.0.1:3000/simulator). Choose **Guided demo** and then **Launch demo** for the walkthrough. For a free run use **Start simulation**. The default bedroom uses IN1795 near Kolkata on 15 May 2024 at 08:00 UTC. The start state is simulated at 26.4°C and 62% humidity.
4. The clock targets five real seconds per simulated hour and updates in ten-minute samples. Pause, adjust the pace, step ten minutes or edit the room and apply changes. The guide pauses after 20 simulated minutes so you can inspect the recommendation. Approval applies only an eligible recommendation. Changing weather or switching between lab and bedroom requires a new run. Outdoor weather updates hourly. Window irradiance uses an estimated direct and diffuse projection for the selected orientation at ten-minute intervals. The 30-minute forecast and recommendation hold current weather fixed. The plotted curves are physics simulations. The 30-minute card is LightGBM. Indoor conditions are unverified against real sensors.
5. In the Python environment check the running server with `python ml/service/check_era5.py "C:\path\to\assets\Model_training\data\national\processed\weather_v1"`. Run `python test_flow.py` from ml/service for additional regression checks. Stop foreground servers with Ctrl+C. In-memory sessions reset on restart.

## Explore a run

Choose Analytics after starting the simulator. Select 1, 3, 6, 12 or 24 hours. Compare applies an alternative to a copy of the same room. Both simulations use the same hourly weather and occupancy. Results are sampled every ten minutes. Comfort counts minute endpoints inside the selected temperature and humidity limits (defaults 23–27°C and 35–65% RH), regardless of occupancy. The replay never applies a recommendation to the live room. Select Simulator to keep editing it. Choose a shorter window if the archive ends before the requested endpoint.

## External assets

Set the asset root to a separate folder with these relative paths.

- Model_training/models/national/N19/AERIS_N19.zip
- Model_training/data/national/processed/weather_v1/IN0001.parquet through IN3000.parquet
- Data_acquisition/AERIS_Dataset/locations.csv

For other directory layouts, install the weights using the [ML instructions](../ml/README.md). Set AERIS_DATA_DIR to the parent of weather_v1 and AERIS_LOCATIONS to the full path of the manifest before launching the API.

## Local checks

From ml/service run python test_flow.py and python benchmark.py. For python test_release.py set AERIS_DATA_DIR and AERIS_LOCATIONS in the test shell as in local-api.ps1. Run python check_archive.py with the weather_v1 directory and the N03 weather_inventory.csv path as arguments. The metadata audit checks counts, required columns, file names and sizes. It does not scan every value. Run npm run typecheck, npm run lint and npm run build in frontend.

## Access model

Only the creator receives the room token. Send it as Authorization Bearer on subsequent room operations and keep it out of logs and URLs. Browsers keep tokens in memory. Refreshing starts a new session. Idle sessions expire after 30 minutes on the next room operation. The API caps rooms at 128, limits JSON bodies to 32 KiB, allows three concurrent simulation jobs and rate-limits API requests per client address. The burst allowance is 120 requests and replenishes at two per second. Run one worker.

This is an anonymous demo. Room creation and weather lookup remain open to local clients. For a private review, restrict both the site and API at the hosting layer. Verify HTTPS, trusted proxy configuration, public origin and limits again on the target host before sharing.

[Local test results](LOCAL_RESULTS.md)


## Sunlight and labels

Choose an east-facing window at IN1795 on 15 May 2024. Preview 02:00, 07:00, 12:00 and 16:00 UTC for morning through night. The preview and simulation share azimuth and elevation calculations. Direct and global horizontal ERA5 values are hourly averages, so projected light is approximate. The projection assumes a vertical window, an isotropic sky and 0.2 ground albedo. It caps the model input at 1,000 W/m². Window orientation changes the simulator inputs. The recorded ML evaluation predates this extension.

The bundled place index uses the closest Indian town from GeoNames cities500 via geonamescache 3.0.2. Search includes aliases for larger nearby cities. A label is a reference point, not a surveyed address. Attribution and the model evaluation are in About. Run python test_sun.py with the same environment variables as test_release.py.
