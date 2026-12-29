"""Exercise live policy endpoints with N19, N21 and archived ERA5."""
from pathlib import Path
import json
from fastapi.testclient import TestClient
from app import app


def test_control():
    with TestClient(app) as c:
        def start(mode="auto", hour="16", target=24, occupants=1, lighting=True, room="bedroom", temp=28):
            body=json.loads((Path(__file__).parent/"examples"/(room+".json")).read_text())
            body["ui"]["room"]["occupants"]=occupants
            body["ui"]["environment"]["indoorTemperature"]=temp
            body["ui"]["devices"].update(ac=False,lights=False,windowFacing=90)
            body.update(location_id="IN1795",hour=f"2024-05-15T{hour}:00",policy=dict(
                mode=mode, target=target, tolerance=1, lighting=lighting,priority="comfort"))
            r=c.post("/v2/rooms",json=body).raise_for_status().json()
            c.headers["Authorization"]="Bearer "+r["token"]
            return "/v2/rooms/"+r["id"],r

        url,r=start(mode="manual")
        assert not r["decisions"] and not r["ui"]["devices"]["lights"]
        invalid=c.post(url+"/event",json=dict(revision=0,at_seconds=0,policy=dict(dry=70,humid=50)))
        assert invalid.status_code==422
        result=c.post(url+"/event",json=dict(revision=0,at_seconds=0,analyze=True,policy=dict(
            mode="auto",target=24,priority="balanced"))).raise_for_status().json()
        assert result["ui"]["devices"]["lights"] and result["decisions"]
        assert c.post(url+"/approve",json=dict(revision=1,action="Keep settings")).status_code==422
        url,r=start()
        assert r["ui"]["devices"]["ac"] and r["ui"]["devices"]["lights"]
        print("Night",r["decisions"])
        url,r=start(temp=16)
        assert r["ui"]["devices"]["heater"] and not r["ui"]["devices"]["ac"]
        url,r=start(lighting=False)
        assert not r["ui"]["devices"]["lights"]
        url,r=start(occupants=0)
        assert not any(r["ui"]["devices"][k] for k in ("ac","fan","computer","lights","heater"))
        url,r=start(hour="02")
        print("Morning",r["decisions"])
        assert r["ui"]["devices"]["curtainOpenness"]==0
        assert not r["ui"]["devices"]["lights"]
        url,r=start(hour="12")
        for j in range(3):
            r=c.post(url+"/event",json=dict(revision=j,at_seconds=(j+1)*3600,analyze=True)).raise_for_status().json()
            print("Sunset",r["decisions"])
        assert r["ui"]["devices"]["lights"]
        url,r=start(room="lab")
        assert all(r["ui"]["lab"]["lights"])
        print("PASS")


if __name__=="__main__":
    test_control()
