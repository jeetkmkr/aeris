# Dashboard plan

Sayan leads the simulation dashboard and frontend. The proposed Next.js interface uses a dark theme and a lightweight interactive 3D room.

- Adjust room length and width, starting conditions, weather and return time. Show units and supported ranges.
- Display the simulated room and the 30-minute forecast as distinct states. Keep the replay clock aligned with the charts.
- Compare indoor temperature, humidity, comfort at arrival and estimated energy for both cooling policies.
- Show the recommendation and its rationale, including cases where neither policy meets the target.

Agree on the FastAPI request and response fields before building the interface. Prioritize smooth replay on a laptop and provide the same statistics in text.
