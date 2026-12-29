# AERIS beta deployment plan

[Follow the Oracle Cloud and Vercel deployment guide](ORACLE_VERCEL.md) for setup, transfer, verification and rollback.

## Goal and scope

Deliver an HTTPS demo where a visitor can run a bedroom scenario, see the API's simulated state and 30-minute forecast, compare supported cooling actions and explicitly approve a recommendation. Show units, model version, assumptions and limitations. Include a reproducible test case and a short walkthrough. Include full weather exploration if storage and sharing checks pass. Lab support remains separate.

This is a software simulation. Label energy as estimated and avoid claims of measured room accuracy or savings. The first release is a limited demo, with no production availability guarantee.

## What is present today

- `frontend/` is the Next.js dashboard. The live panel defaults to the local API. Select a site and UTC hour, then start a run. Mock mode requires explicit opt-in. See [local instructions](LOCAL.md).
- `ml/service/` contains a FastAPI v2 service, a JavaScript client example and tests. It keeps sessions in process memory. `/health` only reports liveness, and currently labels the engine N19. Confirm the engine and model version labels before release.
- `ml/service/engine/` contains the engine source in Git. Its import requires `checksums.json`, metadata, bands and three model files. `install_models.py` verifies and installs these from the separately supplied N19 ZIP. The external N19 ZIP was located and all five content hashes match the installer. Runtime compatibility remains untested.
- Local integration supports hourly ERA5 replay from 1 to 24 hours. No hosted URL or provisioned infrastructure was verified. The v2 create endpoint accepts an optional location_id and UTC hour. Replay availability does not establish held-out model performance.

## Preferred route for an immediately available API and full weather archive

Keep the Next.js dashboard on Vercel Hobby if eligible. Use one [Oracle Cloud Always Free A1 VM](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) in the home region if capacity is available. Verify the free designation, remaining quotas and zero estimated charges before launch. A single 2 OCPU, 12 GB ARM VM fits the published allowance. Test the Python dependencies and model outputs on ARM64 first. Keep one Uvicorn worker running under systemd with automatic restart, behind HTTPS. Use the dashboard configuration and smoke checks below with the VM API origin. Test after overnight inactivity and a reboot. Oracle may reclaim idle machines after a seven-day evaluation period. Retain a separate archive backup and reproducible setup.

### Measured storage budget

| Item | Decimal GB | Placement |
|---|---:|---|
| Processed weather_v1 | 77.512662400 | Oracle data volume |
| Raw India archive | 34.803333125 | Keep locally |
| Combined weather copies | 112.315995525 | Reference only |
| Boot volume including OS, service and model | 50 | Oracle |
| Data volume including processed weather | 120 | Oracle |

Allocate 170 GB total, leaving 30 GB of the 200 GB allowance if unused elsewhere. The data volume has about 42.49 GB spare before filesystem overhead, indexes and metadata. Avoid staging a second archive on it. All 3,000 processed file sizes matched the N03 inventory, which lists 788,931,000 rows. Verify hashes after transfer. This covers the weather dataset, excluding separate training intermediates.

Serve the approved archive read-only through a searchable location and date explorer. Use existing per-site files and filter by timestamp. Show coverage, missing hours, units, attribution and observed record counts. Bound each request to one site and one month, with pagination and rate limits. Validate counts against the source manifest and spot-check first, middle and last years. Keep raw files private and verify source licensing and team permission before enabling external access. Distinguish weather exploration from supported bedroom forecasts. Keep a recorded preview available independently of the VM.

## Fallback if VM capacity is unavailable

Target ₹0 per month without AWS credits, paid storage or a purchased domain. Use provider HTTPS addresses. Free plans can change and quotas can interrupt service.

- Host the dashboard on [Vercel Hobby](https://vercel.com/docs/plans/hobby). Check [Git ownership restrictions](https://vercel.com/docs/git) before connecting the private project. Use an eligible owner release and preserve repository privacy.
- Run one FastAPI worker on [Render Free](https://render.com/docs/free). The workspace shares 750 hours per month. After 15 idle minutes the service sleeps and waking can take about a minute. Keep the free workspace without a payment method to avoid bandwidth or build overages. Accept suspension or paused builds at quota limits.
- Keep a small, team-approved recorded bedroom replay on the frontend. Generate it locally from verified outputs with inputs, units, date and model version. Label it “Recorded simulation” and keep live controls separate. Visitors can explore it during startup or downtime. If live inference fails the memory test, release only the replay as a limited preview. The interactive ML milestone stays open.

## Phase 1 — establish a reproducible baseline

1. Work on an agreed feature branch. Preserve the existing `README_TATTVA.md` and coordinate changes with the team. Pin the commit, Python and Node versions, dependency locks and model manifest.
2. Obtain `AERIS_N19.zip` from the ML team through an authorized channel. Run the installer and verify all five hashes. Check that feature names and order match the loaded boosters. Confirm whether the latest bedroom engine needs a different evaluated bundle and evaluation record.
3. In an isolated Python 3.13 environment, from `ml/service` run `python -m pip install -r requirements.txt`, `python install_models.py <path-to-AERIS_N19.zip>` and `python test_flow.py`. Run `python replay.py` if its required inputs are available. Start `python -m uvicorn app:app --host 127.0.0.1 --port 8000 --workers 1` and run `node check_client.mjs` from a second terminal.
4. From `frontend/` run `npm ci`, `npm run typecheck`, `npm run lint` and `npm run build`. Record results, hardware, model hashes and any failures. Benchmark a representative session and a few concurrent visitors with `benchmark.py` and the required Node runtime.

**Exit evidence** — a clean install, matching model hashes, passing API tests and a repeatable bedroom run. The documented local metrics describe simulation only.

## Phase 2 — connect the demo

1. Add a typed frontend client for create, read, event, analyze, approve and delete. Map the API's `current`, `ui`, `loads` and analysis response to the store. Verify the actual response fields before plotting forecasts and action trajectories.
2. Serialize writes per session and track revisions and absolute simulation seconds. On 409, refresh state and discard stale recommendations. Cancel or ignore obsolete analyses when settings change. Require an explicit user approval for a current recommendation. A partial action is preview-only.
3. Disable mock fallback in the hosted demo. Show loading, disconnected and retry states. Reset sessions cleanly after a server restart. Label simulated indoor readings and distinguish forecasts from current state.
4. Add one versioned scenario fixture with provenance. If it uses fixed inputs, label it accordingly. For historical replay, add and test a weather adapter with timestamps, units and held-out split evidence. The current API contract alone does not establish replay support.
5. Test control changes, playback, chart alignment, invalid input, stale revisions, unavailable API, missing artifacts and recommendation rejection. Check the bedroom in a real browser with WebGL and a text-readable fallback. Keep the lab disabled or clearly experimental until separately validated.

**Exit evidence** — the dashboard uses the real API throughout the bedroom flow and handles failures without displaying fabricated predictions.

## Phase 3 — Oracle and Vercel release

Follow the [deployment guide](ORACLE_VERCEL.md). Run the local checks before provisioning. Render is only a reduced fallback for a small preview.

## Phase 4 — handoff

- Record a three-minute walkthrough showing the scenario, forecast, recommendation, approval and limitations.
- Publish an architecture diagram and a short evaluation note with the held-out methodology, baseline, MAE, comfort violations and estimated kWh. Include cases where the baseline wins or the target is infeasible.
- Attribute team contributions accurately. Obtain team permission before publishing code, model assets or recordings. Any job inquiry or application remains the user's decision.

## Suggested sequence

Allow one day for artifact verification and memory tests, two for integration and the recorded preview, one for packaging and one for hosted checks. Timing depends on access to the evaluated model and team approval. AWS is optional and excluded from this release.
