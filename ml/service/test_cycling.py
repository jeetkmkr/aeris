"""Replay the reported Rajpur Sonarpur run with the installed ERA5 archive."""
import json
from pathlib import Path
from statistics import mean
import control
import history
from engine import aeris as sim
from weather import weather


def replay(priority="energy"):
    ui = json.loads((Path(__file__).parent/"examples/bedroom.json").read_text())["ui"]
    ui["devices"]["windowFacing"] = 270
    row = weather("IN1795", "2024-05-15T08:00")
    s = sim.start(ui, row["pressure_hPa"])
    s.update(site="IN1795", start_utc=row["utc"], policy=control.Policy(mode="auto",priority=priority))
    s = history.apply_weather(s,row)
    modes, temps = [], []
    for minute in range(0,1441,10):
        s, _ = control.automate(history.advance(s,minute*60))
        d = s["ui"]["devices"]
        modes.append("cool" if d["ac"] else "heat" if d["heater"] else "off")
        temps.append(s["temp"])
    changes = [i*10 for i in range(1,len(modes)) if modes[i]!=modes[i-1]]
    segment = temps[65:102]
    movement = mean(abs(a-b) for a,b in zip(segment,segment[1:]))
    print(priority, "24h switches", len(changes), "650-1010 min switches",sum(650<=m<=1010 for m in changes),
          "mean step",round(movement,3),"in range",sum(23<=t<=27 for t in temps),len(temps),
          "kWh",round(s["kWh"],3),"switch minutes",changes[:12],flush=True)
    return changes, movement, temps


def test_hold_and_release():
    for priority in ("energy", "balanced", "comfort"):
        s = dict(policy=control.Policy(mode="auto", priority=priority),
                 temp=26, rh=50, hvac_changed_at=600, seconds=1800)
        assert control.stable_mode(s, "cool", "off", 25) == "cool"
        assert control.stable_mode(s, "off", "cool", 29) == "off"
        s["seconds"] = 2400
        assert control.stable_mode(s, "cool", "off", 26.8) == "cool"
        assert control.stable_mode(s, "cool", "off", 25) == "off"
        assert control.stable_mode(s, "off", "cool", 29) == "cool"
        s["temp"] = 24
        assert control.stable_mode(s, "heat", "off", 23.2) == "heat"
        assert control.stable_mode(s, "heat", "off", 25) == "off"


def test_cycling():
    changes, movement, temps = replay()
    assert all(b-a>=30 for a,b in zip(changes,changes[1:]))
    assert changes, 'Expected at least one coast period on this day'
    assert movement < .25
    assert sum(23<=t<=27 for t in temps)>130


if __name__=="__main__":
    test_hold_and_release()
    test_cycling()
