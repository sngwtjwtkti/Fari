"""Sunseeker parametric CAD (build123d). Run: python cad.py
Outputs STEP + STL per printed part, proxy STLs for bought parts, cad_report.json."""
import json, math, os
from build123d import *

os.makedirs("out", exist_ok=True)
R = 90.0            # body radius
Z_FLOOR = 13.0      # floor underside height (1/2" Pololu caster height 0.53")
FLOOR_T = 3.0
Z_TOP = 64.0        # chassis top
WALL = 2.5
AXLE_Z = 30.0       # 60 mm wheel
WHEEL_X = 70.0
WELL_W = 11.0       # wheel 8 mm wide -> 1.5 mm clearance each side
CASTER_Y = 40.0
SENSOR_R = 82.0
SENSOR_ANGS = (25.0,)        # front and rear corner pairs at r = 82 mm
SIDE_SENSOR = (80.0, 18.0)   # side pairs just outboard of the wheels (x, y), verified in the twin
OUT_FILLET = 3.0             # outer bottom round; flat underside out to r = 87 so the sensor pockets stay in flat floor
TANK_H, TANK_IN_R, TW = 50.0, 63.0, 2.4

def at(x, y, z):
    return Location((x, y, z))

# ---------------- Chassis tub ----------------
outer = Pos(0, 0, Z_FLOOR) * Cylinder(R, Z_TOP - Z_FLOOR, align=(Align.CENTER, Align.CENTER, Align.MIN))
outer = fillet(outer.edges().group_by(Axis.Z)[0], radius=OUT_FILLET)  # rounded base
inner = Pos(0, 0, Z_FLOOR + FLOOR_T) * Cylinder(R - WALL, Z_TOP, align=(Align.CENTER, Align.CENTER, Align.MIN))
inner = fillet(inner.edges().group_by(Axis.Z)[0], radius=OUT_FILLET)   # matching inner round
chassis = outer - inner
for s in (1, -1):
    # wheel wells
    # (wheel 8 mm wide, 60 mm dia: at the floor it spans y +-26.5 -> well 11 x 58 mm = 1.5 mm in x, 2.5 mm in y)
    chassis -= Pos(s * WHEEL_X, 0, 0) * Box(WELL_W, 58, 2 * (Z_FLOOR + FLOOR_T + 1), align=(Align.CENTER, Align.CENTER, Align.CENTER))
    # motor clamp block with motor channel (10 x 12 mm gearmotor, shaft along x)
    blk = Pos(s * 47, 0, Z_FLOOR + FLOOR_T) * Box(22, 18, AXLE_Z + 8 - (Z_FLOOR + FLOOR_T), align=(Align.CENTER, Align.CENTER, Align.MIN))
    blk -= Pos(s * 47, 0, AXLE_Z) * Box(24, 10.3, 12.3)
    chassis += blk
    # caster screw holes (2 per caster, 0.75" spacing ASSUME per Pololu diagram)
    for dx in (-9.5, 9.5):
        chassis -= Pos(dx, s * CASTER_Y, Z_FLOOR) * Cylinder(1.1, 20)
# stiffening bulkheads (added after FEA: rim sagged 0.92 mm at 3x load)
inside = Pos(0, 0, Z_FLOOR) * Cylinder(R - WALL + 0.5, Z_TOP, align=(Align.CENTER, Align.CENTER, Align.MIN))
for s in (1, -1):
    rib = Pos(s * 45, 0, Z_FLOOR + FLOOR_T) * Box(3, 2 * R, 56 - (Z_FLOOR + FLOOR_T), align=(Align.CENTER, Align.CENTER, Align.MIN))
    rib -= Pos(s * 47, 0, AXLE_Z) * Box(24, 10.3, 12.3)          # keep the motor channel open
    chassis += rib & inside
# edge sensor pockets: Pololu QTRX-HD-01A, 5.1 x 20.0 mm board, sensor 11.65 mm from the pin end
# (8.35 mm from the M2-hole end), 2.0 mm tall sensor on one face, 1.1 mm parts on the other (Pololu drawing).
# Board sits sensor-down in a 2.1 mm deep pocket cut from the underside: board face flush with the underside,
# sensor face 2 mm below it = 11 mm above the desk (optimal 10 mm). Boards lie tangentially; the long (pin)
# end points away from the wheel well (70 deg sensors) or toward the centre line (25 deg sensors).
QB_W, QB_L, QB_S, POCKET_D = 5.1, 20.0, 11.65, 2.1
solid_floor = chassis                                   # for the break-out check below
sensor_pts, pockets = [], []
def add_pocket(x, y, ax, ay, sgn):
    """sensor at (x, y); board axis (ax, ay); pin end toward sgn*axis"""
    global chassis
    off = sgn * (QB_S - QB_L / 2)
    cx, cy = x + off * ax, y + off * ay
    rot = math.degrees(math.atan2(ay, ax))
    pk = Pos(cx, cy, Z_FLOOR) * Rot(0, 0, rot) * Box(QB_L + 0.4, QB_W + 0.4, POCKET_D, align=(Align.CENTER, Align.CENTER, Align.MIN))
    pin = (QB_L / 2 - 1.9) * sgn                       # 4 x 4 mm wire slot through the skin at the pin end
    slot = Pos(cx + pin * ax, cy + pin * ay, Z_FLOOR) * Rot(0, 0, rot) * Box(4, 4, 10, align=(Align.CENTER, Align.CENTER, Align.MIN))
    hole = -(QB_L / 2 - 2.5) * sgn                     # M2 pilot hole at the other end
    pilot = Pos(cx + hole * ax, cy + hole * ay, Z_FLOOR) * Cylinder(0.8, 8, align=(Align.CENTER, Align.CENTER, Align.MIN))
    pockets.append(pk)
    chassis = chassis - pk - slot - pilot
    sensor_pts.append((round(x, 1), round(y, 1)))
for fy in (1, -1):
    for fx in (-1, 1):
        a = math.atan2(fx * math.sin(math.radians(25)), fy * math.cos(math.radians(25)))
        x, y = SENSOR_R * math.sin(a), SENSOR_R * math.cos(a)
        tx, ty = math.cos(a), -math.sin(a)
        add_pocket(x, y, tx, ty, -1 if tx * x > 0 else 1)          # tangential, pin end toward the centre line
    for fx in (-1, 1):
        add_pocket(fx * SIDE_SENSOR[0], fy * SIDE_SENSOR[1], 0, 1, -fy)   # along y, pin end toward the axle
# charge port: Adafruit #4056 panel-mount USB-C socket (flange 28 x 8.5 mm, screws 20 mm apart, 13 mm body,
# 40.5 mm rigid overmold behind the flange). Flange horizontal at z = 54, inside the back wall on a flat boss;
# the overmold runs inward above the pump (pump top z = 45, overmold bottom z = 47.5).
PORT_Z = 54.0
boss = Pos(0, -(R - WALL - 2.0), PORT_Z) * Box(32, 4.0, 12)
boss &= Pos(0, 0, 0) * Cylinder(R - 0.5, 200)
boss -= Pos(0, -(R - WALL - 4.0) + 2.0, PORT_Z) * Box(40, 4.0, 20, align=(Align.CENTER, Align.MAX, Align.CENTER))  # flat seat face
chassis += boss
chassis -= Pos(0, -R, PORT_Z) * Box(12.0, 20, 6.0)      # plug opening (USB-C plug shell 8.3 x 2.5; overmolds up to 12 x 6)
for dx in (-10, 10):
    chassis -= Pos(dx, -R, PORT_Z) * Rot(90, 0, 0) * Cylinder(1.7, 20)   # M3 clearance
# tube pass-through holes in roof area handled by tank part

# ---------------- Water tank ring with centre saucer ----------------
z0 = Z_TOP
tank = Pos(0, 0, z0) * Cylinder(R, TANK_H, align=(Align.CENTER, Align.CENTER, Align.MIN))
tank -= Pos(0, 0, z0 + TW) * Cylinder(TANK_IN_R, TANK_H, align=(Align.CENTER, Align.CENTER, Align.MIN))  # pot bore
cavity = Pos(0, 0, z0 + TW) * Cylinder(R - TW, TANK_H - 2 * TW, align=(Align.CENTER, Align.CENTER, Align.MIN))
cavity -= Pos(0, 0, z0) * Cylinder(TANK_IN_R + TW, TANK_H + 5, align=(Align.CENTER, Align.CENTER, Align.MIN))
tank -= cavity
# fill hole at the back, pump intake + outlet tube holes (5 mm OD tube SRC)
tank -= Pos(0, -(R + TANK_IN_R) / 2, z0 + TANK_H - 5) * Cylinder(10, 12)
tank -= Pos(-12, -(TANK_IN_R + 8), z0) * Cylinder(2.6, 8)
tank -= Pos(12, -(TANK_IN_R - 6), z0) * Cylinder(2.6, 8)
# three pot-support ribs in the saucer
for k in range(3):
    a = math.radians(90 + k * 120)
    tank += Pos(40 * math.cos(a), 40 * math.sin(a), z0 + TW) * Rot(0, 0, math.degrees(a)) * Box(30, 4, 4, align=(Align.CENTER, Align.CENTER, Align.MIN))

# ---------------- Top bezel with 4 light-sensor domes ----------------
zb = z0 + TANK_H
bezel = Pos(0, 0, zb) * Cylinder(R, 4, align=(Align.CENTER, Align.CENTER, Align.MIN))
bezel = fillet(bezel.edges().group_by(Axis.Z)[-1].sort_by(SortBy.RADIUS)[-1:], radius=3)
bezel -= Pos(0, 0, zb - 1) * Cylinder(TANK_IN_R, 10, align=(Align.CENTER, Align.CENTER, Align.MIN))
bezel -= Pos(0, -(R + TANK_IN_R) / 2, zb) * Cylinder(10.5, 20)          # fill opening
ldr_pts = []
for ang in (0, 90, 180, 270):
    a = math.radians(ang)
    x, y = 80 * math.sin(a), 80 * math.cos(a)
    if ang == 180:
        x, y = 80 * math.sin(math.radians(200)), 80 * math.cos(math.radians(200))  # clear the fill hole
    ldr_pts.append((round(x, 1), round(y, 1)))
    bezel += Pos(x, y, zb + 4) * Sphere(6)
    bezel -= Pos(x, y, zb + 4) * Cylinder(2.6, 20)
bezel -= Pos(0, 0, zb - 20) * Cylinder(R + 5, 20, align=(Align.CENTER, Align.CENTER, Align.MIN))  # trim dome undersides
# drip nozzle clip on the inner edge
bezel += Pos(12, -(TANK_IN_R + 3), zb + 4) * Box(8, 8, 6, align=(Align.CENTER, Align.CENTER, Align.MIN))
bezel -= Pos(12, -(TANK_IN_R + 3), zb + 7) * Rot(90, 0, 0) * Cylinder(2.6, 12)

printed = {"chassis": chassis, "tank": tank, "bezel": bezel}
report = {"parts": {}}
PETG = 1.27e-3  # g/mm3
total = 0
for name, p in printed.items():
    vol = p.volume
    bb = p.bounding_box()
    export_step(p, f"out/{name}.step")
    export_stl(p, f"out/{name}.stl", tolerance=0.02, angular_tolerance=0.08)
    report["parts"][name] = {"volume_cm3": round(vol / 1000, 1), "mass_g": round(vol * PETG, 0),
                             "size_mm": [round(bb.size.X, 1), round(bb.size.Y, 1), round(bb.size.Z, 1)]}
    total += vol * PETG

# ---------------- Bought-part proxies (for render + fit check) ----------------
prox = {}
for s in (1, -1):
    prox[f"wheel{s}"] = Pos(s * WHEEL_X, 0, AXLE_Z) * Rot(0, 90, 0) * Cylinder(30, 8)
    prox[f"motor{s}"] = Pos(s * 47, 0, AXLE_Z) * Box(24, 10, 12)
    prox[f"caster{s}"] = Pos(0, s * CASTER_Y, Z_FLOOR / 2) * Sphere(6.35) + Pos(0, s * CASTER_Y, Z_FLOOR - 3) * Cylinder(9, 6)
prox["battery"] = Pos(0, 33, Z_FLOOR + FLOOR_T) * Box(60, 50, 7.3, align=(Align.CENTER, Align.CENTER, Align.MIN))   # Adafruit #328: 60 x 50 x 7.3 mm
prox["pump"] = Pos(0, -55, Z_FLOOR + FLOOR_T + 15) * Rot(0, 90, 0) * Cylinder(13.9, 66.8)   # Adafruit #3910: 27.8 mm dia, 66.8 mm long
# deck A (floor, between battery and pump): PowerBoost 1000C 36.2 x 22.9, 2x DRV8833 carrier 20.3 x 12.7,
# 2x IRLB8721 TO-220 lying flat (10.4 x 29 incl. legs); parts up to 11 mm tall
#   A1 behind the motor clamps (y -40..-10.5): PowerBoost + both MOSFETs; A2 between the clamps (|x| < 35): 2 DRV8833
prox["electronics"] = (Pos(0, -25.25, Z_FLOOR + FLOOR_T) * Box(86, 29.5, 11, align=(Align.CENTER, Align.CENTER, Align.MIN))
                       + Pos(0, -1.5, Z_FLOOR + FLOOR_T) * Box(70, 16, 11, align=(Align.CENTER, Align.CENTER, Align.MIN)))
# deck B (printed tray over the battery): 3x ADS1115 28 x 17.8, XIAO 21 x 17.8, MAX17048 25.7 x 20.3; tray 2 mm + 10 mm parts
prox["deckB"] = Pos(0, 33, Z_FLOOR + FLOOR_T + 9) * Box(86, 40, 12, align=(Align.CENTER, Align.CENTER, Align.MIN))
prox["usb_overmold"] = Pos(0, -(R - WALL - 4.0) + 40.5 / 2, PORT_Z) * Rot(90, 0, 0) * Cylinder(6.5, 40.5)
for i, pk in enumerate(pockets):
    prox[f"cliff{i}"] = pk
pot = Pos(0, 0, z0 + TW + 4) * Cone(52, 60, 100, align=(Align.CENTER, Align.CENTER, Align.MIN))
prox["pot"] = pot
prox["soil"] = Pos(0, 0, z0 + TW + 4 + 92) * Cylinder(57, 3, align=(Align.CENTER, Align.CENTER, Align.MIN))
leaves = None
for k in range(7):
    a = math.radians(k * 360 / 7)
    lf = Pos(28 * math.cos(a), 28 * math.sin(a), z0 + 150 + (k % 3) * 18) * Rot(0, 0, k * 51) * Box(70, 26, 4)
    leaves = lf if leaves is None else leaves + lf
prox["leaves"] = leaves
prox["stem"] = Pos(0, 0, z0 + 100) * Cylinder(4, 70, align=(Align.CENTER, Align.CENTER, Align.MIN))
for name, p in prox.items():
    export_stl(p, f"out/proxy_{name}.stl", tolerance=0.2, angular_tolerance=0.4)

# ---------------- Fit checks ----------------
checks = {}
def overlap(a, b):
    try:
        return (a & b).volume
    except Exception:
        return 0.0
checks["wheel vs chassis interference mm3"] = round(overlap(prox["wheel1"], chassis) + overlap(prox["wheel-1"], chassis), 2)
checks["battery vs chassis interference mm3"] = round(overlap(prox["battery"], chassis), 2)
checks["pump vs chassis interference mm3"] = round(overlap(prox["pump"], chassis), 2)
checks["pot vs tank interference mm3"] = round(overlap(prox["pot"], tank), 2)
names=["battery","pump","electronics","deckB","usb_overmold","motor1","motor-1"]
for n in names:
    checks[f"{n} vs chassis+ribs interference mm3"]=round(overlap(prox[n],chassis),2)
for i,a in enumerate(names):
    for b in names[i+1:]:
        checks[f"{a} vs {b} interference mm3"]=round(overlap(prox[a],prox[b]),2)
checks["wheel ground contact z mm"] = round(prox["wheel1"].bounding_box().min.Z, 2)
checks["caster ground contact z mm"] = round(prox["caster1"].bounding_box().min.Z, 2)
water_ml = (math.pi * ((R - TW) ** 2 - (TANK_IN_R + TW) ** 2) * (TANK_H - 2 * TW)) / 1000
checks["tank capacity ml"] = round(water_ml, 0)
checks["cliff sensor lead ahead of caster mm"] = round(SENSOR_R * math.cos(math.radians(SENSOR_ANGS[0])) - CASTER_Y, 1)
checks["side sensor pocket to wheel well wall mm"] = round((SIDE_SENSOR[0] - (QB_W + 0.4) / 2) - (WHEEL_X + WELL_W / 2), 2)
wells = None
for s_ in (1, -1):
    w = Pos(s_ * WHEEL_X, 0, 0) * Box(WELL_W, 58, 2 * (Z_FLOOR + FLOOR_T + 1), align=(Align.CENTER, Align.CENTER, Align.CENTER))
    wells = w if wells is None else wells + w
checks["sensor pockets overlapping wheel wells mm3"] = round(sum(overlap(p, wells) for p in pockets), 2)
checks["sensor pockets breaking out of the floor mm3"] = round(sum(p.volume - overlap(p, solid_floor) for p in pockets), 2)
checks["wheel vs well clearance mm (x, y)"] = [round((WELL_W - 8) / 2, 1), round(58 / 2 - math.sqrt(30**2 - (AXLE_Z - Z_FLOOR - FLOOR_T)**2), 1)]
checks["usb overmold vs pump clearance mm"] = round((PORT_Z - 6.5) - (Z_FLOOR + FLOOR_T + 15 + 14), 1)
checks["edge sensor height above desk mm"] = round(Z_FLOOR - 2.0, 1)
report["checks"] = checks
report["printed_mass_g"] = round(total, 0)
report["sensor_positions_mm"] = sensor_pts
report["ldr_positions_mm"] = ldr_pts
json.dump(report, open("cad_report.json", "w"), indent=2)
print(json.dumps(report, indent=2))
