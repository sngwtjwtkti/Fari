"""Printability gate: can the printed parts in out/*.stl actually be made on a desktop FDM printer?
Checks per part (proxy_*.stl files are bought parts and are skipped):
  - a closed solid with positive volume (a few tessellation-seam edges are tolerated, real holes are not)
  - fits the build volume (default 220 x 220 x 250 mm, override with graph.json "build_volume_mm")
  - thinnest wall (ray cast inward from sampled surface points) is at least MIN_WALL_MM
  - share of surface overhanging more than 50 degrees in the exported orientation is reported, and above 35% fails
    (the part must be exported in the orientation it will be printed in)."""
import glob, json, os
import numpy as np, trimesh

MIN_WALL_MM = 1.2
MAX_OVERHANG_SHARE = 0.35
DEFAULT_VOLUME = (220.0, 220.0, 250.0)

def thin_wall_mm(mesh, n=600, seed=0):
    """Smallest wall thickness seen from n random surface points: shoot a ray into the material, find where it leaves."""
    rng = np.random.default_rng(seed)
    pts, fidx = trimesh.sample.sample_surface(mesh, n, seed=seed)
    nrm = mesh.face_normals[fidx]
    org = pts - nrm * 1e-3
    hits, ray, _ = mesh.ray.intersects_location(org, -nrm, multiple_hits=False)
    if len(hits) == 0: return float("inf")
    d = np.linalg.norm(hits - org[ray], axis=1)
    return float(np.percentile(d, 2))          # 2nd percentile: one stray ray should not decide, a real thin wall shows up in many

def overhang_share(mesh, angle_deg=50.0):
    n = mesh.face_normals; a = mesh.area_faces
    down = n[:, 2] < -np.cos(np.radians(angle_deg))
    # the faces lying on the bed (z at the minimum) are not overhangs, they are the first layer
    zmin = mesh.bounds[0][2]
    on_bed = np.isclose(mesh.triangles_center[:, 2], zmin, atol=0.2)
    return float(a[down & ~on_bed].sum() / a.sum())

def check_part(path, volume=DEFAULT_VOLUME):
    m = trimesh.load(path, force="mesh")
    row = {"part": os.path.basename(path), "problems": []}
    open_edges = len(trimesh.grouping.group_rows(m.edges_sorted, require_count=1))
    row["open_edges"] = open_edges
    # A handful of open edges in a mesh of tens of thousands of faces is a tessellation seam from the STL export (slicers close it);
    # a real hole in the surface opens many more edges.
    if open_edges > max(12, int(0.0005 * len(m.faces))): row["problems"].append(f"holes in the surface ({open_edges} open edges)")
    if m.volume <= 0: row["problems"].append("inside-out or zero volume")
    parts = m.split(only_watertight=False)
    if len(parts) > 1: row["problems"].append(f"{len(parts)} separate bodies in one file (print them as separate parts)")
    ext = sorted(m.extents.tolist(), reverse=True)
    lim = sorted(volume, reverse=True)
    if any(e > l + 1e-6 for e, l in zip(ext, lim)):
        row["problems"].append(f"too big for the printer: {ext[0]:.0f} x {ext[1]:.0f} x {ext[2]:.0f} mm vs {volume[0]:.0f} x {volume[1]:.0f} x {volume[2]:.0f}")
    tw = thin_wall_mm(m)
    row["thin_wall_mm"] = round(tw, 2)
    if tw < MIN_WALL_MM: row["problems"].append(f"thinnest wall {tw:.2f} mm, needs at least {MIN_WALL_MM} mm")
    oh = overhang_share(m)
    row["overhang_share"] = round(oh, 3)
    if oh > MAX_OVERHANG_SHARE: row["problems"].append(f"{oh*100:.0f}% of the surface overhangs past 50 degrees; re-orient or add support-free chamfers")
    row["mass_g_pla_petg"] = round(abs(float(m.volume)) / 1000 * 1.27, 1)
    return row

def run(product_dir):
    g = os.path.join(product_dir, "graph.json")
    vol = tuple(json.load(open(g)).get("build_volume_mm", DEFAULT_VOLUME)) if os.path.exists(g) else DEFAULT_VOLUME
    files = [f for f in sorted(glob.glob(os.path.join(product_dir, "out", "*.stl"))) if not os.path.basename(f).startswith("proxy_")]
    rows = [check_part(f, vol) for f in files]
    rep = {"build_volume_mm": list(vol), "parts": rows}
    json.dump(rep, open(os.path.join(product_dir, "print_report.json"), "w"), indent=2)
    return rows
