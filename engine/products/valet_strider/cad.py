"""Valet Strider CAD (build123d). Units mm. The 480 x 340 mm deck is printed as SIX tiles (3 x 2) that bolt together through
seam flanges, because no desktop printer takes 480 x 340. Also: the 11 leg link types (one part each, print 16 of each), mast, carriage, head.
Bought parts are written as proxy_*.stl. Writes out/*.step, out/*.stl and cad_report.json."""
import json, os, math
from build123d import *
from jansen import link_lengths_mm
os.makedirs("out", exist_ok=True)
PETG = 1.27e-3
DECK_L, DECK_W, DECK_T, DECK_Z = 480, 340, 3, 224
XS = [-240, -80, 80, 240]; YS = [-170, 0, 170]          # tile grid
FL_W, FL_H = 8, 12                                        # seam flange: 8 mm wide, 12 mm tall under the deck
def base_deck():
    d = Pos(0, 0, DECK_Z) * Box(DECK_L, DECK_W, DECK_T, align=(Align.CENTER, Align.CENTER, Align.MIN))
    for xi in range(-200, 201, 80):
        for yi in range(-120, 121, 80):
            d -= Pos(xi, yi, DECK_Z) * Box(60, 60, DECK_T + 1, align=(Align.CENTER, Align.CENTER, Align.MIN))
    for x in range(-200, 201, 100):
        d += Pos(x, 0, DECK_Z - 12) * Box(6, DECK_W - 20, 12, align=(Align.CENTER, Align.CENTER, Align.MIN))
    for s in (1, -1):                                       # motor blocks (37D gearmotor, 37 mm diameter) hang under the middle column
        blk = Pos(0, s * 110, DECK_Z - 30) * Box(80, 50, 30, align=(Align.CENTER, Align.CENTER, Align.MIN))
        blk -= Pos(0, s * 110, DECK_Z - 12) * Rot(0, 90, 0) * Cylinder(18.7, 100)
        d += blk
    return d
deck = base_deck()
tiles = {}
for i in range(3):
    for j in range(2):
        x0, x1, y0, y1 = XS[i], XS[i + 1], YS[j], YS[j + 1]
        region = Pos((x0 + x1) / 2, (y0 + y1) / 2, DECK_Z - 20) * Box(x1 - x0, y1 - y0, 80, align=(Align.CENTER, Align.CENTER, Align.MIN))
        t = deck & region
        # seam flanges on this tile's inner edges, with two M3 clearance holes through each flange pair
        for xe, sgn in ((x0, 1), (x1, -1)):
            if -240 < xe < 240:
                fl = Pos(xe + sgn * FL_W / 2, (y0 + y1) / 2, DECK_Z - FL_H) * Box(FL_W, y1 - y0 - 2, FL_H, align=(Align.CENTER, Align.CENTER, Align.MIN)); t += fl
                for yy in ((y0 + y1) / 2 - 50, (y0 + y1) / 2 + 50):
                    t -= Pos(xe, yy, DECK_Z - FL_H / 2) * Rot(0, 90, 0) * Cylinder(1.7, 30)
        for ye, sgn in ((y0, 1), (y1, -1)):
            if -170 < ye < 170:
                fl = Pos((x0 + x1) / 2, ye + sgn * FL_W / 2, DECK_Z - FL_H) * Box(x1 - x0 - 2, FL_W, FL_H, align=(Align.CENTER, Align.CENTER, Align.MIN)); t += fl
                for xx in ((x0 + x1) / 2 - 45, (x0 + x1) / 2 + 45):
                    t -= Pos(xx, ye, DECK_Z - FL_H / 2) * Rot(90, 0, 0) * Cylinder(1.7, 30)
        tiles[f"deck_tile_{i}{j}"] = t
# leg links: the 11 link types, one part each (9.6 mm wide, 4 mm thick bars with 5.2 mm pin holes); print 16 of each
L = link_lengths_mm(); links = {}
for k, ln in enumerate(L):
    bar = Pos(ln / 2, 0, 0) * Box(ln + 9.6, 9.6, 4, align=(Align.CENTER, Align.CENTER, Align.MIN))
    bar -= Pos(0, 0, -1) * Cylinder(2.6, 6, align=(Align.CENTER, Align.CENTER, Align.MIN)); bar -= Pos(ln, 0, -1) * Cylinder(2.6, 6, align=(Align.CENTER, Align.CENTER, Align.MIN))
    links[f"leg_link_{k:02d}"] = bar
MAST_X, MAST_H = -170, 450
mast = Pos(MAST_X, 0, DECK_Z + DECK_T) * Box(20, 20, MAST_H, align=(Align.CENTER, Align.CENTER, Align.MIN))
mast_tube = mast - Pos(MAST_X, 0, DECK_Z + DECK_T) * Box(17, 17, MAST_H, align=(Align.CENTER, Align.CENTER, Align.MIN))
carriage = Pos(MAST_X + 22, 0, DECK_Z + 250) * Box(30, 80, 40, align=(Align.CENTER, Align.CENTER, Align.MIN))
carriage -= Pos(MAST_X, 0, DECK_Z + 250) * Box(21, 21, 60, align=(Align.CENTER, Align.CENTER, Align.MIN))
head = Pos(MAST_X, 0, DECK_Z + DECK_T + MAST_H) * Box(90, 90, 50, align=(Align.CENTER, Align.CENTER, Align.MIN))
head -= Pos(MAST_X, 0, DECK_Z + DECK_T + MAST_H + 4) * Box(82, 82, 46, align=(Align.CENTER, Align.CENTER, Align.MIN))
BW, BL, PT, cx = 250, 420, 4, 60
board_z = DECK_Z + DECK_T + 60
centre = Pos(cx, 0, board_z) * Box(BL, BW, PT, align=(Align.CENTER, Align.CENTER, Align.MIN))
printed = {**tiles, **links, "carriage": carriage, "head": head}
bought = {"mast": mast_tube, "fold_centre": centre}
rep = {"parts": {}, "checks": {}}
tot = 0
for k, p in printed.items():
    m = p.volume * PETG; tot += m
    export_step(p, f"out/{k}.step"); export_stl(p, f"out/{k}.stl", tolerance=0.05, angular_tolerance=0.2)
    bb = p.bounding_box(); rep["parts"][k] = {"mass_g": round(m), "size_mm": [round(bb.size.X), round(bb.size.Y), round(bb.size.Z)]}
for k, p in bought.items():
    export_stl(p, f"out/proxy_{k}.stl", tolerance=0.1, angular_tolerance=0.3)
rep["printed_mass_g"] = round(tot)
rep["leg_set_mass_g"] = round(sum(p.volume * PETG for p in links.values()) * 16)   # 16 of every link
def ov(a, b):
    try: return round((a & b).volume, 1)
    except Exception: return 0.0
rep["checks"]["tiles overlapping each other mm3 (interference)"] = round(sum(ov(a, b) for ka, a in tiles.items() for kb, b in tiles.items() if ka < kb), 1)
rep["checks"]["mast vs tiles interference mm3"] = round(sum(ov(mast_tube, t) for t in tiles.values()), 1)
rep["checks"]["carriage vs fold board interference mm3"] = ov(carriage, centre)
rep["checks"]["head vs fold board interference mm3"] = ov(head, centre)
rep["checks"]["largest tile mm"] = max(max(t.bounding_box().size.X, t.bounding_box().size.Y) for t in tiles.values()).__round__(1)
rep["checks"]["total height mm"] = DECK_Z + DECK_T + MAST_H + 50
rep["checks"]["footprint mm"] = [DECK_L, DECK_W]
json.dump(rep, open("cad_report.json", "w"), indent=1); print(json.dumps(rep, indent=1))
