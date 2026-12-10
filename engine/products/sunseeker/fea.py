"""Static stress check of the printed chassis (gmsh + CalculiX). Run: python fea.py
Load case: everything above the chassis (tank, 480 ml water, pot + plant, bezel) presses on the
top rim; electronics sit on the floor; the chassis is held by the two motor clamps (wheels).
A 3x dynamic factor covers a hard set-down on the desk or a bump."""
import gmsh, numpy as np, subprocess, json, os, re

os.makedirs("fea", exist_ok=True)
G = 9.81
DYN = 3.0
top_load_N = (0.480 + 0.600 + 0.250 + 0.064) * G * DYN     # water, pot+plant, tank, bezel
floor_load_N = 0.330 * G * DYN                              # battery, pump, boards, sensors
E, NU = 2100.0, 0.38          # PETG, MPa (typical datasheet values)
ALLOW = 25.0                  # MPa: printed PETG across layers is about half its 50 MPa bulk strength

gmsh.initialize(); gmsh.option.setNumber("General.Terminal", 0)
gmsh.model.occ.importShapes("out/chassis.step"); gmsh.model.occ.synchronize()
vols = gmsh.model.getEntities(3)
gmsh.model.addPhysicalGroup(3, [v[1] for v in vols], 1)
gmsh.option.setNumber("Mesh.MeshSizeMax", 2.5)
gmsh.option.setNumber("Mesh.MeshSizeMin", 0.8)
gmsh.option.setNumber("Mesh.ElementOrder", 2)
gmsh.option.setNumber("Mesh.SecondOrderLinear", 1)   # straight-sided tet10: no inverted elements on the thin pocket skins
gmsh.option.setNumber("Mesh.SaveAll", 0)
gmsh.model.mesh.generate(3)
gmsh.write("fea/chassis_mesh.inp"); gmsh.finalize()

# read nodes / elements back from the gmsh inp
txt = open("fea/chassis_mesh.inp").read()
nodes = {}
for line in re.search(r"\*NODE\n(.*?)\n\*", txt, re.S).group(1).splitlines():
    p = line.split(",")
    nodes[int(p[0])] = np.array([float(p[1]), float(p[2]), float(p[3])])
ids = np.array(list(nodes)); xyz = np.array([nodes[i] for i in ids])
n_el = len(re.findall(r"^\d+,", txt.split("*ELEMENT")[1], re.M))

ax, ay, az = np.abs(xyz[:, 0]), np.abs(xyz[:, 1]), xyz[:, 2]
fixed = ids[(ax > 34) & (ax < 60) & (ay <= 5.4) & (np.abs(az - 30) <= 6.4)]      # motor channel faces
r = np.hypot(xyz[:, 0], xyz[:, 1])
top = ids[az >= 63.95]
floor = ids[(np.abs(az - 16.0) < 0.05) & (r < 70) & ~((ax > 35) & (ax < 59) & (ay < 10))]

with open("fea/run.inp", "w") as f:
    f.write("*INCLUDE, INPUT=chassis_mesh.inp\n")
    for name, s in (("NFIX", fixed), ("NTOP", top), ("NFLOOR", floor)):
        f.write(f"*NSET, NSET={name}\n")
        for i in range(0, len(s), 12):
            f.write(", ".join(map(str, s[i:i + 12])) + "\n")
    f.write(f"*NSET, NSET=NEVERY, GENERATE\n1, {int(ids.max())}, 1\n")
    f.write(f"*MATERIAL, NAME=PETG\n*ELASTIC\n{E}, {NU}\n*SOLID SECTION, ELSET=Volume1, MATERIAL=PETG\n")
    f.write("*STEP\n*STATIC\n*BOUNDARY\nNFIX, 1, 3, 0.\n*CLOAD\n")
    f.write(f"NTOP, 3, {-top_load_N / len(top):.6f}\nNFLOOR, 3, {-floor_load_N / len(floor):.6f}\n")
    f.write("*NODE PRINT, NSET=NEVERY\nU\n*EL PRINT, ELSET=Volume1\nS\n*END STEP\n")
subprocess.run(["ccx", "-i", "run"], cwd="fea", check=True, capture_output=True)

dat = open("fea/run.dat").read()
disp = dat.split("displacements")[1].split("stresses")[0] if dat.index("displacements") < dat.index("stresses") else dat.split("displacements")[1]
U = np.array([[float(v) for v in l.split()[1:4]] for l in disp.splitlines() if re.match(r"\s*\d+\s+-?\d", l)])
st = dat.split("stresses")[1].split("displacements")[0]
S = np.array([[float(v) for v in l.split()[2:8]] for l in st.splitlines() if re.match(r"\s*\d+\s+\d+\s+-?\d", l)])
sxx, syy, szz, sxy, sxz, syz = S.T
vm = np.sqrt(0.5 * ((sxx - syy) ** 2 + (syy - szz) ** 2 + (szz - sxx) ** 2) + 3 * (sxy ** 2 + sxz ** 2 + syz ** 2))
res = {
    "elements": n_el, "nodes": len(ids), "fixed_nodes": int(len(fixed)), "top_nodes": int(len(top)),
    "load_top_N": round(top_load_N, 1), "load_floor_N": round(floor_load_N, 1), "dynamic_factor": DYN,
    "max_von_mises_MPa": round(float(vm.max()), 2),
    "p99_von_mises_MPa": round(float(np.percentile(vm, 99)), 2),
    "max_displacement_mm": round(float(np.linalg.norm(U, axis=1).max()), 3),
    "allowable_MPa": ALLOW,
    "safety_factor": round(ALLOW / float(vm.max()), 1),
}
res["result"] = "PASS" if res["safety_factor"] >= 2 and res["max_displacement_mm"] < 0.5 else "FAIL"
json.dump(res, open("fea/fea_report.json", "w"), indent=2)
print(json.dumps(res, indent=2))
