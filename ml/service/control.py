"""Room-local comfort policy. No changes to released N19/N21 artifacts."""
from copy import deepcopy
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, model_validator
from engine import aeris as sim
import json


class Policy(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    mode: Literal["manual", "auto"] = "manual"
    target: int = Field(25, ge=18, le=30)
    tolerance: int = Field(2, ge=1, le=4)
    dry: int = Field(35, ge=20, le=75)
    humid: int = Field(65, ge=25, le=80)
    priority: Literal["energy", "balanced", "comfort"] = "energy"
    lighting: bool = True

    @model_validator(mode="after")
    def valid(self):
        if self.humid <= self.dry:
            raise ValueError("Upper humidity must exceed lower humidity")
        return self


def limits(s):
    p = s.get("policy", Policy())
    return dict(low=p.target-p.tolerance, high=p.target+p.tolerance,
                dry=p.dry, humid=p.humid, minimum=.9)


def evaluate(s):
    p = s["policy"]
    table, paths, _, choices = sim.compare(s, limits(s))
    valid = table[table.eligible].copy()
    pick = None
    reason = "No option meets both final limits and 27 of 30 minutes."
    if len(valid):
        # Model endpoint error relative to the requested set point, in equivalent degrees.
        rh = valid.ml_rh_30_pct
        distance = (valid.ml_temp_30_C-p.target).abs() + (
            (p.dry-rh).clip(lower=0)+(rh-p.humid).clip(lower=0))/5
        valid["distance"] = distance
        valid["balanced"] = distance + valid.kWh / max(.001, valid.kWh.max())
        key = {"energy":"kWh", "comfort":"distance", "balanced":"balanced"}[p.priority]
        if not sim.reading(s)["people"]:
            key = "kWh"
        pick = valid.sort_values([key,"kWh"] if key != "kWh" else [key], kind="stable").index[0]
        best = valid.loc[pick]
        reason = {"kWh":"Lowest eligible electricity use", "distance":"Closest eligible ML forecast to target",
                  "balanced":"Best mix of ML comfort and relative electricity use"}[key]
        reason += f". {int(best.minutes_in_band)}/30 min in range. Change {-best.saved_kWh:+.3f} kWh."
    return dict(current=sim.reading(s), recommended=pick, partial_action=None,
                priority=p.priority, explanation=reason,
                options=json.loads(table.reset_index().to_json(orient="records")),
                trajectories={k:json.loads(v.to_json(orient="records")) for k,v in paths.items()}), choices


def analyze(s, priority="energy"):
    return evaluate(s)[0] if "policy" in s else sim.analyze(s, priority)


def entry(s, action, reason, delta):
    return dict(minute=s["seconds"]/60, action=action, reason=reason, delta=round(float(delta), 5))


def approve(s, action, priority):
    if "policy" not in s:
        return sim.approve(s,s,action,priority), []
    analysis, choices = evaluate(s)
    if s["policy"].mode != "manual" or action != analysis["recommended"]:
        raise ValueError("Only the current manual recommendation can be approved")
    row = next(r for r in analysis["options"] if r["action"] == action)
    return choices[action], [entry(s, action, "Manual approval. "+analysis["explanation"], -row["saved_kWh"])]


MIN_HOLD_SECONDS = 30 * 60


def stable_mode(s, old, best, free_temp):
    """Keep thermostat operation stable between ten-minute optimization passes."""
    p = s["policy"]
    last = s.get("hvac_changed_at")
    if last is not None and s["seconds"] - last < MIN_HOLD_SECONDS:
        return old
    if best == old:
        return old

    # Require room to coast inside the band before removing active conditioning.
    # The N21 thermostat already reduces compressor power near its set point.
    margin = min(.6, p.tolerance / 2)
    low, high = p.target - p.tolerance, p.target + p.tolerance
    if old == "cool" and s["temp"] > p.target and free_temp > high - margin:
        return old
    if old == "heat" and s["temp"] < p.target and free_temp < low + margin:
        return old
    if old == "off" and p.priority == "energy" and p.dry <= s["rh"] <= p.humid:
        if best == "cool" and max(s["temp"], free_temp) < high:
            return old
        if best == "heat" and min(s["temp"], free_temp) > low:
            return old
    return best


def perceived(temp, rh, speed):
    """Illustrative still-air equivalent. See PERCEIVED_COMFORT.md for assumptions."""
    strength = (0, .35, .7, 1.05, 1.4, 1.75)[int(speed)]
    benefit = strength * min(1., max(0., (temp-22)/4)) * (1-min(.5, max(0., rh-50)/100))
    return temp - benefit


def sensation(s):
    ui = s["ui"]
    lab, d = ui["lab"], ui["devices"]
    if not sim.reading(s)["people"]:
        return None
    levels = ([f["speed"] if f["on"] else 0 for f in lab["fans"]] if lab else
              [d["fanSpeed"] if d["fan"] else 0])
    feels = sum(perceived(s["temp"], s["rh"], v) for v in levels)/len(levels)
    return dict(feels_C=feels, relief_C=s["temp"]-feels)


def fan_level(temp, target, previous, heating):
    """Air movement for warm occupants. Separate start/stop thresholds avoid chatter."""
    if heating:
        return 0
    excess = temp - max(24, target)
    level = previous
    while level < 5 and excess >= .75 + level * .75:
        level += 1
    while level and excess <= level * .75 - .5:
        level -= 1
    return level


def automate(s):
    p = s.get("policy")
    if not p or p.mode != "auto":
        return s, []
    ui = deepcopy(s["ui"])
    d, lab = ui["devices"], ui["lab"]
    occupied = bool(sim.reading(s)["people"])
    changes, reasons = [], []
    switched = False
    if p.lighting:
        sun = d.get("sun", {})
        daylight = s.get("weather", {}).get("solar_W_m2", d["solarIrradiance"])
        current = any(lab["lights"]) if lab else d["lights"]
        light = occupied and (sun.get("altitude", 90) <= 0 or daylight < (80 if current else 40))
        if light != current or (lab and light and not all(lab["lights"])):
            if lab:
                lab["lights"] = [light]*len(lab["lights"])
            d["lights"] = light
            changes.append("Lights on" if light else "Lights off")
            reasons.append("Empty room" if not occupied else "Low daylight" if light else "Daylight available")
    if not occupied:
        if lab:
            for k in ("acs","fans"):
                for unit in lab[k]:
                    unit["on"] = False
            lab["pcs"] = [False]*len(lab["pcs"])
        for k in ("ac","heater","computer","fan"):
            d[k] = False
        watts = sim.loads(s["ui"],s["temp"])["watts"]
        if any(watts[k] for k in ("ac","heater","computer","fan")) or d["heater"] != s["ui"]["devices"]["heater"]:
            changes.append("Climate, fans and computers off")
            reasons.append("Vacant room")
    else:
        flux = d["solarIrradiance"]
        if flux >= 350 and s["temp"] >= p.target and d["curtainOpenness"] > 0:
            d.update(curtainOpenness=0, curtainAutoMode=False)
            changes.append("Curtains closed")
            reasons.append(f"Strong window sunlight ({flux:.0f} W/m²)")
        elif flux < 120 and d["curtainOpenness"] < 100 and d.get("sun",{}).get("altitude",0)>0:
            d.update(curtainOpenness=100, curtainAutoMode=False)
            changes.append("Curtains opened")
            reasons.append("Weak window sunlight")
        # Predict the free-running room after shading, without future weather leakage.
        old = "cool" if (any(a["on"] for a in lab["acs"]) if lab else d["ac"]) else "heat" if d["heater"] else "off"
        free = deepcopy(ui)
        free["devices"].update(ac=False,heater=False)
        if lab:
            for unit in free["lab"]["acs"]:
                unit["on"] = False
        coast = sim.event(s,s["seconds"],free)
        pred = sim.predict([coast]).iloc[0]
        free_temp = float(pred.ml_temp_30_C)
        temp = s["temp"]
        outside = ui["environment"]["outdoorTemperature"]
        # Anticipate the next control interval, using both model and short physics rollout.
        next_temp = sim.advance(coast,600)["temp"]
        lead = {"energy":0., "balanced":.25, "comfort":.5}[p.priority]
        peak = next_temp + lead*(free_temp-next_temp)
        width = p.tolerance * {"energy":1., "balanced":.8, "comfort":.6}[p.priority]
        high, low = p.target+width, p.target-width
        humid = s["rh"] > p.humid and pred.ml_rh_30_pct > p.humid
        # Stay in a mode until reaching its release threshold. At high load,
        # blend down compressor power instead of forcing an unsafe coast.
        stop = p.target
        best = old
        if old == "cool":
            if temp <= stop or (temp <= p.target+.3 and free_temp <= high and not humid):
                best = "off"
        elif old == "heat":
            if temp >= p.target-.2 or free_temp >= high:
                best = "off"
        elif max(temp,peak) >= high or (humid and temp > p.target+.5):
            best = "cool"
        elif not lab and min(temp,peak) <= low and free_temp < p.target:
            best = "heat"
        fans = lab["fans"] if lab else [dict(on=d["fan"], speed=d["fanSpeed"])]
        levels = [f["speed"] if f["on"] else 0 for f in fans]
        speed = fan_level(temp, p.target, max(levels), best=="heat")
        # Choose the lowest speed that already achieves the desired sensation.
        while speed > 1 and perceived(temp,s["rh"],speed-1) <= p.target+.5:
            speed -= 1
        # Use airflow before anticipatory cooling only inside the physical limits.
        # Recheck the next interval with actual motor heat included.
        if old=="off" and best=="cool" and speed and p.dry <= s["rh"] <= p.humid:
            trial = deepcopy(free)
            if lab:
                for f in trial["lab"]["fans"]:
                    f.update(on=True,speed=speed)
            else:
                trial["devices"].update(fan=True,fanSpeed=speed)
            ahead = sim.advance(sim.event(s,s["seconds"],trial),600)
            if (max(temp,ahead["temp"]) < p.target+p.tolerance and
                    p.dry <= ahead["rh"] <= p.humid and
                    perceived(max(temp,peak,ahead["temp"]),max(s["rh"],ahead["rh"]),speed) < high):
                best = "off"
        best = stable_mode(s,old,best,free_temp)
        switched = old != best
        # Use a lower coil command to reach the cut-out under moderate loads.
        # With excessive heat gain, hold a modulated set point inside the band.
        # Estimate passive gain from the requested temperature over one hold period.
        reference = dict(coast,temp=float(p.target))
        gain = sim.advance(reference, MIN_HOLD_SECONDS)["temp"] - p.target
        # A warming room can restart its fan during the coast interval.
        # Include that motor heat when deciding whether to pull down to cut-out.
        if not lab and gain > 0:
            expected = fan_level(p.target+gain, p.target, d["fanSpeed"] if d["fan"] else 0, False)
            if expected and (not d["fan"] or expected > d["fanSpeed"]):
                warm = sim.change(reference,s["seconds"],fan=True,fanSpeed=expected)
                gain = sim.advance(warm, MIN_HOLD_SECONDS)["temp"] - p.target
        limit = min(1.55, width-.25)
        previous = next((a["temp"] for a in lab["acs"] if a["on"]),p.target) if lab else d["acTemperature"]
        release_load = limit + (.15 if old=="cool" and previous<p.target else 0)
        command = p.target
        # During the minimum run use proportional cooling first. Only pull down
        # to cut-out once the equipment is free to stop on the next reading.
        # Allow one extra forecast horizon of proportional operation before
        # requesting additional cooling solely to create an off interval.
        settle = MIN_HOLD_SECONDS * (2 if p.priority == "energy" else 1)
        # Avoid extra pull-down cycles when humidity would rebound above the band.
        if p.priority == "energy" and pred.ml_rh_30_pct > p.humid:
            settle += MIN_HOLD_SECONDS
        unlocked = s["seconds"] - s.get("hvac_changed_at", -settle) >= settle
        if gain <= release_load and old=="cool" and unlocked:
            command = max(16,p.target-1)
        elif gain > release_load and p.priority=="energy" and width>=2 and not humid and not lab:
            # Let the inverter coast near the upper band only if it stays in range.
            relaxed = min(30,p.target+1)
            trial = sim.change(coast,s["seconds"],ac=True,acTemperature=relaxed)
            if sim.advance(trial,MIN_HOLD_SECONDS)["temp"] <= high-(.05 if previous==relaxed else .2):
                command = relaxed
        if switched or (best=="cool" and (
                any(a["temp"]!=command or not a["on"] for a in lab["acs"]) if lab else
                d["acTemperature"]!=command)) or (best=="heat" and (
                d["heaterTarget"]!=p.target or d["heaterMode"]!="auto")):
            if lab:
                for unit in lab["acs"]:
                    unit.update(on=best=="cool", temp=command)
            else:
                d.update(ac=best=="cool",heater=best=="heat")
                if best=="cool":
                    d["acTemperature"]=command
                if best=="heat":
                    d.update(heaterMode="auto",heaterTarget=p.target)
            changes.append({"cool":f"AC command {command}°C","heat":f"Heater at {p.target}°C","off":"HVAC off"}[best])
            reasons.append(f"Room {temp:.1f}°C, target {p.target}°C, {s['rh']:.0f}% RH. Without HVAC in 30 min {free_temp:.1f}°C. {p.priority.title()} priority")
            if best=="off" and outside < temp:
                reasons.append(f"Passive heat loss to {outside:.1f}°C outdoors")
        if best=="heat":
            speed = 0
        if any(level != speed for level in levels):
            for fan in fans:
                fan["on"] = bool(speed)
                if speed:
                    fan["speed"] = speed
            d["fan"] = bool(speed)
            if speed:
                d["fanSpeed"] = speed
            changes.append(f"Fan speed {speed}/5" if speed else "Fan off")
            reasons.append("Heating active" if best=="heat" else
                           f"Air {temp:.1f}°C, estimated feel {perceived(temp,s['rh'],speed):.1f}°C" if speed else
                           f"Room cool enough at {temp:.1f}°C")
    if not changes:
        return s, []
    updated = sim.event(s,s["seconds"],ui)
    if switched:
        updated["hvac_changed_at"] = s["seconds"]
    delta = sim.forecast(updated).next_kWh.iloc[-1]-sim.forecast(s).next_kWh.iloc[-1]
    return updated,[entry(s,", ".join(changes),". ".join(reasons),delta)]
