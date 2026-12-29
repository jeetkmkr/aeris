"""Audit N03 file inventory and Parquet metadata without loading all weather values."""
import csv
from pathlib import Path
import sys
import pyarrow.parquet as pq

root = Path(sys.argv[1])
with open(sys.argv[2], encoding="utf-8-sig") as source:
    inventory = list(csv.DictReader(source))
assert len(inventory) == 3000
assert {f.stem for f in root.glob("*.parquet")} == {r["id"] for r in inventory}
total = 0
for r in inventory:
    path = root / (r["id"]+".parquet")
    assert path.stat().st_size == int(r["size"]), path
    with pq.ParquetFile(path) as f:
        assert f.metadata.num_rows == int(r["rows"]) == 262977, path
        assert {"timestamp","location_id","air_C","rh_pct","solar_W_m2","direct_W_m2","pressure_hPa"} <= set(f.schema_arrow.names), path
        total += f.metadata.num_rows
print("Verified metadata", len(inventory), total, flush=True)
