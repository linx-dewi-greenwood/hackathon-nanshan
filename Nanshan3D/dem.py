import math,requests,concurrent.futures
def loc(lon,lat,z=12):return int((lon+180)/360*(2**z)),int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*2**z)
def get(p):
 x,y=p
 try:
  r=requests.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{x}/{y}.png',timeout=16)
  print(x,y,r.status_code,len(r.content))
  if r.status_code==200:open(f'{x}_{y}.png','wb').write(r.content)
 except Exception as e:print(e)
x,y=loc(113.84,22.66);u,v=loc(114.04,22.44)
with concurrent.futures.ThreadPoolExecutor(6) as t:list(t.map(get,[(a,b) for a in range(x,u+1) for b in range(y,v+1)]))
