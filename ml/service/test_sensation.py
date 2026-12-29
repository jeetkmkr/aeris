"""Perceived comfort regressions using the installed model and archived weather."""
import json
from pathlib import Path
from unittest.mock import patch
import control, history
from engine import aeris as sim
from weather import weather


def test_sensation():
    assert control.perceived(21,50,5)==21
    assert control.perceived(28,90,5)>control.perceived(28,50,5)
    row = weather("IN1795","2024-05-15T16:00")
    ui=json.loads((Path(__file__).parent/"examples/bedroom.json").read_text())["ui"]
    ui["devices"].update(windowFacing=270,ac=False,fan=False)
    ui["environment"].update(indoorTemperature=26.2,humidity=50)
    s=sim.start(ui,row["pressure_hPa"])
    s.update(site="IN1795",start_utc=row["utc"],policy=control.Policy(mode="auto",priority="comfort"))
    s=history.apply_weather(s,row)
    readings=[]
    for level in range(6):
        trial=sim.change(s,0,fan=bool(level),fanSpeed=max(1,level))
        readings.append(control.sensation(trial)["feels_C"])
        assert trial["temp"]==s["temp"]
    print("Same air, fan off through 5",readings)
    assert all(a>b for a,b in zip(readings,readings[1:]))
    empty=sim.change(s,0,fan=True)
    empty["ui"]["room"]["occupants"]=0
    assert control.sensation(empty) is None
    # A hot evening near Kolkata requires cooling even with fan relief.
    assert control.automate(s)[0]["ui"]["devices"]["ac"]
    row=weather("IN0289","2024-05-15T16:00")
    ui["environment"]["indoorTemperature"]=25.9
    case=sim.start(ui,row["pressure_hPa"])
    case.update(site="IN0289",start_utc=row["utc"],policy=s["policy"])
    case=history.apply_weather(case,row)
    actual=control.automate(case)[0]
    with patch.object(control,"perceived",lambda temp,rh,speed:temp):
        baseline=control.automate(case)[0]
    assert baseline["ui"]["devices"]["ac"] and not actual["ui"]["devices"]["ac"]
    assert actual["ui"]["devices"]["fan"]
    assert sim.advance(actual,600)["temp"]<27
    print("AC deferred at 25.9 C near Bengaluru")
    hot = dict(s,temp=29,moisture=sim.ratio(29,50,s["pressure"]))
    assert control.automate(hot)[0]["ui"]["devices"]["ac"]


if __name__=="__main__":
    test_sensation()
