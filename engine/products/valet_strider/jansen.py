"""Theo Jansen linkage (the 'holy numbers'), solved by circle intersection. Units: link-length units; SC converts to metres so one stride is 140 mm."""
import math
H = dict(a=38, b=41.5, c=39.3, d=40.1, e=55.8, f=39.4, g=36.7, h=65.7, i=49, j=50, k=61.9, l=7.8, m=15)
BR = (-1, 1, 1, -1, -1)
def circ(p0, r0, p1, r1, side):
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]; d = math.hypot(dx, dy)
    a = (r0 * r0 - r1 * r1 + d * d) / (2 * d); h2 = r0 * r0 - a * a
    if h2 < 0: return None
    h = math.sqrt(h2); pm = (p0[0] + a * dx / d, p0[1] + a * dy / d)
    return (pm[0] + side * h * (-dy) / d, pm[1] + side * h * dx / d)
def joints(th):
    A = (H["m"] * math.cos(th), H["m"] * math.sin(th)); B = (-H["a"], -H["l"])
    C = circ(A, H["j"], B, H["b"], BR[0]); D = circ(A, H["k"], B, H["c"], BR[1])
    E = circ(B, H["d"], C, H["e"], BR[2]); F = circ(E, H["f"], D, H["g"], BR[3]); G = circ(F, H["h"], D, H["i"], BR[4])
    return {"O": (0, 0), "A": A, "B": B, "C": C, "D": D, "E": E, "F": F, "G": G}
NP = 720
PATH = [joints(2 * math.pi * k / NP)["G"] for k in range(NP + 1)]
YMIN = min(p[1] for p in PATH)
STANCE = [p[1] < YMIN + 1.0 for p in PATH]
_sx = [p[0] for p, s in zip(PATH, STANCE) if s]
SC = 0.14 / (max(_sx) - min(_sx))            # metres per link unit: stride 140 mm
STANCE_FRAC = sum(STANCE[:NP]) / NP
LINKS = [("O", "A"), ("A", "C"), ("B", "C"), ("A", "D"), ("B", "D"), ("B", "E"), ("C", "E"), ("E", "F"), ("D", "F"), ("F", "G"), ("D", "G")]
def link_lengths_mm():
    J = joints(0.0); return [math.hypot(J[a][0] - J[b][0], J[a][1] - J[b][1]) * SC * 1000 for a, b in LINKS]
PERM = {"L": [3, 5, 0, 6, 2, 7, 1, 4], "R": [3, 0, 1, 4, 5, 6, 2, 7]}   # phase order chosen by random search: worst static margin 45.9 mm
