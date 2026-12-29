# Fan comfort estimate

The estimate is a transparent scenario assumption for AERIS. No measured air velocity, occupant votes, clothing, activity or radiant temperature data are available. It is neither a validated thermal comfort index nor a guarantee of comfort.

For air temperature T in °C, relative humidity H in percent and fan level L from 0 to 5, the assumed relief in °C is

    0.35 × L × clamp((T − 22) / 4, 0, 1) × (1 − clamp((H − 50) / 100, 0, 0.5))

Estimated feel equals T minus relief. This isolates airflow relative to still air in the same room. Humidity only attenuates the fan benefit. Empty rooms have no estimate. Labs use the unweighted average of five fan zones, including inactive zones. The model does not estimate drafts in cool rooms.

## Control and evaluation

N19 remains unchanged. It predicts physical conditions. N21 retains fan electricity and motor heat. No perceptual adjustment enters the physical air temperature, forecast error or original comfort metrics.

Autopilot starts with a temperature-based fan speed with separate rising and falling thresholds. It reduces speed when a lower active setting already yields an estimate within 0.5°C above the target. During an anticipated cooling start it can wait one control interval if perceived conditions meet the cooling threshold and the current and simulated next air temperature stay below the upper limit, with humidity in band. Heating overrides fan use. Equipment hold times still apply.

The replay and benchmark count estimated feel within the temperature band plus actual RH within its band separately from physical temperature and RH. A gain in this proxy cannot establish that people feel more comfortable.

Run test_sensation.py, test_fan.py, test_cycling.py and benchmark_climate.py from ml/service with the installed model files and local ERA5 environment. The first test disables the relief calculation for a counterfactual comparison. The benchmark compares complete controllers and cannot isolate the effect of this feature.
