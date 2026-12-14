# Bereitet ein erzeugtes 3D-Modell (GLB) für das Stadionmodell im Spiel auf:
# Dreiecke verringern, Textur verkleinern, auf echte Maße bringen (längste
# waagerechte Kante = `length` Meter, Boden auf z = 0, Mitte im Ursprung, lange
# Seite entlang +Y), als kleines GLB speichern.
#   blender -b -P scripts/stadium3d/prep_model.py -- <roh.glb> <ziel.glb> <länge m> [dreiecke=8000] [textur=1024] [farbton=0] [dach=0] [glatt=40]
# glatt: Winkel in Grad, bis zu dem Kanten weich schattiert werden; 0 = alle Flächen kantig (für Häuser mit großen
# ebenen Wänden: weiche Schattierung über wenige große Dreiecke sieht dort fleckig und „verrußt“ aus).
# dach (0..1): legt eine graue Platte in dieser Höhe (Anteil der Gesamthöhe) ein – für erzeugte Flachdachhäuser, deren Dach offen oder zu tief ist.
# farbton (0..1) dreht den Farbton der Farbtextur, damit ein Fahrzeug keiner echten Lackierung gleicht.
import bpy, sys, math
from mathutils import Vector

a = sys.argv[sys.argv.index('--') + 1:]
src, dst, length = a[0], a[1], float(a[2])
tris = int(a[3]) if len(a) > 3 else 8000
tex = int(a[4]) if len(a) > 4 else 1024
hue = float(a[5]) if len(a) > 5 else 0.0
roof = float(a[6]) if len(a) > 6 else 0.0
smooth = float(a[7]) if len(a) > 7 else 40.0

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

# Dreiecke verringern. Das einfache Zusammenlegen zerreißt die Textur an den Nähten (Fetzen auf Dach und
# Seiten). Deshalb bekommt das verkleinerte Netz eine neue Abwicklung und die Farbe wird vom Original
# darauf übertragen (gebacken). Ohne Farbtextur bleibt es beim Verkleinern.
n = sum(len(p.vertices) - 2 for p in ob.data.polygons)
has_tex = any(i.size[0] for i in bpy.data.images)
if n > tris:
    high = ob
    if has_tex:
        bpy.ops.object.duplicate()
        ob = bpy.context.view_layer.objects.active
    if has_tex:
        # Nähte der alten Abwicklung verschweißen, sonst reißt das Verkleinern dort Spalten und Splitter auf
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.mesh.normals_make_consistent(inside=False)
        bpy.ops.object.mode_set(mode='OBJECT')
        n = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    m = ob.modifiers.new('dec', 'DECIMATE'); m.ratio = tris / n
    bpy.ops.object.modifier_apply(modifier='dec')
    if has_tex:
        bb0 = [v.co for v in ob.data.vertices]
        diag = (Vector((max(v.x for v in bb0), max(v.y for v in bb0), max(v.z for v in bb0))) - Vector((min(v.x for v in bb0), min(v.y for v in bb0), min(v.z for v in bb0)))).length
        while ob.data.uv_layers: ob.data.uv_layers.remove(ob.data.uv_layers[0])
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.003)
        bpy.ops.object.mode_set(mode='OBJECT')
        img = bpy.data.images.new('baked', tex, tex)
        mat = bpy.data.materials.new('baked'); mat.use_nodes = True
        nt = mat.node_tree; bsdf = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED')
        node = nt.nodes.new('ShaderNodeTexImage'); node.image = img
        nt.links.new(node.outputs['Color'], bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = 0.7; bsdf.inputs['Metallic'].default_value = 0.0
        ob.data.materials.clear(); ob.data.materials.append(mat)
        nt.nodes.active = node
        sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 2; sc.cycles.device = 'CPU'
        bpy.ops.object.select_all(action='DESELECT'); high.select_set(True); ob.select_set(True); bpy.context.view_layer.objects.active = ob
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, use_selected_to_active=True, cage_extrusion=diag * 0.03, max_ray_distance=0.0, margin=8)
        bpy.data.objects.remove(high, do_unlink=True)
        for i in list(bpy.data.images):
            if i is not img: bpy.data.images.remove(i)
        bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob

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
if smooth <= 0: bpy.ops.object.shade_flat()
else:
    try: bpy.ops.object.shade_smooth_by_angle(angle=math.radians(smooth))
    except Exception: bpy.ops.object.shade_smooth()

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

if roof:
    zt = max(v.z for v in box())
    bb = [v for v in box() if v.z > zt * 0.85]  # nur der Umriss des obersten Geschosses, nicht Vordach oder Anbau
    x0, x1 = min(v.x for v in bb), max(v.x for v in bb); y0, y1 = min(v.y for v in bb), max(v.y for v in bb)
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, zt * roof))
    slab = bpy.context.view_layer.objects.active; slab.scale = ((x1 - x0) - 0.5, (y1 - y0) - 0.5, 0.12); bpy.ops.object.transform_apply(scale=True)
    sm = bpy.data.materials.new('roof'); sm.use_nodes = True
    sb = next(x for x in sm.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); sb.inputs['Base Color'].default_value = (0.2, 0.21, 0.23, 1); sb.inputs['Roughness'].default_value = 0.9
    slab.data.materials.append(sm)
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=82, export_yup=True, export_apply=True)
bb = box()
print('PREP', dst, 'tris', sum(len(p.vertices) - 2 for p in ob.data.polygons), 'size', [round(max(v[i] for v in bb) - min(v[i] for v in bb), 2) for i in range(3)])
