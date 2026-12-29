"""Verify winter heating, warm-room airflow and manual fan loads."""
import json
from pathlib import Path
from fastapi.testclient import TestClient
from app import app
from control import fan_level


def test_fan():
    assert fan_level(29,25,0,True)==0
    assert fan_level(25.5,25,0,False)==0
    assert fan_level(25.5,25,1,False)==1
    assert fan_level(24,25,5,False)==0
    assert fan_level(29,25,0,False)==5
    with TestClient(app) as c:
        for site in ("IN1795","IN2889"):
            body=json.loads((Path(__file__).parent/"examples/bedroom.json").read_text())
            body.update(location_id=site,hour="2024-12-15T14:00",policy=dict(mode="auto"))
            body["ui"]["devices"].update(fan=True,fanSpeed=5,windowFacing=270)
            room=c.post("/v2/rooms",json=body).raise_for_status().json()
            c.headers["Authorization"]="Bearer "+room["token"]
            path="/v2/rooms/"+room["id"]
            heated=0
            for i in range(1,49):
                room=c.post(path+"/event",json=dict(revision=i-1,at_seconds=i*600)).raise_for_status().json()
                d=room["ui"]["devices"]
                if d["heater"]:
                    heated+=1
                    assert not d["fan"] and room["loads"]["watts"]["fan"]==0
                if room["ui"]["environment"]["indoorTemperature"]<=25:
                    assert not d["fan"]
            print(site,"heating samples",heated,"of 48",flush=True)
            assert heated>0
            c.delete(path).raise_for_status()
        body["policy"]["mode"]="manual"
        for speed,w in enumerate([12,21,35,51,70],1):
            body["ui"]["devices"].update(fanSpeed=speed)
            room=c.post("/v2/rooms",json=body).raise_for_status().json()
            assert room["loads"]["watts"]["fan"]==w
        print("PASS manual speeds and winter interlock")


if __name__=="__main__":
    test_fan()
