import json,sys,time
from pathlib import Path
from copy import deepcopy
import numpy as np,pandas as pd
from engine import aeris as api
from engine.aeris import studio,lab,bedroom,event,advance,start,change
p=Path('../reports/national/N20')
weather=pd.read_csv(p/'new_weather.csv')
old=pd.read_csv(p/'policy.csv')
def scenario(kind, w, rng):
    def integer(a,b):
        return int(rng.integers(a,b+1))
    def switch():
        return bool(integer(0,1))
    ui = deepcopy({'lab':lab,'bedroom':bedroom}.get(kind,studio))
    r,d,b = ui['room'],ui['devices'],ui['lab']
    ui['environment'].update(indoorTemperature=integer(220,340)/10,
        humidity=integer(35,75), outdoorTemperature=float(w.air_C),
        outdoorHumidity=float(w.rh_pct))
    d.update(solarIrradiance=float(np.clip(w.solar_W_m2,0,1000)),
             curtainAutoMode=switch(),curtainOpenness=integer(0,100))
    if b is None:
        if kind=='hostel':
            r.update(length=3.6,width=3.2,height=2.8)
        if kind=='custom':
            r.update(length=integer(20,100)/10,width=integer(20,100)/10,height=integer(22,50)/10)
        r['occupants']=integer(0,6)
        d.update(ac=switch(),acTemperature=integer(16,30),fan=switch(),
                 fanSpeed=integer(1,5),lights=switch(),computer=switch(),router=switch(),
                 heaterMode=str(rng.choice(['low','high','auto'])),heaterTarget=integer(16,30))
        d['heater']=not d['ac'] and switch()
    else:
        b.update(teacher=switch(),ta=switch())
        for key in ['students','pcs','lights','routers']:
            b[key]=[switch() for _ in b[key]]
        for unit in b['acs']:
            unit.update(on=switch(),temp=integer(16,30))
        for fan in b['fans']:
            fan.update(on=switch(),speed=integer(1,5))
        r['occupants']=sum(b['students'])+b['teacher']+b['ta']
    initial=event(start(ui,float(w.pressure_hPa)),0,ui)
    current=advance(initial,600)
    if b is None:
        other=change(current,600,ac=not d['ac'])
    else:
        updated=deepcopy(current['ui'])
        unit=updated['lab']['acs'][integer(0,5)]
        unit['on']=not unit['on']
        other=event(current,600,updated)
    assert current['temp']==other['temp'] and current['kWh']==other['kWh']
    return current,other
rng=np.random.default_rng(23012027)
kinds=['studio','bedroom','hostel','custom','lab']
rows=[]
examples=[]
for i,w in enumerate(weather.itertuples()):
    room=kinds[i%5]
    current,other=scenario(room,w,rng)
    if i%46==0 and i<1840: examples.append((room,current))

rows=[]
for j,(kind,state) in enumerate(examples):
    begin=time.perf_counter()
    table,paths,pick,choices=api.compare(state,api.preferences)
    elapsed=time.perf_counter()-begin
    for priority in ['energy','balanced','comfort']:
        t,full,partial,reason=api.rank(table,paths,priority)
        a=t.loc[full or partial or 'Keep settings']
        b=t.loc['Keep settings']
        assert kind==old.room[j] and (not old.feasible[j] or full)
        assert not partial or (not full and not a.eligible and a.discomfort<b.discomfort)
        rows.append(dict(case=j,room=kind,occupied=old.occupied[j],priority=priority,old=old.feasible[j],full=bool(full),partial=bool(partial),choice=full or partial or 'Keep settings',minutes=a.minutes_in_band,base_minutes=b.minutes_in_band,delta_kWh=a.kWh-b.kWh,reason=reason,seconds=elapsed))
        if partial and not Path('examples/partial_input.json').exists():
            Path('examples/partial_input.json').write_text(json.dumps(dict(ui=state['ui'],pressure_hPa=state['pressure'])))
df=pd.DataFrame(rows)
df.to_csv('replay.csv',index=False)
print(df[df.occupied].groupby('priority')[['old','full','partial']].sum())
print(df.seconds.quantile([.5,.95]))
