from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field
from engine import aeris as sim
from threading import RLock
from uuid import uuid4
from copy import deepcopy
import time, secrets
from threading import BoundedSemaphore
from contextlib import contextmanager
import guard, history, control
from weather import archive, weather
from weather import router

app=FastAPI(title="AERIS N19 local integration",version="2.0")
app.include_router(router)
app.middleware("http")(guard.protect)
app.add_middleware(CORSMiddleware,allow_origins=guard.origins,allow_methods=["GET","POST","DELETE"],allow_headers=["Content-Type","Authorization"])
workers = BoundedSemaphore(3)

@contextmanager
def compute():
    if not workers.acquire(timeout=15):
        raise HTTPException(503,"Simulator busy. Retry shortly.")
    try:
        yield
    finally:
        workers.release()

access = {}
TTL = 1800
LIMIT = 128

def expire():
    now = time.monotonic()
    for sid, (_, last) in list(access.items()):
        if now-last >= TTL:
            del sessions[sid], access[sid]

sessions={}
lock=RLock()
class Body(BaseModel):
    model_config=ConfigDict(extra='forbid',strict=True,allow_inf_nan=False)
class Create(Body):
    analyze: bool = False
    policy: control.Policy | None = None
    location_id: str | None = Field(None, pattern=r"^IN[0-9]{4}$")
    hour: str | None = Field(None, max_length=16)
    ui:dict
    pressure_hPa:float=Field(default=1013.25,ge=300,le=1100)
class Version(Body):
    revision:int=Field(ge=0)
class Update(Version):
    policy: control.Policy | None = None
    analyze:bool=False
    at_seconds:float=Field(ge=0)
    ui:dict|None=None
from typing import Literal
class Preference(Version):
    priority:Literal['energy','balanced','comfort']='energy'
class Approve(Preference):
    analyze: bool = False
    action:str

def project(ui):
    ui=deepcopy({k:ui[k] for k in ['room','devices','lab','environment']})
    b=ui['lab']
    if b is not None:
        ui['room']['occupants']=sum(b['students'])+b['teacher']+b['ta']
        d=ui['devices']
        d.update(ac=any(x['on'] for x in b['acs']),heater=False,
                 fan=any(x['on'] for x in b['fans']),lights=any(b['lights']),
                 computer=any(b['pcs']),router=any(b['routers']),
                 fanSpeed=max([x['speed'] for x in b['fans'] if x['on']] or [0]))
    sim.validate(ui)
    sim.loads(ui,26)
    return ui

def checked(fn):
    try: return fn()
    except (KeyError,ValueError,TypeError,IndexError,ArithmeticError,AttributeError) as e:
        raise HTTPException(422,detail='Check full room snapshot, time and settings: '+str(e)) from e

def fetch(sid,version=None):
    expire()
    if sid not in sessions: raise HTTPException(404,'Session expired or unknown')
    token,_ = access[sid]
    guard.authorize(token)
    access[sid] = token,time.monotonic()
    rev,state=sessions[sid]
    if version is not None and version!=rev: raise HTTPException(409,'Stale revision. Refresh state.')
    return rev,state

def view(sid,rev,s):
    ui=project(s['ui'])
    r=sim.reading(s)
    ui['environment'].update(indoorTemperature=s['temp'],humidity=s['rh'],power=r['power_W']/1000,energy=s['kWh'])
    return dict(**({"policy":s["policy"].model_dump()} if "policy" in s else {}),sensation=control.sensation(s),meter=s.get('meter'),weather=s.get('weather'),id=sid,revision=rev,seconds=s['seconds'],pressure_hPa=s['pressure'],ui=ui,current=r,loads=sim.loads(ui,s['temp']))

def commit(sid,rev,s):
    result=checked(lambda:view(sid,rev,s))
    sessions[sid]=(rev,s)
    return result

@app.get('/health')
def health():return dict(status='ok',engine='N21',model='N19')
@app.post('/v2/rooms')
def create(body:Create):
    def init():
        ui=project(body.ui)
        state = sim.event(sim.start(ui,body.pressure_hPa),0,ui)
        if body.location_id is not None or body.hour is not None:
            if not body.location_id or not body.hour:
                raise HTTPException(422,"Specify location and UTC hour together")
            row = weather(body.location_id,body.hour)
            state.update(site=body.location_id,start_utc=row["utc"])
            state = history.apply_weather(state,row)
        if body.policy:
            state["policy"] = body.policy
        return control.automate(state)
    with compute():
        state, decisions = checked(init)
        analysis = checked(lambda:control.analyze(state)) if body.analyze else None
    with lock:
        expire()
        if len(sessions)>=LIMIT:
            raise HTTPException(503,"Room capacity reached")
        sid, token = uuid4().hex, secrets.token_urlsafe(32)
        result = commit(sid,0,state)
        if analysis is not None:
            result["analysis"] = analysis
        access[sid] = token,time.monotonic()
        return dict(**result,token=token,**({"decisions":decisions} if body.policy else {}))

@app.get('/v2/rooms/{sid}')
def read(sid:str):
    with lock:return view(sid,*fetch(sid))

@app.post('/v2/rooms/{sid}/event')
def event(sid:str,body:Update):
    with lock:
        rev,s=fetch(sid,body.revision)
        if not 0<=body.at_seconds-s['seconds']<=3600:raise HTTPException(422,'Advance by 0 to 3600 seconds')
    samples=[]
    decisions=[]
    def update():
        advanced=s
        if body.analyze or "policy" in s:
            while advanced["seconds"]+600 < body.at_seconds:
                advanced=history.advance(advanced,advanced["seconds"]+600)
                advanced, entries = control.automate(advanced)
                decisions.extend(entries)
                samples.append(dict(minute=advanced["seconds"]/60,temp_C=advanced["temp"],next_kWh=advanced["kWh"],
                                    humidity=advanced["rh"],solar=advanced["ui"]["devices"]["solarIrradiance"]))
        advanced = history.advance(advanced,body.at_seconds)
        if body.ui is None:
            return advanced
        ui = project(body.ui)
        if "weather" in advanced:
            ui["environment"] = deepcopy(advanced["ui"]["environment"])
            advanced = sim.event(advanced,body.at_seconds,ui)
            return history.apply_weather(advanced,advanced["weather"])
        return sim.event(advanced,body.at_seconds,ui)
    with compute():
        updated = checked(update)
        if body.policy:
            updated = dict(updated,policy=body.policy)
        updated, entries = checked(lambda:control.automate(updated))
        decisions.extend(entries)
        analysis = checked(lambda:control.analyze(updated,priority="energy")) if body.analyze else None
    with lock:
        fetch(sid,rev)
        result = commit(sid,rev+1,updated)
        if "policy" in updated:
            result["decisions"] = decisions
        if analysis is not None:
            result["analysis"] = analysis
            result["samples"] = samples
        return result

@app.post("/v2/rooms/{sid}/analyze")
def analyze(sid:str,body:Preference):
    with lock: rev,s=fetch(sid,body.revision)
    with compute():
        result=checked(lambda:control.analyze(s,priority=body.priority))
    with lock: fetch(sid,rev)
    return dict(id=sid,revision=rev,**result)

@app.post("/v2/rooms/{sid}/approve")
def approve(sid:str,body:Approve):
    with lock: rev,s=fetch(sid,body.revision)
    with compute():
        updated, decisions=checked(lambda:control.approve(s,body.action,body.priority))
        analysis = checked(lambda:control.analyze(updated,body.priority)) if body.analyze else None
    with lock:
        fetch(sid,rev)
        result = commit(sid,rev+1,updated)
        if "policy" in updated:
            result["decisions"] = decisions
        if analysis is not None:
            result["analysis"] = analysis
        return result

class Replay(Version):
    hours:int=Field(ge=1,le=24)
    action:str=Field(max_length=120)

@app.post("/v2/rooms/{sid}/replay")
def replay(sid:str,body:Replay):
    with lock: rev,s=fetch(sid,body.revision)
    with compute():
        result=checked(lambda:history.replay(s,body.hours,body.action))
    with lock: fetch(sid,rev)
    return dict(revision=rev,**result)

@app.get("/ready")
def ready():
    root,sites=archive()
    if not sites or not (root/"weather_v1"/"IN1795.parquet").is_file() or len(sim.models)!=3:
        raise HTTPException(503,"Release assets unavailable")
    return dict(model="N19",engine="N21",locations=len(sites))

@app.delete('/v2/rooms/{sid}')
def delete(sid:str):
    with lock:
        fetch(sid)
        del sessions[sid], access[sid]
        return {'deleted':True}
