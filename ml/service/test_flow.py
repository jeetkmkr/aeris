from pathlib import Path
import json
from app import app
from fastapi.testclient import TestClient
from copy import deepcopy
c=TestClient(app)
p=Path('examples')
p.mkdir(exist_ok=True)
def save(k,v): json.dumps(v,allow_nan=False)
save('openapi',app.openapi())
for kind,watts in [('studio',1210),('bedroom',1210),('lab',10073)]:
    body=json.loads((p/(kind+'.json')).read_text())
    r=c.post('/v2/rooms',json=body).json()
    assert r['current']['power_W']==watts,r
    c.headers['Authorization']='Bearer '+r['token']
    url='/v2/rooms/'+r['id']
    advance=c.post(url+'/event',json=dict(revision=0,at_seconds=600)).json()
    ui=deepcopy(advance['ui'])
    if kind=='lab':
        ui['lab']['pcs'][0]=False
        ui['lab']['students']=[True]*38
    else: ui['devices']['ac']=False
    payload=dict(revision=1,at_seconds=600,ui=ui)
    off=c.post(url+'/event',json=payload).json()
    for key in ['temp_C','rh_pct','energy_kWh']:assert advance['current'][key]==off['current'][key]
    if kind=='lab':assert off['current']['people']==40 and off['loads']['watts']['computer']==3335
    assert c.post(url+'/event',json=payload).status_code==409
    assert c.post(url+'/event',json=dict(revision=2,at_seconds=599)).status_code==422
    a=c.post(url+'/analyze',json={'revision':2}).json()
    assert c.get(url).json()==off
    assert len(a['trajectories']['Keep settings'])==31
    if kind=='bedroom':
        for name,obj in [('created',r),('minute10',advance),('ac_off_request',payload),('ac_off',off),('analysis',a)]:save(name,obj)
    assert c.post(url+'/approve',json=dict(revision=2,action='invalid')).status_code==422
    if a['recommended']:
        cmd=dict(revision=2,action=a['recommended'])
        result=c.post(url+'/approve',json=cmd).json()
        assert result['revision']==3 and result['seconds']==600
        assert c.post(url+'/approve',json=cmd).status_code==409
    print(kind,a['recommended'])
    assert c.delete(url).status_code==200 and c.get(url).status_code==404
body=json.loads((p/'partial_input.json').read_text())
s=c.post('/v2/rooms',json=body).json()
c.headers['Authorization']='Bearer '+s['token']
url='/v2/rooms/'+s['id']
c.post(url+'/event',json=dict(revision=0,at_seconds=600))
for mode in ['energy','balanced','comfort']:
    a=c.post(url+'/analyze',json=dict(revision=1,priority=mode)).json()
    assert a['recommended'] is None and a['partial_action']
    assert c.post(url+'/approve',json=dict(revision=1,priority=mode,action=a['partial_action'])).status_code==422
    assert c.get(url).json()['revision']==1
    if mode=='energy':save('partial_preview',a)
assert c.post(url+'/analyze',json=dict(revision=1,priority='unknown')).status_code==422
print('Partial approvals blocked')
