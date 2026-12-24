"""Bake edited mesh objects to a NEW output directory. Blender 4.3, one unit per 100 m."""
import bpy,sys,numpy as np, json
from pathlib import Path
src,dst=[Path(a).resolve() for a in sys.argv[sys.argv.index('--')+1:]]
dst.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(src))
layers=[];count=0
with (dst/'model.bin').open('xb') as f:
 for ob in bpy.context.scene.objects:
  if ob.type!='MESH' or ob.hide_render:continue
  me=ob.data
  me.calc_loop_triangles()
  n=len(me.loop_triangles)
  if n==0:continue
  layers.append([ob.name,count])
  vs=np.empty(len(me.vertices)*3,'f')
  me.vertices.foreach_get('co',vs)
  world=np.array(ob.matrix_world)
  vs=(vs.reshape(-1,3)@world[:3,:3].T+world[:3,3])*200.
  if np.abs(vs).max()>32767:raise ValueError(ob.name+' exceeds int16 coordinate range')
  indices=np.empty(n*3,np.int32);me.loop_triangles.foreach_get('vertices',indices)
  out=np.zeros(n,dtype=[('p','<i2',(3,3)),('c','u1',4)])
  out['p']=np.rint(vs[indices].reshape(n,3,3))
  tint=me.color_attributes.get('Tint')
  if tint and tint.domain=='CORNER':
   c=np.empty(len(me.loops)*4,'f');tint.data.foreach_get('color_srgb',c)
   loops=np.empty(n*3,np.int32);me.loop_triangles.foreach_get('loops',loops)
   out['c'][:,:3]=np.rint(c.reshape(-1,4)[loops].reshape(n,3,4).mean(1)[:,:3]*255).clip(0,255)
  else:out['c'][:,:3]=[232,219,194]
  out.tofile(f);count+=n
(dst/'layers.json').write_text(json.dumps(layers))
print(count,'faces written')

