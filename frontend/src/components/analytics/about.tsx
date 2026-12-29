export default function About() {
  return (
    <article className="mx-auto max-w-4xl space-y-6 py-6 text-zinc-300">
      <p className="text-xs tracking-[.25em] text-emerald-300">AERIS / PROJECT NOTES</p>
      <h1 className="text-4xl font-semibold tracking-tight text-white">
        How would this room feel in 30 minutes?
      </h1>
      <p>
        AERIS is a college team project. It combines historical Indian weather with a virtual room
        to explore how cooling, sunlight, occupancy and appliances affect comfort and electricity
        use.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {[
          [
            "01 · Weather",
            "Choose a state, a grid point and an hour. Each point uses hourly ERA5 reanalysis. Nearby towns help locate the grid. The room starts at 26.4°C and 62% relative humidity.",
          ],
          [
            "02 · Room model",
            "A heat and moisture model steps forward in ten-second intervals. The live chart samples the room every ten simulated minutes. One hour takes about five seconds at the default speed.",
          ],
          [
            "03 · ML forecast",
            "The N19 LightGBM models estimate temperature, relative humidity and electricity over the next 30 minutes. They use current weather and settings. The reference data comes from simulation. Field accuracy remains unverified.",
          ],
          [
            "04 · Recommendations",
            "The N21 engine simulates alternative controls. For an occupied room, eligible actions must end in range and meet both limits for at least 27 of 30 minutes. Manual mode waits for approval. Autopilot compares thermostat settings every ten minutes using N19 forecasts, simulated comfort violations and energy costs. Daylight and occupancy drive lighting.",
          ],
          [
            "05 · Reading Analytics",
            "Temperature compares indoor and outdoor °C. Energy accumulates in kWh. Humidity is relative humidity in %. Irradiance measures outdoor solar power in W/m². Time runs left to right.",
          ],
          [
            "06 · Reading Compare",
            "Cyan shows your settings and amber shows the alternative under the same hourly weather. Comfort counts minutes within your chosen temperature and humidity limits. Electricity differences are estimates, not measured savings.",
          ],
        ].map(([title, body]) => (
          <section className="aeris-panel" key={title}>
            <h2 className="mb-2 font-semibold text-white">{title}</h2>
            <p className="text-sm leading-relaxed">{body}</p>
          </section>
        ))}
      </div>
      <Evaluation />
      <section className="aeris-panel space-y-2">
        <h2 className="font-semibold text-white">Reading the scene</h2>
        <p>
          3D View shows the room. Thermal illustrates airflow and heat sources. Energy labels show
          estimated loads. Drag to rotate, scroll to zoom, or use the camera reset and fullscreen
          controls.
        </p>
        <p>
          Window facing is the outward direction. Sun angles follow the selected date, time and
          coordinates. The model projects hourly direct and diffuse radiation onto a vertical window
          every ten simulated minutes. The city backdrop is illustrative.
        </p>
        <a
          className="text-emerald-200 underline"
          href="https://gml.noaa.gov/grad/solcalc/solareqns.PDF"
        >
          NOAA solar position equations
        </a>
      </section>
      <h2 className="text-xl font-semibold text-white">Project team</h2>
      <p>
        Jeet · Machine learning, feature engineering and evaluation
        <br />
        Jyotirmoy · Weather collection and processing
        <br />
        Sayan · Frontend and 3D dashboard
      </p>
      <a
        className="text-emerald-300 underline"
        href="https://github.com/jeetkmkr/aeris_core"
        target="_blank"
        rel="noreferrer"
      >
        GitHub repository ↗
      </a>
      <p className="text-xs">
        Weather derived from Copernicus ERA5. Nearby place labels calculated from{" "}
        <a className="underline" href="https://www.geonames.org/">
          GeoNames
        </a>{" "}
        via geonamescache 3.0.2,{" "}
        <a className="underline" href="https://creativecommons.org/licenses/by/4.0/">
          CC BY 4.0
        </a>
        . Distances are approximate.
      </p>
    </article>
  );
}

export function Evaluation() {
  return (
    <section className="aeris-panel space-y-4">
      <p className="text-xs tracking-widest text-emerald-200">MODEL EVALUATION / N20</p>
      <h2 className="text-xl font-semibold text-white">How close were the forecasts?</h2>
      <p>
        3,688 simulated outcomes at fresh weather hours from previously tested locations. Training
        used 1996–2017, validation used 2018–2021 and testing used 2022–2025.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-right text-sm whitespace-nowrap tabular-nums">
          <thead>
            <tr>
              {["30-minute target", "Baseline MAE", "Model MAE", "RMSE", "R²"].map((h) => (
                <th key={h} className="px-2 py-3 first:text-left">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[
              ["Temperature · °C", "2.899", "0.051", "0.092", "0.9996"],
              ["Humidity · percentage points", "7.641", "0.610", "0.995", "0.9962"],
              ["Energy · kWh", "0.08045", "0.00883", "0.02534", "0.9993"],
            ].map((row) => (
              <tr key={row[0]} className="border-t border-white/10">
                {row.map((v, i) => (
                  <td
                    key={i}
                    className={"px-2 py-3 first:text-left " + (i === 2 ? "text-emerald-200" : "")}
                  >
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm">
        MAE averages absolute errors. RMSE gives larger misses more weight. Lower values are better
        for both. R² measures explained variation against the simulator.
      </p>
      <p className="text-sm text-amber-100">
        Recorded results from ml/results/metrics.csv. Equipment bounds adjusted 1,719 energy
        outputs. These metrics predate the window-facing extension. They do not validate real
        buildings or the updated solar model.
      </p>
    </section>
  );
}
