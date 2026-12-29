# Deploy AERIS on Oracle Cloud and Vercel

Target ₹0 for a personal, noncommercial demo. The browser loads Next.js from Vercel and calls the Oracle API directly over HTTPS. The API reads local Parquet files. Only selected results reach the browser. Keep the training pipeline and raw archive on the PC.

**Current status** — The [local dashboard](LOCAL.md) now runs real N19 inference with hourly ERA5 replay. Cloud provisioning, host-specific access configuration and remote load checks remain separate.

## 1. Prepare a reviewed release on Windows

From PowerShell, run these commands in the same window. Use a separate local test copy so installed weights cannot enter Git. Install Python 3.13, Node 22 and Git beforehand.

```powershell
Set-Location C:\Projects\AERIS
$project = 'C:\path\to\assets'
$ml = Join-Path $project 'Model_training'
$bundle = Join-Path $ml 'models\national\N19\AERIS_N19.zip'
$stage = Join-Path $env:TEMP ("aeris-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path $stage
git status --short
git rev-parse HEAD
git archive --format=tar -o "$stage\service.tar" HEAD ml/service
tar -xf "$stage\service.tar" -C "$stage"
Push-Location "$stage\ml\service"
py -3.13 -m venv .venv
$python = '.\.venv\Scripts\python.exe'
& $python -m pip install -r requirements.txt
& $python install_models.py $bundle
& $python test_flow.py
Pop-Location
Push-Location frontend
npm ci
npm run typecheck
npm run lint
npm run build
Pop-Location
Write-Output $stage
```

Stop on failure. Record the commit. The tar contains committed service files only. Repeat after integration changes are reviewed and committed. Verify that the chosen engine really uses N19 before switching to any later bedroom release. All five N19 files matched the current installer hashes locally.

## 2. Complete the application before publishing

- Verify the integrated dashboard against the hosted API. GET /v2/locations reads the location manifest. GET /v2/weather?location_id=IN1795&hour=2024-05-15T08:00 selects one observation. Use the data layout below. AERIS_LOCATIONS defaults to locations.csv in AERIS_DATA_DIR. Verify the room-scoped /replay endpoint with a 24-hour comparison.
- Verify /ready, session expiry, request limits and throttling on the target VM. Add access controls for a private review. CORS alone cannot restrict clients. Confirm team permission and applicable ERA5 attribution before publishing. Keep raw files, credentials and weights private.

## 3. Create the free Oracle VM

1. Register through [Oracle Free Tier](https://www.oracle.com/cloud/free/). Choose an eligible home region carefully. Check remaining tenancy allowances on the [Always Free page](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm). Stay on free resources after trial expiry. Stop if any required item would be billed.
2. Under **Compute → Instances → Create instance**, choose Ubuntu 24.04 ARM64, `VM.Standard.A1.Flex`, 2 OCPUs and 12 GB RAM. Select a 50 GB boot volume, default free-eligible performance and no paid extras. If capacity is unavailable, retry another availability domain in the home region or try later.
3. Choose a public subnet with an internet gateway, default internet route and public IPv4. Save the SSH private key securely and record the IP. In the subnet security list and attached security groups, restrict TCP 22 to your current public IP /32. Remove broader SSH allows for this dedicated setup. Allow public TCP 80 and 443 only when ready for HTTPS. Never open 8000. Check the Ubuntu host firewall too, preserving SSH and Oracle system rules. See [Oracle instance management](https://docs.oracle.com/en-us/iaas/Content/Compute/Tasks/instances.htm).
4. Under **Block Storage → Block Volumes**, create an empty 120 GB free-eligible volume in the same availability domain. Attach it read/write as paravirtualized to this VM. Confirm total volume allocation is 170 GB including boot, plus any other existing tenancy volumes. Keep within 200 GB.
5. In Windows PowerShell replace both placeholders and connect. Verify the SSH host fingerprint using the console before accepting it.

```powershell
$key = 'C:\path\to\oracle.key'
$ip = 'YOUR_PUBLIC_IP'
ssh -i $key "ubuntu@$ip"
```

## 4. Mount the data disk on Ubuntu

```bash
lsblk -o NAME,SIZE,FSTYPE,MOUNTPOINTS,SERIAL
sudo blkid
```

Match the attached **new empty 120 GB disk** to Oracle's attachment details. Never format the boot disk, a mounted device, a disk with partitions or an existing filesystem. If uncertain, stop. Substitute the verified device below. Run the format and fstab addition once only.

```bash
disk=/dev/REPLACE_WITH_VERIFIED_EMPTY_DEVICE
sudo mkfs.ext4 -m 1 "$disk"
sudo mkdir -p /srv/aeris-data
uuid=$(sudo blkid -s UUID -o value "$disk")
test -n "$uuid" && echo "UUID=$uuid /srv/aeris-data ext4 defaults,nofail 0 2" | sudo tee -a /etc/fstab
sudo systemctl daemon-reload
sudo mount /srv/aeris-data
mountpoint /srv/aeris-data && df -h /srv/aeris-data
```

Confirm the 120 GB volume is mounted before uploading. Keep the original PC copy.

```bash
sudo chown ubuntu:ubuntu /srv/aeris-data
mkdir -p /srv/aeris-data/weather_v1 /home/ubuntu/release1
sudo apt update
sudo apt install -y libgomp1 curl caddy
```

## 5. Test the model on ARM before the large upload

Open [WinSCP](https://winscp.net/eng/docs/resume) on Windows. Connect via SFTP to the VM IP on port 22 as `ubuntu` using the same key. Upload only `service.tar` from the printed staging directory and `AERIS_N19.zip` from the path in step 1 to `/home/ubuntu/release1/`. Keep all files outside public web roots.

On Ubuntu install [uv](https://docs.astral.sh/uv/getting-started/installation/) as ubuntu following its official instructions. Open a fresh SSH session, then run the following.

```bash
cd /home/ubuntu/release1
tar -xf service.tar
cd ml/service
uv python install 3.13
uv venv --python 3.13 .venv
uv pip install -r requirements.txt
.venv/bin/python install_models.py ../../AERIS_N19.zip
.venv/bin/python test_flow.py
```

Stop on dependency, checksum or test failures. Compare a bedroom analysis with the Windows result. Keep one worker because the app stores sessions in process memory.

## 6. Upload and verify the full processed archive

In WinSCP enable resumable binary SFTP transfers. Use the following paths relative to `C:\path\to\assets`. Copy the contents of weather_v1 directly into the destination, without an extra nested folder.

| Windows source | Ubuntu destination |
|---|---|
| `Model_training\data\national\processed\weather_v1\*.parquet` | `/srv/aeris-data/weather_v1/` |
| `Model_training\reports\national\N03\weather_inventory.csv` | `/srv/aeris-data/` |
| `Data_acquisition\AERIS_Dataset\locations.csv` | `/srv/aeris-data/` |

The processed files total 77,512,662,400 bytes. At 20 Mbps upload allow at least 8.6 hours, plus overhead. Resume failed transfers. Avoid uploading the 34.80 GB raw copy or a second ZIP. On the VM run this check against the N03 inventory.

```bash
cd /srv/aeris-data
python3 - <<'PY'
import csv, hashlib, pathlib
files = {p.stem:p for p in pathlib.Path("weather_v1").glob("*.parquet")}
with open("weather_inventory.csv", encoding="utf-8-sig") as f:
    rows = list(csv.DictReader(f))
with open("locations.csv", encoding="utf-8-sig") as f:
    ids = {r["location_id"] for r in csv.DictReader(f)}
assert len(rows) == len(files) == 3000 and set(files) == {r["id"] for r in rows} == ids
assert sum(p.stat().st_size for p in files.values()) == 77512662400
assert sum(int(r["rows"]) for r in rows) == 788931000
for r in rows:
    p = files[r["id"]]
    assert p.stat().st_size == int(r["size"]), p
    with p.open("rb") as f:
        assert hashlib.file_digest(f, "sha256").hexdigest() == r["sha"], p
print("All 3,000 files match the inventory")
PY
```

Re-upload mismatches and rerun. The row total comes from the inventory. For release QA compare actual Parquet metadata, sample timestamps and weather values against local files.

## 7. Run FastAPI continuously

Create `/etc/systemd/system/aeris.service` using `sudo nano`. Paste this unit. Use the real production origin from step 9 once assigned.

```ini
[Unit]
Description=AERIS API
After=network.target
RequiresMountsFor=/srv/aeris-data
ConditionPathIsMountPoint=/srv/aeris-data

[Service]
User=ubuntu
WorkingDirectory=/home/ubuntu/release1/ml/service
Environment=AERIS_DATA_DIR=/srv/aeris-data
Environment=AERIS_ORIGINS=https://YOUR-PROJECT.vercel.app
ExecStart=/home/ubuntu/release1/ml/service/.venv/bin/python -m uvicorn app:app --host 127.0.0.1 --port 8000 --workers 1
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
ReadOnlyPaths=/srv/aeris-data

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now aeris
sudo systemctl status aeris --no-pager
curl -f http://127.0.0.1:8000/health
```

If startup fails, inspect `sudo journalctl -u aeris -n 80 --no-pager`. Health alone does not prove inference or data access.

## 8. Give the API a free HTTPS address

Register a free [Duck DNS](https://www.duckdns.org/) hostname and set its IPv4 to the Oracle IP. Keep the update token private. Confirm DNS resolves correctly. Allow HTTP and HTTPS in Oracle and the host firewall. Edit `/etc/caddy/Caddyfile` on this dedicated VM, replacing the default example with the following and substituting your hostname.

```caddyfile
your-aeris-api.duckdns.org {
    reverse_proxy 127.0.0.1:8000
}
```

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl enable --now caddy
sudo systemctl reload caddy
curl -f https://your-aeris-api.duckdns.org/health
```

[Caddy automatic HTTPS](https://caddyserver.com/docs/automatic-https) needs working DNS and reachable challenge ports. Update DNS if the VM IP changes.

## 9. Deploy the Next.js dashboard on Vercel

1. Use [Hobby](https://vercel.com/docs/plans/hobby) for eligible personal use. Check [private repository and author restrictions](https://vercel.com/docs/git). Use the clean public repository jeetkmkr/aeris. Keep the original team repository private. If ineligible, resolve ownership before connecting it.
2. Select **Add New → Project**, import the reviewed repository, choose Next.js and set Root Directory to `frontend`. Use the reviewed production branch and matching Node major. Keep the framework build defaults.
3. Under [Environment Variables](https://vercel.com/docs/environment-variables/managing-environment-variables), set the following production values before deploying. Substitute your API hostname. No trailing slash or `/api` prefix.

```dotenv
NEXT_PUBLIC_API_URL=https://your-aeris-api.duckdns.org
NEXT_PUBLIC_USE_MOCK_DATA=false
NEXT_PUBLIC_FORECAST_MINUTES=30
```

4. Deploy and copy the stable production URL. Edit the systemd unit on Oracle so `AERIS_ORIGINS` exactly matches that origin including HTTPS and no trailing slash. Run `sudo systemctl daemon-reload` and `sudo systemctl restart aeris`. Rebuild Vercel after public variable changes. Never put secrets in public variables.

## 10. Verify before sharing

- From a phone on mobile data with the PC off, open the dashboard and `/simulator`. Confirm browser requests reach the Oracle domain. Create a room, advance time, change AC, analyze and explicitly approve a valid action. Confirm charts match the API and no mock fallback appears.
- Verify the location count and sample early, middle and late dates. Confirm invalid inputs are rejected, units and attribution display, and missing weather is reported. Test API outage, stale revision and session loss.
- Reboot the VM during testing. Verify the data mount, systemd services and HTTPS again after reboot and overnight inactivity. Sessions reset on restart. Monitor disk space, logs and both providers' usage dashboards.
- Keep the previous service directory and matching models for each release. To roll back, restore both systemd paths to the prior release, reload and restart, and promote the matching previous Vercel deployment. Repeat smoke tests. For a failed first release, disable public access until fixed.
- Oracle can reclaim idle VMs after a seven-day evaluation period. Keep the backup and an independent recorded demo. Free quotas and capacity can change. No permanent uptime guarantee.
