import math,struct,json
from math import sin,cos,pi
faces=open('model.bin','r+b');ls=json.load(open('layers.json'))
if len(ls)>6:
 faces.seek(ls[6][1]*22);faces.truncate();ls=ls[:6]
else:faces.seek(0,2)
def layer(n):ls.append([n,faces.tell()//22])
def face(a,b,c,d,rgb,t=3):
 for tri in [(a,b,c),(c,d,a)]:faces.write(struct.pack('<9h4B',*(round(i*2) for p in tri for i in p),*rgb,t))
def tint(c,i,n):return [min(255,int(x*(.82+.18*cos(2*pi*i/n+2.4))))for x in bytes.fromhex(c)]
def ring(x,y,z,a,b,angle,k,n):
 t=k*2*pi/n;u,v=a*cos(t),b*sin(t)
 return x+u*cos(angle)-v*sin(angle),y+u*sin(angle)+v*cos(angle),z
def shell(x,y,bands,angle,n):
 for (z,a,b,c),(h,u,v,_) in zip(bands,bands[1:]):
  for k in range(n):
   face(ring(x,y,z,a,b,angle,k,n),ring(x,y,z,a,b,angle,k+1,n),ring(x,y,h,u,v,angle,k+1,n),ring(x,y,h,u,v,angle,k,n),tint(c,k,n))
layer('China Resources Tower')
sec=[(0,61),(135,76),(380,76),(810,61),(1150,45),(1310,27),(1394,8)]
shell(166,-3573,[(z,r,r,'a7d6db') for z,r in sec],0,40)
for i in range(16):
 for (z,a),(h,b) in zip(sec,sec[1:]):
  t=pi*i/8
  face(*[(166+(l+1.4)*cos(t+d),-3573+(l+1.4)*sin(t+d),v) for v,l,d in [(z,a,0),(z,a,.075),(h,b,.075),(h,b,0)]],(250,246,225))
layer('Bay Stadium')
shell(411,-3140,[(30,210,136,'9cbbbf'),(155,245,143,'efeee8'),(192,184,108,'fffdf1'),(179,106,64,'9aafa9'),(125,98,55,'83b582'),(123,0,0,'65a461')],.2,48)
faces.close()
json.dump(ls,open('layers.json','w'))
