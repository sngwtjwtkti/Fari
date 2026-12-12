"""Blender studio render (run by Blender: blender -b -P render_studio.py -- <out_dir> <png> [samples] [w] [h]).
Imports every out/*.stl (millimetres), gives each a material by name, lights it like a product shoot (large soft key, fill, rim,
curved backdrop that catches the shadow) and renders with Cycles on CPU. Names that contain 'proxy' or 'motor' or 'servo' are
bought parts (metal / dark); others are printed parts (matte graphite). Nothing here is product specific."""
import bpy, sys, os, glob, math
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index("--") + 1:]
out_dir, png = argv[0], argv[1]
samples = int(argv[2]) if len(argv) > 2 else 48
W = int(argv[3]) if len(argv) > 3 else 1400
H = int(argv[4]) if len(argv) > 4 else 1050

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
files = sorted(glob.glob(os.path.join(out_dir, "*.stl")))
def mat(name, rgb, rough, metal=0.0, coat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    for k in ("Coat Weight", "Clearcoat"):
        if k in b.inputs: b.inputs[k].default_value = coat; break
    return m
M_PRINT = mat("printed", (0.025, 0.027, 0.03), 0.5, 0.0, 0.35)
M_METAL = mat("metal", (0.75, 0.77, 0.8), 0.28, 1.0)
M_ACCENT = mat("accent", (0.9, 0.55, 0.08), 0.4, 0.0, 0.4)
objs = []
for f in files:
    before = set(bpy.data.objects)
    if hasattr(bpy.ops.wm, "stl_import"): bpy.ops.wm.stl_import(filepath=f)
    else: bpy.ops.import_mesh.stl(filepath=f)
    for o in set(bpy.data.objects) - before:
        o.scale = (0.001, 0.001, 0.001)
        n = os.path.basename(f).lower()
        o.data.materials.clear()
        o.data.materials.append(M_METAL if any(k in n for k in ("proxy", "motor", "servo", "mast", "shaft")) else (M_ACCENT if any(k in n for k in ("carriage", "accent")) else M_PRINT))
        for p in o.data.polygons: p.use_smooth = True
        objs.append(o)
if not objs: raise SystemExit("no STL files to render in " + out_dir)
bpy.context.view_layer.update()
lo = Vector((1e9,) * 3); hi = Vector((-1e9,) * 3)
for o in objs:
    for c in o.bound_box:
        w = o.matrix_world @ Vector(c)
        lo = Vector(min(a, b) for a, b in zip(lo, w)); hi = Vector(max(a, b) for a, b in zip(hi, w))
ctr = (lo + hi) / 2; size = (hi - lo).length
for o in objs: o.location.z -= lo.z; o.location.x -= ctr.x; o.location.y -= ctr.y
ctr = Vector((0, 0, (hi.z - lo.z) / 2)); sz = max(hi.x - lo.x, hi.y - lo.y, hi.z - lo.z)
# curved seamless backdrop that catches the shadow
bpy.ops.mesh.primitive_plane_add(size=sz * 14, location=(0, 0, -0.0005)); fl = bpy.context.object
fl.data.materials.append(mat("floor", (0.5, 0.49, 0.47), 0.9))
# lighting: big soft key from the front-left, fill, rim
def area(loc, k, size_, color=(1, 1, 1)):
    bpy.ops.object.light_add(type="AREA", location=loc); L = bpy.context.object
    d = (ctr - Vector(loc)).length
    L.data.energy = k * d * d; L.data.size = size_; L.data.color = color      # power grows with distance^2 so the exposure does not depend on the product's size
    L.rotation_euler = (ctr - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return L
area((sz * 1.6, -sz * 1.4, sz * 2.2), 26, sz * 2.0, (1, 0.96, 0.9))
area((-sz * 2.0, -sz * 0.6, sz * 0.9), 8, sz * 2.0, (0.9, 0.94, 1))
area((-sz * 0.5, sz * 2.0, sz * 1.6), 14, sz * 1.2, (1, 1, 1))
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes["Background"]; bg.inputs["Color"].default_value = (0.86, 0.85, 0.83, 1); bg.inputs["Strength"].default_value = 0.22
bpy.ops.object.camera_add(); cam = bpy.context.object; sc.camera = cam
cam.data.lens = 70
az, el, dist = math.radians(-38), math.radians(24), sz * 3.4
cam.location = ctr + Vector((dist * math.cos(el) * math.sin(az), -dist * math.cos(el) * math.cos(az), dist * math.sin(el)))
cam.rotation_euler = (ctr - cam.location).to_track_quat("-Z", "Y").to_euler()
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = samples; sc.cycles.use_denoising = False
sc.render.resolution_x, sc.render.resolution_y = W, H
sc.view_settings.view_transform = "Filmic" if "Filmic" in [v.identifier for v in sc.view_settings.bl_rna.properties["view_transform"].enum_items] else "Standard"
sc.render.image_settings.file_format = "PNG"; sc.render.filepath = png
bpy.ops.render.render(write_still=True)
print("RENDERED", png)
