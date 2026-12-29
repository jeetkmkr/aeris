"""Read one UTC weather observation from the local N03 archive."""
import csv
import os
from datetime import datetime, timezone, timedelta
from functools import lru_cache
from math import isfinite
from pathlib import Path

import pyarrow.parquet as pq
from fastapi import APIRouter, HTTPException, Query

router = APIRouter(prefix="/v2")


@lru_cache(maxsize=1)
def catalog(root, manifest):
    if not root or not Path(root).is_dir():
        raise HTTPException(503, "Weather directory unavailable")
    try:
        with open(manifest, encoding="utf-8-sig") as source:
            return {r["location_id"]: dict(id=r["location_id"], state=r["state"],
                    lat=float(r["latitude"]), lon=float(r["longitude"]))
                    for r in csv.DictReader(source)}
    except (OSError, KeyError, ValueError) as exc:
        raise HTTPException(503, "Location manifest unavailable") from exc


def archive():
    root = os.getenv("AERIS_DATA_DIR", "")
    manifest = os.getenv("AERIS_LOCATIONS") or str(Path(root) / "locations.csv")
    return Path(root), catalog(root, manifest)


@router.get("/locations")
def locations():
    return list(archive()[1].values())


@router.get("/weather")
def weather(location_id: str = Query(pattern=r"^IN[0-9]{4}$"), hour: str = Query(max_length=16)):
    return observations(location_id,hour,1)[0]


def observations(location_id, hour, count):
    """One filtered Parquet read, with an exact, contiguous UTC timeline."""
    if not 1 <= count <= 24:
        raise HTTPException(422, "Invalid hour count")
    root, sites = archive()
    if location_id not in sites:
        raise HTTPException(404, "Unknown weather site")
    try:
        at = datetime.strptime(hour, "%Y-%m-%dT%H:%M").replace(tzinfo=timezone.utc)
        if not 1996 <= at.year <= 2025:
            raise HTTPException(404, "Outside the ERA5 archive. Choose a date from 1996 to 2025.")
        if at.minute:
            raise ValueError()
    except ValueError as exc:
        raise HTTPException(422, "Select a whole UTC hour") from exc
    try:
        rows = pq.read_table(root / "weather_v1" / f"{location_id}.parquet",
            columns=["timestamp", "location_id", "air_C", "rh_pct", "solar_W_m2", "direct_W_m2", "pressure_hPa"],
            filters=[("timestamp", ">=", at), ("timestamp", "<", at+timedelta(hours=count))]).to_pylist()
    except (OSError, ValueError) as exc:
        raise HTTPException(503, "Weather file unavailable") from exc
    if len(rows) != count:
        raise HTTPException(404, "Incomplete ERA5 window. Choose an earlier start or shorter replay.")
    result = []
    for i,row in enumerate(rows):
        stamp = at + timedelta(hours=i)
        if row.pop("timestamp") != stamp or row.pop("location_id") != location_id or not all(
                x is not None and isfinite(x) for x in row.values()):
            raise HTTPException(422, "Invalid weather observation")
        result.append(dict(site=sites[location_id], utc=stamp.isoformat(), **row))
    return result

@router.get("/sky")
def sky(location_id: str = Query(pattern=r"^IN[0-9]{4}$"),
        hour: str = Query(max_length=16), facing: int = Query(ge=0, lt=360)):
    from sun import project_window
    row = weather(location_id, hour)
    return project_window(datetime.fromisoformat(row["utc"]), row, facing)
