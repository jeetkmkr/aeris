from pathlib import Path
import hashlib
import json
import sys
from zipfile import ZipFile

# Pin the evaluated model contents independently of ZIP timestamps.
expected = {
    "meta.json": "c86e84dac33779895cc66bbcff8555b779abf00021e97e156d00cac4c5750770",
    "bands.json": "bda1e4050acf1bd8950bdfd62676a1bef996f754a9c38ef56f4cc50bc0cc6402",
    "temp_30_C.txt": "5367ed472a923186f67fa8af8e6541831dd2f8b4eed3bdd79da2db17570235c2",
    "rh_30_pct.txt": "cd2ed0bbb47aea640c3ddbbac748637f42a6defd3ad9dee2bc3df59f946dfb9f",
    "energy_30_kWh.txt": "51d0cb4723c2180a4f25ae33fefe4ccb81411de2b7aca50a2be5ef0ba7b344a4"
}
folder = Path(__file__).resolve().parent
archive = Path(sys.argv[1]) if len(sys.argv)>1 else folder.parent/'models/national/N19/AERIS_N19.zip'
with ZipFile(archive) as z:
    files = {name:z.read(name) for name in expected}
for name, content in files.items():
    if hashlib.sha256(content).hexdigest() != expected[name]:
        raise ValueError(f'Unexpected model version in {name}')
for name, content in files.items():
    (folder/'engine'/name).write_bytes(content)
(folder/'engine/checksums.json').write_text(json.dumps(expected,indent=2))
print('Verified and installed N19 assets for the N21 engine')
