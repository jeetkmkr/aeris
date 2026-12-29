"""Run in a separate test process with the local ERA5 environment configured."""
import json
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import time

from fastapi.testclient import TestClient
import app
import guard

body = json.loads((Path(__file__).parent / "examples/bedroom.json").read_text())
body.update(location_id="IN1795", hour="2024-05-15T08:00")


def create(client, payload=body):
    room = client.post("/v2/rooms", json=payload).raise_for_status().json()
    return "/v2/rooms/"+room["id"], {"Authorization":"Bearer "+room["token"]}


def test_release():
    with TestClient(app.app) as c:
        assert c.get("/ready").json()["locations"] == 3000
        assert c.post("/v2/rooms",content=b"{}",headers={"content-type":"application/json","content-length":"1"}).status_code==400
        assert c.get("/v2/weather?location_id=IN1795&hour=9999-12-31T23:00").status_code==404
        full=c.post("/v2/rooms",json={**body,"analyze":True,"policy":{}}).raise_for_status().json()
        first="/v2/rooms/"+full["id"]
        headers={"Authorization":"Bearer "+full["token"]}
        pick=full["analysis"]["recommended"]
        assert pick
        applied=c.post(first+"/approve",headers=headers,json=dict(action=pick,revision=0,analyze=True)).raise_for_status().json()
        assert applied["revision"]==1 and applied["analysis"]["options"]
        c.delete(first,headers=headers).raise_for_status()
        url, auth = create(c)
        other, wrong = create(c)
        assert c.get(url).status_code == 403
        assert c.get(url,headers=wrong).status_code == 403
        assert c.delete(url,headers=wrong).status_code == 403
        assert c.post(url+"/event",headers=wrong,json=dict(revision=0,at_seconds=30)).status_code == 403
        assert c.get(url,headers={**auth,"Origin":"https://invalid.example"}).status_code == 403
        assert c.post("/v2/rooms",json={"ui":"x"*33000}).status_code == 413
        assert c.post("/v2/rooms",content=b"hi").status_code == 415
        assert c.get(url,headers=auth).headers["cache-control"] == "no-store"
        args = dict(hours=6,revision=0,action="AC off")
        assert c.post(url+"/replay",headers=auth,json={**args,"hours":25}).status_code==422
        assert c.post(url+"/replay",headers=auth,json={**args,"action":"invalid"}).status_code==422
        start = time.perf_counter()
        rooms = [create(c) for _ in range(8)]
        def run(pair):
            path,headers=pair
            return c.post(path+"/replay",json=args,headers=headers).raise_for_status().json()
        with ThreadPoolExecutor(8) as pool:
            results=list(pool.map(run,rooms))
        assert all(r==results[0] for r in results)
        print("8 concurrent six-hour comparisons, wall seconds",round(time.perf_counter()-start,2))
        for path,headers in rooms:
            c.delete(path,headers=headers).raise_for_status()
        base=results[0]["baseline"]["points"]
        alt=results[0]["alternative"]["points"]
        assert len(base)==37 and base[0]==alt[0] and base[-1]["energy"]!=alt[-1]["energy"]
        assert [p["outdoor"] for p in base]==[p["outdoor"] for p in alt]
        assert len(set(p["outdoor"] for p in base))==7
        assert c.get(url,headers=auth).json()["revision"]==0
        for h in range(1,7):
            r=c.post(url+"/event",headers=auth,json=dict(revision=h-1,at_seconds=h*3600)).raise_for_status().json()
            assert r["weather"]["air_C"]==base[h*6]["outdoor"]
            assert abs(r["current"]["temp_C"]-base[h*6]["temp"])<1e-7
        end,headers=create(c,{**body,"hour":"2025-12-31T23:00"})
        assert c.post(end+"/replay",headers=headers,json=args).status_code==404
        assert c.get(end,headers=headers).json()["revision"]==0
        c.delete(end,headers=headers).raise_for_status()
        app.access[url.split("/")[-1]] = ("expired",time.monotonic()-app.TTL-1)
        assert c.get(url,headers=auth).status_code==404
        c.delete(other,headers=wrong).raise_for_status()
        old=app.LIMIT
        try:
            app.LIMIT=0
            assert c.post("/v2/rooms",json=body).status_code==503
        finally:
            app.LIMIT=old
        guard.buckets["testclient"]=(0,time.monotonic())
        assert c.get("/v2/locations").status_code==429
        guard.buckets.clear()
        print("PASS isolation, limits, expiry, replay equivalence and end-of-archive handling")


if __name__=="__main__":
    test_release()
