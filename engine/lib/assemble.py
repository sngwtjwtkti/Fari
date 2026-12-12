"""Assemble out/*.stl into one model.glb (Z-up, millimetres, under 3 MB) with a material colour per part, for the web viewer."""
import glob, os
import numpy as np, trimesh

MAX_BYTES = 3 * 1024 * 1024
BOUGHT = ("proxy", "motor", "servo", "mast", "shaft")
def colour(name):
    n = name.lower()
    if any(k in n for k in BOUGHT): return [190, 195, 202, 255]
    if any(k in n for k in ("carriage", "accent")): return [232, 140, 20, 255]
    return [36, 38, 42, 255]

def build(product_dir, ratio=1.0):
    sc = trimesh.Scene()
    for f in sorted(glob.glob(os.path.join(product_dir, "out", "*.stl"))):
        m = trimesh.load(f, force="mesh")
        if ratio < 1.0 and len(m.faces) > 2000: m = m.simplify_quadric_decimation(face_count=max(1000, int(len(m.faces) * ratio)))
        m.visual.face_colors = np.tile(colour(os.path.basename(f)), (len(m.faces), 1))
        sc.add_geometry(m, node_name=os.path.splitext(os.path.basename(f))[0])
    return sc

def write_glb(product_dir):
    path = os.path.join(product_dir, "model.glb")
    for ratio in (1.0, 0.5, 0.25):
        build(product_dir, ratio).export(path)
        if os.path.getsize(path) <= MAX_BYTES: return path, os.path.getsize(path)
    raise RuntimeError(f"model.glb is {os.path.getsize(path)} bytes even after simplifying; limit {MAX_BYTES}")
