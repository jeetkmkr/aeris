"""Regenerate the Engineering evidence with python test_physics.py."""
import json
from pathlib import Path
from datetime import datetime
from engine import aeris as sim
from weather import weather
from sun import project_window

root = Path(__file__).resolve().parent


def test_physics():
    ui = json.loads((root / "examples/bedroom.json").read_text())["ui"]
    on = sim.advance(sim.start(ui), 1800)
    ui["devices"]["ac"] = False
    off = sim.advance(sim.start(ui), 1800)
    ui["room"]["occupants"] = 3
    busy = sim.advance(sim.start(ui), 1800)
    opened = sim.loads(ui, 26.4)["solar_W"]
    ui["devices"]["curtainOpenness"] = 0
    closed = sim.loads(ui, 26.4)["solar_W"]

    def light(hour, angle):
        row = weather("IN1795", f"2024-05-15T{hour}:00")
        return project_window(datetime.fromisoformat(row["utc"]), row, angle)

    east, west = [light("02", a)["beam"] for a in (90, 270)]
    night = light("16", 90)["flux"]
    checks = {
        "Closing curtains reduces solar gain": (closed < opened, f"{opened:.0f} to {closed:.0f} W"),
        "Adding two occupants raises temperature": (busy["temp"] > off["temp"], f"+{busy['temp']-off['temp']:.3f} °C"),
        "Switching AC off raises temperature": (off["temp"] > on["temp"], f"+{off['temp']-on['temp']:.2f} °C"),
        "Electricity stays nonnegative at each endpoint": (min(s["kWh"] for s in (on, off, busy)) >= 0, f"AC on {on['kWh']:.3f} kWh"),
        "Morning beam reaches east before west": (east > 0 == west, f"{east:.0f} vs {west:.0f} W/m²"),
        "Nighttime window flux vanishes": (night == 0, f"{night:.0f} W/m²"),
    }
    for name, (passed, value) in checks.items():
        if not passed:
            raise AssertionError((name, value))
    if __name__ == "__main__":
        output = root.parents[1] / "frontend/src/components/analytics/physics.json"
        output.write_text(json.dumps({k: v for k, (_, v) in checks.items()}, indent=2)+"\n")
        print("Passed", len(checks))


if __name__ == "__main__":
    test_physics()
