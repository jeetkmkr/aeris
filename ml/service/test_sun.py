"""Check the directional window extension with the real IN1795 archive."""
from datetime import datetime
from pathlib import Path
import json
from fastapi.testclient import TestClient
from app import app
from sun import project_window
from weather import weather


def test_sun():
    for hour in ("02", "06", "10", "16"):
        stamp = "2024-05-15T"+hour+":00"
        row = weather("IN1795", stamp)
        east, west = [project_window(datetime.fromisoformat(row["utc"]),row,f) for f in (90,270)]
        print(hour, "UTC", round(east["altitude"],1), "degrees", round(east["flux"]), round(west["flux"]), "W/m2 east/west")
        if hour=="02":
            assert east["beam"] > 0 == west["beam"]
        if hour=="06":
            assert east["altitude"] > 70
        if hour=="10":
            assert west["beam"] > 0 == east["beam"]
        if hour=="16":
            assert east["flux"] == west["flux"] == 0
    body=json.loads((Path(__file__).parent/"examples/bedroom.json").read_text())
    body.update(location_id="IN1795",hour="2024-05-15T02:00")
    body["ui"]["devices"]["windowFacing"]=90
    with TestClient(app) as client:
        room=client.post("/v2/rooms",json=body).raise_for_status().json()
        client.headers["Authorization"]="Bearer "+room["token"]
        path="/v2/rooms/"+room["id"]
        replay=client.post(path+"/replay",json=dict(revision=0,hours=1,action="Keep settings")).raise_for_status().json()
        evt=client.post(path+"/event",json=dict(revision=0,at_seconds=3600,analyze=True)).raise_for_status().json()
        assert len(evt["samples"])==5 and "analysis" in evt
        assert abs(evt["current"]["temp_C"]-replay["baseline"]["points"][-1]["temp"]) < 1e-7
        assert evt["ui"]["devices"]["sun"] != room["ui"]["devices"]["sun"]
        assert client.delete(path).status_code==200
    print("PASS sun direction, replay and catch-up")


if __name__ == "__main__":
    test_sun()
