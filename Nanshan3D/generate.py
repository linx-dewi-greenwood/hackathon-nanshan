from base import *
import math,struct,random,json,os
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import Delaunay
from shapely.affinity import affine_transform
import shapely as S
random.seed(137)
from functools import lru_cache
def local(g):return affine_transform(g,[102900,0,0,110900,-113.94*102900,-22.55*110900])
def xy(lon,lat):return (round((lon-113.94)*102900),round((lat-22.55)*110900))
land=local(land).simplify(10).buffer(0)
S.prepare(land)
def read(x,y):
 a=np.asarray(Image.open(f'{x}_{y}.png')).astype(float)
 return a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768
dem=gaussian_filter(np.vstack([np.hstack([read(x,y) for x in range(3343,3346)]) for y in range(1783,1786)]),1.35)
@lru_cache(maxsize=None)
def elev(x,y):
 u=((x/102900+113.94+180)/360*4096-3343)*256-.5
 v=(((1-math.asinh(math.tan(math.radians(22.55+y/110900)))/math.pi)/2*4096-1783)*256-.5)
 i,j=int(u),int(v)
 if not (0<=i<767 and 0<=j<767):return 0
 a,b=u-i,v-j
 h=(dem[j,i]*(1-a)+dem[j,i+1]*a)*(1-b)+(dem[j+1,i]*(1-a)+dem[j+1,i+1]*a)*b
 return round(3.7*max(0,h-38)**1.02)
def col(c,v=1):
 if isinstance(c,str):c=bytes.fromhex(c)
 return tuple(min(255,max(0,round(z*v))) for z in c)
def light(a,b,c):
 x,y,z=[b[i]-a[i] for i in range(3)];u,v,w=[c[i]-a[i] for i in range(3)]
 nx,ny,nz=y*w-z*v,z*u-x*w,x*v-y*u
 if nz<0:nx,ny,nz=-nx,-ny,-nz
 return .83+.21*(-.68*nx-.24*ny+.69*nz)/max(1,math.sqrt(nx*nx+ny*ny+nz*nz))
raw=open('model.bin','wb');counts={};layer='';segments=[]
def group(n):
 global layer
 layer=n;segments.append([n,raw.tell()//22])
def tri(a,b,c,q,tag=0):
 raw.write(struct.pack('<9h4B',*(round(z*2) for p in (a,b,c) for z in p),*q,tag))
def quad(a,b,c,d,q,tag=0):
 tri(a,b,c,q,tag);tri(a,c,d,q,tag)
def pols(g):
 if g.geom_type=='Polygon':yield g
 elif hasattr(g,'geoms'):
  for p in g.geoms:yield from pols(p)
def coords(g):return [(round(x),round(y))for x,y in g.coords]
def cover(g,c,rise=0,tag=0):
 for f in S.get_parts(S.constrained_delaunay_triangles(g)):
  a,b,d=coords(f.exterior)[:3]
  pts=[(x,y,elev(x,y)+rise) for x,y in [a,b,d]]
  tri(*pts,col(c,light(*pts)),tag)
group('Land')
edge=coords(land.exterior)
pts=[(x+random.randint(-30,30),y+random.randint(-30,30)) for x in range(-8300,8600,103) for y in range(-11700,11900,103)]
pts=np.array(list(dict.fromkeys(edge+[(x,y) for x,y in pts if S.contains_xy(land,x,y)])))
tt=pts[Delaunay(pts).simplices];tt=tt[S.contains_xy(land,*tt.mean(1).T)]
for f in tt.tolist():
 t=[(x,y,elev(x,y)) for x,y in f];h=sum(p[2] for p in t)/3
 color='ede4c8' if h<18 else 'd4dcb0' if h<55 else 'aacb96' if h<165 else '88b88d' if h<375 else '6fa887' if h<650 else '568d78'
 tri(*t,col(color,light(*t)*random.uniform(.978,1.022)))
group('Edge')
for (x,y),(u,v) in zip(edge,edge[1:]):
 for bottom,top,c in [(-390,-100,'497f7a'),(-100,-32,'80b6a4'),(-32,0,'f9eac6')]:
  a,b,d=(x,y,bottom),(u,v,bottom),(u,v,top+(elev(u,v) if not top else 0))
  quad(a,b,d,(x,y,top+(elev(x,y) if not top else 0)),col(c,light(a,b,d)))
print(len(tt),land.bounds,flush=True)
green=[];water=[];roads=[];buildings=[]
for i,t,p in A:
 x,y=xy(*p[0])
 if abs(x)>9000 or abs(y)>12300:continue
 if 'highway' in t:
  k=t['highway']
  if k in ('motorway','trunk','primary','secondary','tertiary','residential','unclassified','primary_link','motorway_link','trunk_link') and not t.get('tunnel'):
   g=local(LineString(p)).simplify(7)
   if S.intersects(land,g):
    size=4 if k in ('motorway','trunk') else 3 if k=='primary' else 2 if k in ('secondary','tertiary') else 1
    roads.append((size,g.intersection(land)))
  continue
 if p[0]!=p[-1] or len(p)<4:continue
 if 'building' in t and t['building'] not in ('no','roof'):
  if not S.contains_xy(land,x,y):continue
  g=local(Polygon(p)).simplify(3.8)
  if not g.is_valid or g.area<80 or g.area>115000:continue
  try:
   h=float(t.get('height','0').replace('m','').strip()) or float(t.get('building:levels',0))*3.3
  except:h=0
  buildings.append((i,g,h,t.get('name','')))
 elif t.get('natural') in ('water','wood','scrub','grassland') or t.get('landuse') in ('grass','forest','reservoir') or t.get('leisure') in ('garden','park','golf_course'):
  g=local(Polygon(p))
  if g.area<14000:continue
  g=g.simplify(12).buffer(0).intersection(land)
  (water if t.get('natural')=='water' or t.get('landuse')=='reservoir' else green).extend(pols(g))
group('Parks')
for g in green:
 if g.area>0 and g.area<1450000:cover(g,random.choice(['add09a','9ec994','99c49c']),5)
rels,wmap=pickle.load(open('ponds','rb'))
for _,t,ids in rels:
 for part in polygonize([LineString(wmap[i]) for i in ids if i in wmap]):
  print(t.get('name'),round(part.area*11000,2))
  water.extend(pols(local(part).simplify(10).intersection(land)))
group('Lakes')
for g in water:
 if g.area>0:cover(g,'69b5bd',25)
print(len(green),len(water),len(roads),len(buildings),flush=True)
def strip(a,b,w,h,c):
 x,y=a;u,v=b;z=elev(x,y)+h;f=elev(u,v)+h
 m=math.hypot(x-u,y-v)
 if m<1:return
 dx=w*(u-x)/m;dy=w*(v-y)/m
 quad((x-dy-dx*.24,y+dx-dy*.24,z),(x+dy-dx*.24,y-dx-dy*.24,z),(u+dy+dx*.24,v-dx+dy*.24,f),(u-dy+dx*.24,v+dx+dy*.24,f),col(c))
group('Streets')
for size,g in roads:
 for l in S.get_parts(g):
  if l.length<10:continue
  p=coords(l)
  for a,b in zip(p,p[1:]):
   if size>1:strip(a,b,6+size*6,10+size*2,'c5bda9')
   strip(a,b,size*6+1,12+size*2,'fff9eb' if size<4 else 'f6c17a')
group('Buildings')
measured=0
for i,g,h,name in buildings:
 x,y=round(g.centroid.x),round(g.centroid.y)
 z=elev(x,y)+14
 if i==529272473:
  print('CR',x,y);continue
 if h>0:measured+=1
 else:h=random.uniform(9,22) if g.area<1300 else random.uniform(14,42)
 h=max(11,min(410,h));top=z+round(h*3.55)
 base=random.choice(['e2ded2','e5ddcd','e0ddd0','eae2d2','f2d5b3','dbd9ca']) if h<65 else random.choice(['acc7c9','a4c3c6','c8d6d5','87acbc','ccdbd8'])
 q=col(random.choice(['fff9e9','fffaec','fbf4e6','ffeccf','edf3ec']) if h<90 else 'e4eee8')
 tag=1 if h<40 else 2
 p=coords(S.orient_polygons(g).exterior)
 for a,b in zip(p,p[1:]):
  aa=(*a,z-14);bb=(*b,z-14);dd=(*b,top)
  c=col(base,light(aa,bb,dd));quad(aa,bb,dd,(*a,top),c,tag)
  if h>90 and math.dist(a,b)>14:
   dx=(b[1]-a[1])*0.8/math.dist(a,b);dy=-(b[0]-a[0])*0.8/math.dist(a,b)
   for j in [top-13,top-24]:
    A1=(a[0]+dx,a[1]+dy);B1=(b[0]+dx,b[1]+dy)
    quad((*A1,j),(*B1,j),(*B1,j+5),(*A1,j+5),q,tag)
 for f in S.get_parts(S.constrained_delaunay_triangles(g)):
  v=coords(f.exterior)[:3];tri(*[(a,b,top) for a,b in v],q,tag)
  if h>25:tri(*[(a+int(h*.86),b+int(h*.58),z-7) for a,b in v],col('b6baa9'),tag)
print('measured',measured,'triangles',raw.tell()//22,flush=True)
json.dump(segments,open('layers.json','w'))
raw.close()
json.dump([[i,round(g.centroid.x),round(g.centroid.y),h or None,name] for i,g,h,name in buildings],open('osm_index.json','w'),ensure_ascii=False)
json.dump([[round(g.centroid.x),round(g.centroid.y),14+elev(round(g.centroid.x),round(g.centroid.y))+round(max(11,min(410,h or 18))*3.55)] for i,g,h,name in buildings],open("sites.json","w"))

