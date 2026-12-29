"""Replay one room and an optional intervention with identical historical forcing."""
from copy import deepcopy
from datetime import datetime, timedelta
from fastapi import HTTPException
from sun import project_window
from engine import aeris as sim
from weather import weather, observations


def observation(state, seconds):
    at = datetime.fromisoformat(state["start_utc"]) + timedelta(hours=int(seconds//3600))
    return weather(state["site"], at.strftime("%Y-%m-%dT%H:00"))


def apply_weather(state, row):
    ui = deepcopy(state["ui"])
    d = ui["devices"]
    if "windowFacing" in d:
        at = datetime.fromisoformat(state["start_utc"])+timedelta(seconds=state["seconds"])
        d["sun"] = project_window(at,row,d["windowFacing"])
        d["solarIrradiance"] = d["sun"]["flux"]
    else:
        d["solarIrradiance"] = row["solar_W_m2"]
    ui["environment"].update(outdoorTemperature=row["air_C"], outdoorHumidity=row["rh_pct"])
    state = sim.event(state, state["seconds"], ui)
    state["pressure"] = row["pressure_hPa"]
    state["weather"] = row
    return state


def advance(state, target, rows=None):
    while state["seconds"] < target:
        boundary = (int(state["seconds"]//3600)+1)*3600
        oriented = "site" in state and "windowFacing" in state["ui"]["devices"]
        step = (int(state["seconds"]//600)+1)*600 if oriented else boundary
        end = min(target,step)
        state = sim.advance(state, end-state["seconds"])
        if end == boundary and "site" in state:
            if rows is None:
                row = observation(state,end)
            else:
                row = rows[end]
            state = apply_weather(state,row)
        elif oriented and end == step:
            state = apply_weather(state,state["weather"])
    return state


def replay(state, hours, action):
    if "site" not in state:
        raise HTTPException(422, "Start an ERA5 room first")
    from control import limits, sensation
    band = limits(state)
    options = sim.options(state)
    if action not in options:
        raise HTTPException(422, "Unknown comparison action")
    start = state["seconds"]
    stop = start + hours*3600
    ticks = range((int(start//3600)+1)*3600,int(stop)+1,3600)
    first = datetime.fromisoformat(state["start_utc"]) + timedelta(seconds=ticks[0])
    rows = dict(zip(ticks, observations(state["site"], first.strftime("%Y-%m-%dT%H:00"),hours), strict=True))
    def simulate(s):
        points = []
        comfortable = 0
        felt = 0 if sensation(s) else None
        for m in range(hours*60+1):
            if m:
                s = advance(s,start+m*60,rows)
                if felt is not None:
                    felt += int(band["low"]<=sensation(s)["feels_C"]<=band["high"] and band["dry"]<=s["rh"]<=band["humid"])
                comfortable += int(band["low"]<=s["temp"]<=band["high"] and band["dry"]<=s["rh"]<=band["humid"])
            if m%10 == 0:
                w = s["weather"]
                points.append(dict(minute=m, temp=s["temp"], humidity=s["rh"],
                    energy=s["kWh"]-state["kWh"], outdoor=w["air_C"], solar=w["solar_W_m2"],
                    utc=(datetime.fromisoformat(s["start_utc"])+timedelta(seconds=s["seconds"])).isoformat()))
        return dict(points=points,comfortable=comfortable,felt=felt)
    base = simulate(state)
    alternate = base if action == "Keep settings" else simulate(options[action])
    return dict(hours=hours,action=action,baseline=base,alternative=alternate)
