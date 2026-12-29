"""Run from ml/service with the local ERA5 archive and installed N19 assets."""
import json
from pathlib import Path
from statistics import mean
from copy import deepcopy
from datetime import datetime, timedelta
import control, history
from weather import weather, observations
from engine import aeris as sim

ROOT = Path(__file__).resolve().parent
SITES = {"IN1795":"Rajpur Sonarpur","IN2289":"Jodhpur","IN2889":"Srinagar",
         "IN0300":"Chennai","IN0289":"Bengaluru"}


def conventional(s):
    """Fixed hysteresis around 25 C, same HVAC hardware and minimum hold."""
    ui = deepcopy(s["ui"])
    d = ui["devices"]
    d["lights"] = d["sun"]["altitude"] <= 0 or s["weather"]["solar_W_m2"] < (80 if d["lights"] else 40)
    temp = s["temp"]
    if s["seconds"]-s.get("hvac_changed_at",-1800) >= 1800:
        old = (d["ac"], d["heater"])
        if d["ac"] and temp <= 25:
            d["ac"] = False
        elif d["heater"] and temp >= 24.8:
            d["heater"] = False
        elif not any(old):
            d.update(ac=temp>=26,heater=temp<=24)
        if old != (d["ac"],d["heater"]):
            s = dict(s,hvac_changed_at=s["seconds"])
    d.update(acTemperature=23,heaterMode="auto",heaterTarget=25)
    return sim.event(s,s["seconds"],ui)


def run(initial,rows,auto):
    s = deepcopy(initial)
    thermal = comfortable = felt = 0
    switches = []
    for minute in range(1440):
        if minute%10 == 0:
            old = s["ui"]["devices"]
            s = control.automate(s)[0] if auto else conventional(s)
            new = s["ui"]["devices"]
            if any(old[k]!=new[k] for k in ("ac","heater")):
                switches.append(minute)
        s = history.advance(s, (minute+1)*60, rows)
        ok = 23<=s["temp"]<=27
        thermal += int(ok)
        felt += int(23<=control.sensation(s)["feels_C"]<=27 and 35<=s["rh"]<=65)
        comfortable += int(ok and 35<=s["rh"]<=65)
    m = s["meter"]
    assert 0 <= m["running"] <= m["enabled"] <= 86400
    assert 0 <= m["compressor_kWh"] <= m["ac_kWh"] <= s["kWh"]+1e-8
    assert all(b-a >= 30 for a,b in zip(switches,switches[1:]))
    return dict(kWh=round(s["kWh"],4),ac=round(m["ac_kWh"],4),starts=m["starts"],
                duty=round(m["running"]/864,2),enabled=round(m["enabled"]/864,2),
                thermal=thermal,felt=felt,comfort=comfortable,switches=len(switches))


def benchmark(site,month):
    start = datetime(2024,month,15,8)
    row = weather(site,start.strftime("%Y-%m-%dT%H:00"))
    future = observations(site,(start+timedelta(hours=1)).strftime("%Y-%m-%dT%H:00"),24)
    rows = {3600*i:r for i,r in enumerate(future,1)}
    ui = json.loads((ROOT/"examples/bedroom.json").read_text())["ui"]
    ui["devices"].update(windowFacing=270,ac=False)
    s = sim.start(ui,row["pressure_hPa"])
    s.update(site=site,start_utc=row["utc"],policy=control.Policy(mode="auto"))
    s = history.apply_weather(s,row)
    day = [row]+future[:-1]
    return dict(site=site,place=SITES[site],date=start.date().isoformat(),
                air=round(mean(r["air_C"] for r in day),1),rh=round(mean(r["rh_pct"] for r in day)),
                baseline=run(s,rows,False),auto=run(s,rows,True))


if __name__=="__main__":
    results = []
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(max_workers=3) as pool:
        jobs = [pool.submit(benchmark,site,month) for site in SITES for month in (1,5,7,10)]
        for job in jobs:
            row = job.result()
            print(row["site"],row["date"],row["baseline"]["kWh"],row["auto"]["kWh"],flush=True)
            results.append(row)
    output = ROOT.parents[1]/"frontend/src/components/analytics/climate.json"
    output.write_text(json.dumps(results,indent=2)+"\n")
