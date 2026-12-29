# AERIS project plan

Can a room be comfortable when its occupant returns while using less cooling energy than a standard thermostat? Start with one configurable small room and one occupant. A computer lab could be a later demonstration, but results from one room cannot establish transfer to another.

## What the dashboard will show

- **Outdoor conditions** from hourly historical weather, identified by location and time.
- **Simulated conditions** from a physics model of heat and moisture, including occupancy, ventilation, solar gain and cooling. Document assumptions for geometry, construction and equipment.
- **Forecasts** of indoor temperature 30 minutes ahead, labelled separately from the simulated state.
- **Recommendations** from rules tested in the simulator. Compare ReturnReady with a normal thermostat and report when neither meets the comfort target.

## Decisions before implementation

1. Select a pilot location and verify hourly coverage, units and missing values.
2. Agree on the room parameters, return schedule, comfort band and evaluation horizon before comparing policies.
3. Specify the scenario inputs and replay outputs shared by the dashboard, simulator and QA.
4. Review held-out cases and proposed hosting costs before any deployment.

All energy figures will be simulation estimates. No physical measurements or savings are claimed. The historical archive, trained models and hosted demo are planned deliverables.
