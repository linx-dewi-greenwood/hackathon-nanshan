import bpy,os,sys,json,numpy as np
from pathlib import Path
d=Path(sys.argv[sys.argv.index('--')+1]).absolute()
bpy.ops.wm.read_factory_settings(use_empty=True)
raw=np.fromfile(d/'model.bin',dtype=[('p','<i2',(3,3)),('c','u1',4)])
layers=json.load(open(d/'layers.json'))+[['',len(raw)]]
mat=bpy.data.materials.new('Nanshan • painted clay')
mat.use_nodes=True
tree=mat.node_tree
attr=tree.nodes.new('ShaderNodeVertexColor');attr.layer_name='Tint'
tree.links.new(attr.outputs[0],tree.nodes.get('Principled BSDF').inputs['Base Color'])
for (name,a),(_,b) in zip(layers,layers[1:]):
 data=raw[a:b]
 pts=data['p'].astype('f')
 keep=np.linalg.norm(np.cross(pts[:,1]-pts[:,0],pts[:,2]-pts[:,0]),axis=1)>0
 data=data[keep]
 points,idx=np.unique(data['p'].reshape(-1,3),axis=0,return_inverse=True)
 idx=idx.reshape(-1,3)
 _,unique=np.unique(np.sort(idx,axis=1),axis=0,return_index=True)
 idx=idx[unique]
 data=data[unique]
 me=bpy.data.meshes.new(name)
 me.from_pydata((points.astype(float)/200).tolist(),[],idx.reshape(-1,3).tolist())
 me.update()
 obj=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(obj)
 tint=me.color_attributes.new('Tint','BYTE_COLOR','CORNER')
 rgb=np.repeat(data['c'],3,axis=0)/255.;rgb[:,3]=1.
 tint.data.foreach_set('color_srgb',rgb.astype('f').ravel())
 me.materials.append(mat)
 print(name,len(me.polygons),"invalid repaired:",me.validate())
bpy.context.scene.unit_settings.scale_length=100
for screen in bpy.data.screens:
 for a in screen.areas:
  if a.type=='VIEW_3D':
   a.spaces.active.shading.color_type='VERTEX'
   a.spaces.active.overlay.show_overlays=False
   a.spaces.active.region_3d.view_distance=310
   a.spaces.active.region_3d.view_rotation=(.834,.418,.162,.325)
bpy.ops.wm.save_as_mainfile(filepath=str(d/'Nanshan.blend'),compress=True)
