from pathlib import Path
from copy import deepcopy
from math import exp, floor, isfinite
import json, hashlib
import numpy as np
import pandas as pd
import lightgbm as lgb
base=Path(__file__).resolve().parent
for file,digest in json.loads((base/'checksums.json').read_text()).items():
    if hashlib.sha256((base/file).read_bytes()).hexdigest()!=digest:
        raise ValueError('Model file mismatch')
meta=json.loads((base/'meta.json').read_text())
bands=json.loads((base/'bands.json').read_text())
models={t:lgb.Booster(model_file=str(base/f'{t}.txt')) for t in meta['targets']}
for m in models.values():
    assert m.feature_name()==meta['features']
studio, bedroom, lab = json.loads('''[
 {
  "lab": null,
  "musicMuted": true,
  "room": {
   "length": 4.2,
   "width": 3.8,
   "height": 2.8,
   "occupants": 1
  },
  "devices": {
   "curtainOpenness": 100,
   "curtainAutoMode": false,
   "curtainTransmittance": 0.3,
   "solarIrradiance": 550,
   "ac": true,
   "heater": false,
   "heaterMode": "low",
   "heaterTarget": 22,
   "acTemperature": 24,
   "flapAngle": 30,
   "autoSwing": true,
   "fan": true,
   "fanSpeed": 3,
   "lights": false,
   "computer": true,
   "router": true
  },
  "environment": {
   "indoorTemperature": 26.4,
   "outdoorTemperature": 32,
   "humidity": 62,
   "outdoorHumidity": 74,
   "power": 1.2,
   "energy": 2.4
  },
  "forecast": {
   "predictedTemperature": 25.1,
   "forecastMinutes": 30,
   "model": "mlp"
  },
  "playback": {
   "isPlaying": false,
   "speed": 1,
   "elapsedSeconds": 1800,
   "durationSeconds": 3600
  },
  "viewMode": "3d",
  "strategy": "manual",
  "dataSource": "mock"
 },
 {
  "lab": null,
  "musicMuted": true,
  "room": {
   "length": 4.8,
   "width": 4.2,
   "height": 3,
   "occupants": 1
  },
  "devices": {
   "curtainOpenness": 100,
   "curtainAutoMode": false,
   "curtainTransmittance": 0.3,
   "solarIrradiance": 550,
   "ac": true,
   "heater": false,
   "heaterMode": "low",
   "heaterTarget": 22,
   "acTemperature": 24,
   "flapAngle": 30,
   "autoSwing": true,
   "fan": true,
   "fanSpeed": 3,
   "lights": false,
   "computer": true,
   "router": true
  },
  "environment": {
   "indoorTemperature": 26.4,
   "outdoorTemperature": 32,
   "humidity": 62,
   "outdoorHumidity": 74,
   "power": 1.2,
   "energy": 2.4
  },
  "forecast": {
   "predictedTemperature": 25.1,
   "forecastMinutes": 30,
   "model": "mlp"
  },
  "playback": {
   "isPlaying": false,
   "speed": 1,
   "elapsedSeconds": 1800,
   "durationSeconds": 3600
  },
  "viewMode": "3d",
  "strategy": "manual",
  "dataSource": "mock"
 },
 {
  "lab": {
   "teacher": true,
   "ta": true,
   "seatIds": [
    0,
    1,
    2,
    3,
    4,
    5,
    6,
    7,
    8,
    9,
    10,
    11,
    12,
    13,
    14,
    15,
    16,
    17,
    18,
    19,
    20,
    21,
    22,
    23,
    24,
    25,
    26,
    27,
    28,
    29,
    30,
    31,
    32,
    33,
    34,
    35,
    36,
    37
   ],
   "students": [
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false
   ],
   "acs": [
    {
     "on": true,
     "temp": 24
    },
    {
     "on": true,
     "temp": 24
    },
    {
     "on": true,
     "temp": 24
    },
    {
     "on": true,
     "temp": 24
    },
    {
     "on": true,
     "temp": 24
    },
    {
     "on": true,
     "temp": 24
    }
   ],
   "fans": [
    {
     "on": true,
     "speed": 3
    },
    {
     "on": true,
     "speed": 3
    },
    {
     "on": true,
     "speed": 3
    },
    {
     "on": true,
     "speed": 3
    },
    {
     "on": true,
     "speed": 3
    }
   ],
   "lights": [
    true,
    true,
    true
   ],
   "chatter": true,
   "routers": [
    true,
    true,
    true,
    true
   ],
   "pcs": [
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true
   ],
   "previous": {
    "room": {
     "length": 4.2,
     "width": 3.8,
     "height": 2.8,
     "occupants": 1
    },
    "devices": {
     "curtainOpenness": 100,
     "curtainAutoMode": false,
     "curtainTransmittance": 0.3,
     "solarIrradiance": 550,
     "ac": true,
     "heater": false,
     "heaterMode": "low",
     "heaterTarget": 22,
     "acTemperature": 24,
     "flapAngle": 30,
     "autoSwing": true,
     "fan": true,
     "fanSpeed": 3,
     "lights": false,
     "computer": true,
     "router": true
    }
   }
  },
  "musicMuted": true,
  "room": {
   "length": 11,
   "width": 12,
   "height": 3.8,
   "occupants": 2
  },
  "devices": {
   "curtainOpenness": 100,
   "curtainAutoMode": false,
   "curtainTransmittance": 0.3,
   "solarIrradiance": 550,
   "ac": true,
   "heater": false,
   "heaterMode": "low",
   "heaterTarget": 22,
   "acTemperature": 24,
   "flapAngle": 30,
   "autoSwing": true,
   "fan": true,
   "fanSpeed": 3,
   "lights": true,
   "computer": true,
   "router": true
  },
  "environment": {
   "indoorTemperature": 26.4,
   "outdoorTemperature": 32,
   "humidity": 62,
   "outdoorHumidity": 74,
   "power": 1.2,
   "energy": 2.4
  },
  "forecast": {
   "predictedTemperature": 25.1,
   "forecastMinutes": 30,
   "model": "mlp"
  },
  "playback": {
   "isPlaying": false,
   "speed": 1,
   "elapsedSeconds": 1800,
   "durationSeconds": 3600
  },
  "viewMode": "3d",
  "strategy": "manual",
  "dataSource": "mock"
 }
]''')

def number(value, low, high, integer=False):
    if type(value) not in (int, float) or not low <= value <= high or (integer and value % 1):
        raise ValueError(f'{value} outside allowed range {low} to {high}')
    return value

def switches(values, count):
    if len(values) != count or any(type(x) is not bool for x in values):
        raise ValueError(f'Expected {count} switches')
    return sum(values)

def validate(ui):
    d, r, lab_data = ui['devices'], ui['room'], ui['lab']
    number(d['solarIrradiance'], 0, 1000)
    number(d['curtainOpenness'], 0, 100)
    number(d['curtainTransmittance'], 0, 1)
    switches([d['curtainAutoMode']], 1)
    number(ui['environment']['outdoorTemperature'], -90, 65)
    number(ui['environment']['outdoorHumidity'], 0, 100)
    if lab_data is None:
        for key in ['length', 'width']:
            number(r[key], 2, 10)
        number(r['height'], 2.2, 5)
        number(r['occupants'], 0, 6, True)
        switches([d[k] for k in ['ac','heater','fan','lights','computer','router']], 6)
        number(d['acTemperature'],16,30,True)
        number(d['heaterTarget'],16,30,True)
        number(d['fanSpeed'],1,5,True)
        if d['heaterMode'] not in ['low','high','auto'] or (d['ac'] and d['heater']):
            raise ValueError('Invalid heating or cooling combination')
        return
    b = lab_data
    if (r['length'],r['width'],r['height']) != (11,12,3.8):
        raise ValueError('Unexpected lab dimensions')
    for key,count in [('students',38),('pcs',30),('lights',3),('routers',4)]:
        switches(b[key],count)
    switches([b['teacher'], b['ta']],2)
    if sorted(b['seatIds']) != list(range(38)):
        raise ValueError('Seat identities must be unique')
    for name,count,key,lo,hi in [('acs',6,'temp',16,30),('fans',5,'speed',1,5)]:
        switches([x['on'] for x in b[name]],count)
        for item in b[name]:
            number(item[key],lo,hi,True)

def loads(ui, temp):
    d, r, b = ui['devices'], ui['room'], ui['lab']
    fan_w = [0,12,21,35,51,70]
    heater = 0
    if b is None:
        acs = [d['acTemperature']] if d['ac'] else []
        fans = fan_w[int(d['fanSpeed'])] if d['fan'] else 0
        people = r['occupants']
        pc, wifi, lights = 115*d['computer'], 10*d['router'], 18*d['lights']
        if d['heater']:
            gap = d['heaterTarget'] - temp
            auto = 0 if gap <= 0 else 750 if gap <= 2 else 1500
            heater = {'auto':auto,'low':750,'high':1500}[d['heaterMode']]
    else:
        people = sum(b['students']) + b['teacher'] + b['ta']
        acs = [x['temp'] for x in b['acs'] if x['on']]
        fans = sum(fan_w[int(x['speed'])] for x in b['fans'] if x['on'])
        pc, wifi, lights = 115*sum(b['pcs']), 10*sum(b['routers']), 36*sum(b['lights'])
    ac = sum(floor(min(1450,90+400*max(0,temp-target))+.5) for target in acs)
    area = min(.58*r['length'],2.5)*min(.52*r['height'],1.65)
    full = d['solarIrradiance']*area*.7*(3 if b is not None else 1)
    f = d['curtainOpenness']/100
    solar = full*(f+(1-f)*d['curtainTransmittance'])
    watts = dict(ac=ac,fan=fans,heater=heater,lights=lights,computer=pc,router=wifi)
    return dict(watts=watts, total_W=sum(watts.values()), people=people,
                solar_W=solar, blocked_W=full-solar, compressor_W=ac-90*len(acs))

def equilibrate(temp, moisture, pressure, mass, capacity):
    if moisture < 0 or not isfinite(moisture):
        raise ValueError('Invalid moisture ratio')
    if moisture <= ratio(temp,100,pressure):
        return temp,moisture,0.
    low, high = 0., moisture*mass
    for _ in range(42):
        kg = (low+high)/2
        warm = temp+kg*2450000/capacity
        if moisture-kg/mass > ratio(warm,100,pressure):
            low = kg
        else:
            high = kg
    return temp+high*2450000/capacity, moisture-high/mass, high

def saturation(t):
    return 6.112*exp(17.67*t/(t+243.5))

def ratio(t, rh, pressure):
    v = saturation(t)*rh/100
    return .622*v/(pressure-v)

def start(ui, pressure=1013.25):
    validate(ui)
    env = ui['environment']
    temp = number(env['indoorTemperature'],-60,65)
    rh = number(env['humidity'],0,100)
    number(pressure,300,1100)
    return dict(ui=deepcopy(ui), temp=temp, rh=rh, pressure=pressure,
                seconds=0, kWh=0., moisture=ratio(temp,rh,pressure))




def advance(state, seconds):
    if not isfinite(seconds) or seconds < 0:
        raise ValueError('Elapsed time must be finite and nonnegative')
    s = deepcopy(state)
    ui = s['ui']
    r, env = ui['room'], ui['environment']
    length,width,height = r['length'],r['width'],r['height']
    area = length*width
    mass = 1.2*area*height
    flow = mass*.6/3600
    conductance = 1.5*(2*(length+width)*height+area)+1005*flow
    outside = env['outdoorTemperature']
    outdoor_water = ratio(outside,env['outdoorHumidity'],s['pressure'])
    while seconds > 0:
        dt = min(10,seconds)
        load = loads(ui,s['temp'])
        cooling = 3*load['compressor_W']
        latent = min(.2*cooling,s['moisture']*mass*2450000/dt)
        heat = conductance*(outside-s['temp']) + load['solar_W'] + load['people']*75
        heat += load['total_W']-load['watts']['ac']-cooling+latent
        water = flow*(outdoor_water-s['moisture']) + load['people']*.045/3600
        s['moisture'] += dt*(water-latent/2450000)/mass
        s['temp'] += dt*heat/(1005*mass+30000*area)
        s['temp'],s['moisture'],kg = equilibrate(
            s['temp'],s['moisture'],s['pressure'],mass,1005*mass+30000*area)
        s['condensate_g'] = s.get('condensate_g',0.) + 1000*kg
        vapour = s['pressure']*s['moisture']/(.622+s['moisture'])
        s['rh'] = 100*vapour/saturation(s['temp'])
        if not 0 <= s['rh'] <= 100+1e-8:
            raise ValueError('Humidity beyond model range. Original state preserved.')
        # Meter real integration steps, including partial compressor operation.
        meter = s.setdefault('meter', dict(enabled=0, running=0, ac_kWh=0., compressor_kWh=0., starts=0, enabled_last=False))
        enabled = load['watts']['ac'] > 0
        meter['starts'] += int(enabled and not meter['enabled_last'])
        meter['enabled_last'] = enabled
        meter['enabled'] += dt * enabled
        meter['running'] += dt * (load['compressor_W'] > 0)
        meter['ac_kWh'] += dt * load['watts']['ac'] / 3600000
        meter['compressor_kWh'] += dt * load['compressor_W'] / 3600000
        s['seconds'] += dt
        s['kWh'] += load['total_W']*dt/3600000
        seconds -= dt
    return s

def event(state, at_seconds, snapshot):
    validate(snapshot)
    previous = state['ui']
    if (previous['lab'] is None) != (snapshot['lab'] is None):
        raise ValueError('Use a separate session for the lab')
    s = advance(state, at_seconds-state['seconds'])
    s['ui'] = deepcopy(snapshot)
    d = s['ui']['devices']
    if d['curtainAutoMode']:
        sun = d['solarIrradiance']
        if sun >= 700: d['curtainOpenness'] = 0
        elif sun >= 500: d['curtainOpenness'] = 25
        elif sun >= 350: d['curtainOpenness'] = 50
        elif sun <= 200: d['curtainOpenness'] = 100
        else: d['curtainOpenness'] = previous['devices']['curtainOpenness']
    return s

def change(state, at_seconds, **devices):
    ui = deepcopy(state['ui'])
    if devices.get('ac'): ui['devices']['heater'] = False
    elif devices.get('heater'): ui['devices']['ac'] = False
    if 'curtainOpenness' in devices: ui['devices']['curtainAutoMode'] = False
    ui['devices'].update(devices)
    return event(state,at_seconds,ui)

def reading(s):
    load = loads(s['ui'],s['temp'])
    return dict(condensate_g=s.get('condensate_g',0.),minute=s['seconds']/60,temp_C=s['temp'],rh_pct=s['rh'],
                power_W=load['total_W'],energy_kWh=s['kWh'],people=load['people'],
                solar_W=load['solar_W'])

def forecast(state):
    rows = [reading(state)]
    future = state
    for _ in range(30):
        future = advance(future,60)
        rows.append(reading(future))
    frame = pd.DataFrame(rows)
    frame['next_kWh'] = frame.energy_kWh-state['kWh']
    return frame

def original_options(state):
    ui = state['ui']
    now = state['seconds']
    choices = {'Keep settings':deepcopy(state)}
    if ui['lab'] is None:
        choices['AC off'] = change(state,now,ac=False)
        for target in [24,26,27]:
            choices[f'AC {target} C'] = change(state,now,ac=True,acTemperature=target)
        if ui['devices']['heater']:
            choices['Heater off'] = change(state,now,heater=False)
    else:
        for i,unit in enumerate(ui['lab']['acs']):
            edited = deepcopy(ui)
            edited['lab']['acs'][i]['on'] = not unit['on']
            choices[f'Toggle AC {i+1}'] = event(state,now,edited)
        for target in [24,26]:
            edited = deepcopy(ui)
            for unit in edited['lab']['acs']:
                unit.update(on=True,temp=target)
            choices[f'All ACs {target} C'] = event(state,now,edited)
    for name,candidate in list(choices.items()):
        choices[name+' + close curtains'] = change(candidate,now,curtainOpenness=0)
    unique = {}
    for name,candidate in choices.items():
        if candidate not in unique.values():
            unique[name] = candidate
    return unique

def record(state):
    ui=state['ui']
    r,d,b=ui['room'],ui['devices'],ui['lab']
    env=ui['environment']
    load=loads(ui,state['temp'])
    units=b['acs'] if b else [dict(on=d['ac'],temp=d['acTemperature'])]
    targets=[x['temp'] if x['on'] else 0 for x in units]
    row=dict(is_lab=int(b is not None),length=r['length'],width=r['width'],height=r['height'],
             occupants=load['people'],air_C=env['outdoorTemperature'],outdoor_rh=env['outdoorHumidity'],
             pressure_hPa=state['pressure'],initial_C=state['temp'],initial_rh=state['rh'],
             sunlight=d['solarIrradiance'],openness=d['curtainOpenness'],solar_W=load['solar_W'],
             heater_mode=0 if b or not d['heater'] else {'low':1,'high':2,'auto':3}[d['heaterMode']],
             heater_target=d['heaterTarget'] if not b and d['heater'] and d['heaterMode']=='auto' else 0)
    row.update({f'ac_{i+1}':v for i,v in enumerate(targets+[0]*(6-len(targets)))})
    row.update({key+'_W':val for key,val in load['watts'].items()})
    return row

def enrich(frame):
    x=frame.copy()
    ac=x[[f'ac_{i}' for i in range(1,7)]]
    x['units']=(ac>0).sum(axis=1)
    x['area']=x.length*x.width
    x['mass']=1.2*x.area*x.height
    x['capacity']=1005*x.mass+30000*x.area
    x['ambient_gap']=x.air_C-x.initial_C
    x['load']=x.fan_W+x.lights_W+x.computer_W+x.router_W
    x['gain']=x.load+x.solar_W+75*x.occupants+x.heater_W
    x['exchange']=(1.5*(2*(x.length+x.width)*x.height+x.area)+1005*x.mass*.6/3600)*x.ambient_gap
    x['thermal_delta']=1800*(x.exchange+x.gain-2.4*(x.ac_W-90*x.units))/x.capacity
    x['watts_start']=x.load+x.ac_W+x.heater_W
    x['min_target']=ac.replace(0,99).min(axis=1)
    x['target_gap']=np.where(x.units>0,x.initial_C-x.min_target,0)
    x['occupant_density']=x.occupants/x.mass
    return x

def offset(x,t):
    if t=='temp_30_C': return x.initial_C.to_numpy()
    if t=='rh_30_pct': return x.initial_rh.to_numpy()
    return x.watts_start.to_numpy()/2000

def bounded(x,t,raw):
    if t=='rh_30_pct': return np.clip(raw,0,100)
    if t=='energy_30_kWh':
        fixed=x.load+np.where(x.heater_mode==3,0,x.heater_W)
        low=(fixed+90*x.units)/2000
        high=(fixed+1450*x.units+np.where(x.heater_mode==3,1500,0))/2000
        return np.clip(raw,low.to_numpy(),high.to_numpy())
    return raw
def predict(states):
    x=enrich(pd.DataFrame([record(s) for s in states])[meta['base_features']])
    results={}
    for t,model in models.items():
        raw=model.predict(x,num_threads=2)+offset(x,t)
        pred=bounded(x,t,raw)
        width=x.is_lab.astype(str).map(bands[t]).to_numpy()
        results['ml_'+t]=pred
        results['low_'+t]=bounded(x,t,pred-width)
        results['high_'+t]=bounded(x,t,pred+width)
        results['adjusted_'+t]=raw!=pred
    return pd.DataFrame(results)
def options(state):
    choices=original_options(state)
    now=state['seconds']
    if state['ui']['lab'] is None:
        for setting in [22,23,25,28]:
            choices[f'AC {setting} C']=change(state,now,ac=True,acTemperature=setting)
        for setting in [23,25,27]:
            choices[f'Heat to {setting} C']=change(state,now,heater=True,heaterMode='auto',heaterTarget=setting)
    else:
        for count in [0,2,4,6]:
            edited=deepcopy(state['ui'])
            for i,unit in enumerate(edited['lab']['acs']):
                unit.update(on=i<count,temp=23)
            choices[f'{count} ACs at 23 C']=event(state,now,edited)
    for name,candidate in list(choices.items()):
        if 'close curtains' not in name:
            choices[name+' + close curtains']=change(candidate,now,curtainOpenness=0)
            choices[name+' + open curtains']=change(candidate,now,curtainOpenness=100)
    # Extra cases supplement every previously available action.
    if state['ui']['lab'] is None:
        for target in [16,19,21]:
            cold=change(state,now,ac=True,acTemperature=target)
            choices[f'AC {target} C']=cold
            choices[f'AC {target} C + close curtains']=change(cold,now,curtainOpenness=0)
        for target in [26,28,30]:
            warm=change(state,now,heater=True,heaterMode='auto',heaterTarget=target)
            choices[f'Heat to {target} C']=warm
            choices[f'Heat to {target} C + open curtains']=change(warm,now,curtainOpenness=100)
        choices['HVAC off']=change(state,now,ac=False,heater=False)
    else:
        for count in [1,3,5,6]:
            edited=deepcopy(state['ui'])
            for i,unit in enumerate(edited['lab']['acs']):
                unit.update(on=i<count,temp=20)
            choices[f'{count} AC at 20 C + close curtains']=change(event(state,now,edited),now,curtainOpenness=0)
    for name,candidate in list(choices.items()):
        if 'curtains' not in name:
            choices[name+' + half curtains']=change(candidate,now,curtainOpenness=50)
    unique={}
    for name,candidate in choices.items():
        if candidate not in unique.values():
            unique[name]=candidate
    return unique
preferences = dict(low=23, high=27, dry=35, humid=65, minimum=0.90)

def compare(state, prefs):
    choices = options(state)
    traces, rows = {}, []
    for name,candidate in choices.items():
        try:
            path = forecast(candidate)
        except ValueError as error:
            if 'Humidity beyond' not in str(error):
                raise
            rows.append(dict(action=name,eligible=False,reason='Humidity outside model range'))
            continue
        traces[name] = path
        future = path.iloc[1:]
        end = path.iloc[-1]
        valid = (future.temp_C.between(prefs['low'],prefs['high']) &
                 future.rh_pct.between(prefs['dry'],prefs['humid']))
        discomfort = (prefs['low']-future.temp_C).clip(lower=0) + (future.temp_C-prefs['high']).clip(lower=0)
        occupied = end.people > 0
        eligible = not occupied or (valid.iloc[-1] and valid.mean() >= prefs['minimum'])
        rows.append(dict(action=name,eligible=eligible,temp_C=end.temp_C,rh_pct=end.rh_pct,
                         kWh=end.next_kWh,minutes_in_band=int(valid.sum()),
                         degree_minutes=discomfort.sum() if occupied else 0,
                         reason='Eligible' if eligible else 'Comfort limits missed'))
    table = pd.DataFrame(rows).set_index('action')
    suggestion = None
    if traces:
        supported = [key for key,path in traces.items() ]
        table['condensation'] = [key in traces and traces[key].condensate_g.max()>0 for key in table.index]
        estimates = predict([choices[key] for key in supported]) if supported else pd.DataFrame()
        estimates.index = supported
        table = table.join(estimates)
    if 'Keep settings' in traces:
        table['saved_kWh'] = table.loc['Keep settings','kWh'] - table.kWh
        feasible = table[table.eligible]
        if len(feasible):
            suggestion = feasible.kWh.idxmin()
    if traces:
        table=table.sort_values(['eligible','minutes_in_band','degree_minutes','kWh'],ascending=[False,False,True,True])
        if suggestion is not None:
            table=table.loc[[suggestion]+[i for i in table.index if i!=suggestion]]
    return table, traces, suggestion, choices

def apply_choice(current, original, choices, name, approved=False):
    if not approved or name is None:
        return deepcopy(current)
    if current != original:
        raise ValueError('The room changed. Recalculate before applying.')
    return event(current,current['seconds'],choices[name]['ui'])

def flag(event,previous,now):
    fields=['id','time','temp','rh','power']
    if any(k not in event for k in fields): return 'missing'
    if not all(isinstance(event[k],(float,int)) and isfinite(event[k]) for k in fields[1:]):
        return 'nonfinite'
    if event['id']==previous['id']: return 'duplicate'
    if event['time']<=previous['time']: return 'out_of_order'
    if event['time']>now: return 'future'
    if now-event['time']>15: return 'stale'
    if not 0<=event['rh']<=100: return 'humidity'
    if event['power']<0: return 'power'
    if abs(event['temp']-previous['temp'])>5: return 'jump'
    return 'ok'




hostel = deepcopy(studio)
hostel['room'].update(length=3.6,width=3.2,height=2.8)
custom = deepcopy(studio)
custom['room'].update(length=5,width=4,height=3,occupants=3)
busy = deepcopy(lab)
busy['lab']['students'] = [True]*38
busy['room']['occupants'] = 40
rooms = dict(studio=studio,bedroom=bedroom,hostel=hostel,custom=custom,lab=busy)

def rank(table,paths,priority):
    if priority not in ('energy','balanced','comfort'):
        raise ValueError('Unknown priority')
    if 'Keep settings' not in paths:
        return table,None,None,'Baseline unavailable'
    table=table.copy()
    for name,path in paths.items():
        future=path.iloc[1:]
        rh=future.rh_pct
        table.loc[name,'humidity_minutes']=float(((35-rh).clip(lower=0)+(rh-65).clip(lower=0)).sum())
        table.loc[name,'end_ok']=bool(23<=future.temp_C.iloc[-1]<=27 and 35<=rh.iloc[-1]<=65)
    # One degree outside the band carries the same weight as five RH points.
    table['discomfort']=table.degree_minutes+table.humidity_minutes/5
    base=table.loc['Keep settings']
    used=table.kWh/max(.001,table.kWh.max())
    penalty=table.discomfort/max(1.,table.discomfort.max())
    table['score']=used+penalty
    occupied=paths['Keep settings'].people.iloc[0]>0
    full=table[table.eligible]
    pick=partial=None
    if len(full):
        keys=['kWh'] if priority=='energy' or not occupied else (
            ['score','kWh'] if priority=='balanced' else ['minutes_in_band','discomfort','kWh'])
        ordered=full.sort_values(keys,ascending=[k!='minutes_in_band' for k in keys],kind='stable')
        pick=ordered.index[0]
        reason='Meets comfort limits' if occupied else 'Empty room: minimum electricity'
    else:
        # No fewer comfortable minutes, no new endpoint failure, measurable improvement.
        better=table[(table.minutes_in_band>=base.minutes_in_band) &
                     ((table.end_ok==True) | (not bool(base.end_ok))) &
                     (table.discomfort<=base.discomfort-1.0)]
        keys={'energy':['kWh','discomfort'],'balanced':['score','discomfort'],
              'comfort':['discomfort','kWh']}[priority]
        if len(better):
            partial=better.sort_values(keys).index[0]
        reason='No tested option meets both final limits and 27 of 30 minutes'
    table['preview_only']=~table.eligible
    order=table.sort_values(['eligible','minutes_in_band','discomfort','kWh'],ascending=[False,False,True,True]).index.tolist()
    first=pick or partial
    if first:
        order.remove(first)
        order.insert(0,first)
        row=table.loc[first]
        reason+=f". {int(row.minutes_in_band)}/30 minutes in range. Energy change {row.kWh-base.kWh:+.3f} kWh."
        if partial:
            reason+=f" Preview only. Weighted discomfort falls from {base.discomfort:.1f} to {row.discomfort:.1f}."
    return table.loc[order],pick,partial,reason

def analyze(state,priority='energy'):
    table,paths,_,_=compare(state,preferences)
    table,pick,partial,reason=rank(table,paths,priority)
    return dict(current=reading(state),recommended=pick,partial_action=partial,
                priority=priority,explanation=reason,
                options=json.loads(table.reset_index().to_json(orient='records')),
                trajectories={name:json.loads(frame.to_json(orient='records')) for name,frame in paths.items()})

def approve(current,original,name,priority='energy'):
    if current!=original:
        raise ValueError('Room changed. Request a fresh comparison.')
    table,paths,_,choices=compare(current,preferences)
    _,pick,_,_=rank(table,paths,priority)
    if not pick or name!=pick:
        raise ValueError('Only the current fully eligible recommendation may be approved')
    return apply_choice(current,original,choices,name,approved=True)
