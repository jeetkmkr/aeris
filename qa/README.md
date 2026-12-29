# Evaluation checklist

- Check units, timestamps, missing hours and split boundaries. Confirm that changing future weather cannot affect an earlier forecast.
- Check that room inputs stay within agreed bounds and the replay shows stale or implausible states.
- Compare persistence, Ridge and the small neural network using temperature MAE in °C and missed or false comfort alerts.
- Replay the thermostat and ReturnReady with identical initial conditions, weather, occupancy and evaluation horizons. Include hot, humid and mild conditions.
- Report temperature at return, occupied minutes outside the agreed comfort band and estimated kWh over the full horizon. Check whether policy rankings change with the horizon.
- Report infeasible cases and results that favour the baseline. Keep simulated performance separate from real-room validation.

No tests have been implemented in this planning branch.
