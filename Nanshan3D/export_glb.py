# Export a separate glTF for model viewers. Undo the Blender viewport scaling.
import bpy,sys,os
from pathlib import Path
d=Path(sys.argv[sys.argv.index('--')+1]).absolute()
bpy.ops.wm.open_mainfile(filepath=str(d/'Nanshan.blend'))
bpy.context.scene.unit_settings.scale_length=1
for ob in bpy.context.scene.objects:
 ob.scale=(100,100,100)
bpy.ops.export_scene.gltf(filepath=str(d/'Nanshan.glb'), export_format='GLB',export_yup=True, export_attributes=False)
