# Local release checks

The original baseline below used horizontal solar input before the directional extension. The local Windows run used a single FastAPI worker, N19 weights and the N21 engine. This evidence applies to this PC only.

| Check | Observed result |
|---|---|
| Archive inventory | 3,000 Parquet files, 788,931,000 rows from metadata. All file sizes, IDs and required column names matched. |
| Source spot checks | Temperature, humidity, solar input and pressure matched original rows for IN0001 in 1996, IN1795 in 2024 and IN3000 in 2025. |
| Bedroom, IN1795, 2024-05-15 08:00 UTC | N19 predicted 27.90°C, 38.9% RH and 0.755 kWh at 30 minutes. |
| Chrome | Started the bedroom, switched Analytics to 24 hours, viewed Compare and changed the alternative to AC off. Returned to Simulator, advanced 10 minutes, edited the preset and approved a valid recommendation. |
| 24-hour baseline | Simulated endpoint 27.17°C and 22.933 kWh cumulative electricity. |
| Replay correctness | Six hourly advances matched the independent six-hour replay temperature at each boundary. Both comparison tracks used identical outdoor observations. Replays preserved the live revision. Missing end-of-archive data produced an error. |
| Session safeguards | Missing and wrong bearer credentials, expired rooms, disallowed origin, payload size, content type, room cap, invalid replay parameters and rate limits tested. |
| Concurrent replay | Eight in-process six-hour comparisons produced matching results in 0.88 seconds total. |
| Concurrent edits | Six simultaneous writes against one revision produced one success and five expected 409 conflicts. |

## Local HTTP benchmark

Each client submitted three event and analysis pairs. The sample used studio checks plus alternating bedroom and lab clients. Times are in milliseconds.

| Clients | Analyses | Median analysis | Slowest analysis |
|---:|---:|---:|---:|
| 1 | 3 | 344 | 379 |
| 4 | 12 | 1,151 | 2,049 |
| 8 | 24 | 2,319 | 3,709 |

These short tests do not establish sustained throughput, public security, real-world accuracy or performance on Oracle ARM. The archive audit does not verify every data value or file hash. Recheck hashes after upload.



## Directional window and guided demo

At IN1795 on 15 May 2024, 02:00 UTC had a modelled solar elevation of 33.6° with 402 W/m² east and 89 W/m² west. At 10:00 UTC the values were 120 and 676 W/m². Both windows received zero at 16:00 UTC. The oriented replay matched a one-hour API advance. These are engineering checks against the implementation, not measured sunlight validation.

The Chrome walkthrough paused at 20 minutes, applied a valid recommendation and loaded Analytics, Compare and the evaluation table. The weather preview was checked at four hours. Idle time, rendering performance and inference latency can affect playback timing.
