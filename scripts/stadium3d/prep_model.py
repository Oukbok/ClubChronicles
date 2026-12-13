# Bereitet ein erzeugtes 3D-Modell (GLB) für das Stadionmodell im Spiel auf:
# Dreiecke verringern, Textur verkleinern, auf echte Maße bringen (längste
# waagerechte Kante = `length` Meter, Boden auf z = 0, Mitte im Ursprung, lange
# Seite entlang +Y), als kleines GLB speichern.
#   blender -b -P scripts/stadium3d/prep_model.py -- <roh.glb> <ziel.glb> <länge m> [dreiecke=8000] [textur=1024] [farbton=0]
# farbton (0..1) dreht den Farbton der Farbtextur, damit ein Fahrzeug keiner echten Lackierung gleicht.
import bpy, sys, math
from mathutils import Vector

a = sys.argv[sys.argv.index('--') + 1:]
src, dst, length = a[0], a[1], float(a[2])
tris = int(a[3]) if len(a) > 3 else 8000
tex = int(a[4]) if len(a) > 4 else 1024
hue = float(a[5]) if len(a) > 5 else 0.0

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
bpy.ops.object.select_all(action='DESELECT')
for o in meshes: o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
if len(meshes) > 1: bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

n = sum(len(p.vertices) - 2 for p in ob.data.polygons)
if n > tris:
    m = ob.modifiers.new('dec', 'DECIMATE'); m.ratio = tris / n
    bpy.ops.object.modifier_apply(modifier='dec')

def box():
    return [v.co.copy() for v in ob.data.vertices]

# Maße: lange Seite nach +Y drehen, skalieren, auf den Boden stellen
bb = box()
sx = max(v.x for v in bb) - min(v.x for v in bb); sy = max(v.y for v in bb) - min(v.y for v in bb)
if sx > sy:
    ob.rotation_mode = 'XYZ'; ob.rotation_euler.z = math.pi / 2
    bpy.ops.object.transform_apply(rotation=True)
bb = box()
k = length / max(max(v.y for v in bb) - min(v.y for v in bb), 1e-6)
ob.scale = (k, k, k); bpy.ops.object.transform_apply(scale=True)
bb = box()
ob.location = (-(max(v.x for v in bb) + min(v.x for v in bb)) / 2, -(max(v.y for v in bb) + min(v.y for v in bb)) / 2, -min(v.z for v in bb))
bpy.ops.object.transform_apply(location=True)
bpy.ops.object.shade_smooth()

for img in bpy.data.images:
    if img.size[0] > tex: img.scale(tex, int(img.size[1] * tex / img.size[0]))
    if hue and img.colorspace_settings.name == 'sRGB' and img.size[0]:
        import numpy as np, colorsys
        px = np.array(img.pixels[:], dtype=np.float32).reshape(-1, 4)
        r, g, b = px[:, 0], px[:, 1], px[:, 2]
        mx, mn = px[:, :3].max(1), px[:, :3].min(1)
        d = mx - mn + 1e-6
        h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6
        h = (h + hue) % 1.0
        sat = d / (mx + 1e-6)
        i = np.floor(h * 6).astype(int) % 6; f = h * 6 - np.floor(h * 6)
        p, q, t = mx * (1 - sat), mx * (1 - sat * f), mx * (1 - sat * (1 - f))
        px[:, 0] = np.choose(i, [mx, q, p, p, t, mx]); px[:, 1] = np.choose(i, [t, mx, mx, q, p, p]); px[:, 2] = np.choose(i, [p, p, t, mx, mx, q])
        img.pixels[:] = px.reshape(-1).tolist()

bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=82, export_yup=True, export_apply=True)
bb = box()
print('PREP', dst, 'tris', sum(len(p.vertices) - 2 for p in ob.data.polygons), 'size', [round(max(v[i] for v in bb) - min(v[i] for v in bb), 2) for i in range(3)])
