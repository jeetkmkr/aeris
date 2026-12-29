"""Integration check against a running local AERIS API and the original N03 files."""
import json
import sys
from pathlib import Path

import httpx
import pandas as pd


def check(directory):
    with httpx.Client(base_url="http://127.0.0.1:8000/v2/", timeout=45) as api:
        sites = api.get("locations").raise_for_status().json()
        assert len({s["id"] for s in sites}) == 3000
        for site, hour in [("IN0001", "1996-01-01T05:00"), ("IN3000", "2025-12-31T23:00"),
                           ("IN1795", "2024-05-15T08:00")]:
            obs = api.get("weather", params={"location_id":site, "hour":hour}).raise_for_status().json()
            data = pd.read_parquet(directory / f"{site}.parquet",
                columns=["timestamp", "air_C", "rh_pct", "pressure_hPa", "solar_W_m2"])
            row = data.set_index("timestamp").loc[pd.Timestamp(hour, tz="UTC")]
            for field in row.index:
                assert obs[field] == row[field], field
            print(site, hour, "matches source")
        for site, hour, code in [("IN0000", hour, 404), ("IN1795", "1996-01-01T00:00", 404),
                                 ("IN1795", "2024-05-15T08:30", 422)]:
            assert api.get("weather", params={"location_id":site,"hour":hour}).status_code == code
        body = json.loads((Path(__file__).parent / "examples/bedroom.json").read_text())
        body["pressure_hPa"] = obs["pressure_hPa"]
        body["ui"]["devices"]["solarIrradiance"] = obs["solar_W_m2"]
        body["ui"]["environment"].update(outdoorTemperature=obs["air_C"], outdoorHumidity=obs["rh_pct"])
        room = api.post("rooms", json=body).raise_for_status().json()
        api.headers["Authorization"] = "Bearer "+room["token"]
        url = "rooms/" + room["id"]
        try:
            result = api.post(url+"/analyze", json={"revision":0}).raise_for_status().json()
            base = next(o for o in result["options"] if o["action"] == "Keep settings")
            values = [base[k] for k in ("ml_temp_30_C","ml_rh_30_pct","ml_energy_30_kWh")]
            print("N19 bedroom forecast", values)
            assert [round(v,n) for v,n in zip(values,[2,1,3])] == [27.90,38.9,0.755]
            assert len(result["trajectories"]["Keep settings"]) == 31
        finally:
            api.delete(url).raise_for_status()


if __name__ == "__main__":
    check(Path(sys.argv[1]))
