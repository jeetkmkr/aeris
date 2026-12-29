# AERIS dashboard

Use Node 22 and the committed npm lockfile. From this folder run `npm ci` and `npm run dev -- --hostname 127.0.0.1`. Open [the simulator](http://127.0.0.1:3000/simulator).

The dashboard defaults to the API at http://127.0.0.1:8000. See [local setup](../deployment/LOCAL.md) for the model, archive and server requirements. To change the endpoint, copy .env.example to .env.local and set NEXT_PUBLIC_API_URL before starting Next.js. Public client variables must never contain credentials.

- `src/components/analytics/live-panel.tsx` manages room sessions, playback and approvals.
- `src/components/analytics/verification.ts` pairs forecasts with later simulation readings.
- `src/components/simulation` renders the interactive room.
- `src/components/analytics/climate.json` and `physics.json` contain recorded local results. Regenerate them with the scripts in ml/service.

Run `npm run typecheck`, `npm run lint` and `npm run build` before submitting a change.
