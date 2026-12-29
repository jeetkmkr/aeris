import subprocess,sys,time,socket,json,statistics,csv,threading
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import httpx
p=Path(sys.argv[1] if len(sys.argv)>1 else '.').resolve()
with socket.socket() as sock:
 sock.bind(('127.0.0.1',0))
 port=sock.getsockname()[1]
base=f'http://127.0.0.1:{port}'
server=subprocess.Popen([sys.executable,'-m','uvicorn','app:app','--host','127.0.0.1','--port',str(port),'--log-level','error'],cwd=p)
try:
 with httpx.Client(base_url=base,timeout=httpx.Timeout(45,connect=2),trust_env=False) as c:
  for i in range(120):
   if server.poll() is not None: raise RuntimeError('Server could not start')
   try:
    if c.get('/health').status_code==200:break
   except (httpx.ConnectError,httpx.ConnectTimeout):time.sleep(.25)
  else:raise RuntimeError('server unavailable')
  subprocess.run(['node','check_client.mjs',base],cwd=p,check=True)
  rows=[]
  def room(k):
   res=c.post('/v2/rooms',json=json.loads((p/'examples'/f'{k}.json').read_text()))
   res.raise_for_status()
   return '/v2/rooms/'+res.json()['id'], {'Authorization':'Bearer '+res.json()['token']}
  def run(i):
   kind=['bedroom','lab'][i%2]
   url,headers=room(kind)
   barrier.wait(timeout=30)
   for j in range(3):
    for path,body in [('event',dict(revision=j,at_seconds=(j+1)*5)),('analyze',dict(revision=j+1,priority=['energy','balanced','comfort'][j]))]:
     t=time.perf_counter()
     r=c.post(url+'/'+path,json=body,headers=headers)
     elapsed=1000*(time.perf_counter()-t)
     r.raise_for_status()
     d=r.json()
     assert d['revision']==j+1 and d['id']==url.split('/')[-1]
     if path=='analyze':assert len(d['trajectories']['Keep settings'])==31
     rows.append([n,i,kind,path,j,elapsed,len(r.content)])
   assert c.delete(url,headers=headers).status_code==200
  for n in [1,4,8]:
   barrier=threading.Barrier(n)
   with ThreadPoolExecutor(n) as pool:list(pool.map(run,range(n)))
   for path in ['event','analyze']:
    vals=sorted(x[-2] for x in rows if x[0]==n and x[3]==path)
    print(n,path,len(vals),round(statistics.median(vals)),round(vals[-1]),flush=True)
  url,headers=room('studio')
  with ThreadPoolExecutor(6) as pool:
   codes=sorted(pool.map(lambda _:c.post(url+'/event',json=dict(revision=0,at_seconds=5),headers=headers).status_code,range(6)))
  assert codes==[200]+[409]*5 and c.get(url,headers=headers).json()['revision']==1
  print('race',codes)
  with open('N21_http.csv','w',newline='') as f:
   w=csv.writer(f);w.writerow(['sessions','client','room','route','round','ms','bytes']);w.writerows(rows)
finally:
 server.terminate()
 server.wait()
