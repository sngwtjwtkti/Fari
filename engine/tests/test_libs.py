"""Tests for the engine libraries: each check must pass a good part AND fail a bad one (a check that cannot fail proves nothing)."""
import os, sys, tempfile, json
import numpy as np, trimesh
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from lib import printcheck, dyn, assemble, parts

def _stl(box_mm, name="p.stl", rot=None):
    d = tempfile.mkdtemp(); os.makedirs(d + "/out")
    m = trimesh.creation.box(extents=box_mm)
    m.apply_translation([0, 0, box_mm[2] / 2])
    m.export(os.path.join(d, "out", name)); return d

def test_printable_good_part():
    r = printcheck.check_part(os.path.join(_stl((40, 40, 20)), "out", "p.stl"))
    assert r["problems"] == [], r

def test_printable_too_big():
    r = printcheck.check_part(os.path.join(_stl((480, 340, 20)), "out", "p.stl"))
    assert any("too big" in p for p in r["problems"]), r

def test_printable_thin_wall():
    r = printcheck.check_part(os.path.join(_stl((60, 60, 0.6)), "out", "p.stl"))
    assert any("wall" in p for p in r["problems"]), r

def test_printable_hole_in_surface():
    d = tempfile.mkdtemp(); os.makedirs(d + "/out")
    m = trimesh.creation.icosphere(subdivisions=3, radius=20); m.apply_translation([0, 0, 20])
    keep = np.ones(len(m.faces), bool); keep[:30] = False     # cut a real hole
    trimesh.Trimesh(m.vertices, m.faces[keep]).export(os.path.join(d, "out", "p.stl"))
    r = printcheck.check_part(os.path.join(d, "out", "p.stl"))
    assert any("holes" in p for p in r["problems"]), r

def test_printable_overhang():
    # a flat-topped part exported upside down has its whole big face looking down only if it is not on the bed; a wedge overhangs
    m = trimesh.creation.box(extents=(40, 40, 5)); m.apply_translation([0, 0, 30])        # a plate floating 25 mm above the bed
    d = tempfile.mkdtemp(); os.makedirs(d + "/out"); m.export(os.path.join(d, "out", "p.stl"))
    m2 = trimesh.creation.box(extents=(4, 4, 4)); m2.apply_translation([0, 0, 2]); 
    both = trimesh.util.concatenate([m, m2]); both.export(os.path.join(d, "out", "q.stl"))
    r = printcheck.check_part(os.path.join(d, "out", "q.stl"))
    assert r["overhang_share"] > 0.1, r

BODY = """<mujoco><option timestep="0.002"/><worldbody><geom type="plane" size="2 2 .1"/><body name="b" pos="0 0 .5"><freejoint/>
<geom type="box" size=".2 .15 .05" mass="3"/>
<geom type="capsule" fromto=".15 .1 0 .15 .1 -.45" size=".01"/><geom type="capsule" fromto="-.15 .1 0 -.15 .1 -.45" size=".01"/>
<geom type="capsule" fromto=".15 -.1 0 .15 -.1 -.45" size=".01"/><geom type="capsule" fromto="-.15 -.1 0 -.15 -.1 -.45" size=".01"/>
</body></worldbody></mujoco>"""

def test_dynamics_gentle_push_stays_up_hard_push_tips():
    mx, end = dyn.push_test(BODY, "b", 2)
    assert mx < 5 and end < 5, (mx, end)
    mx, end = dyn.push_test(BODY, "b", 80)
    assert mx > 30, (mx, end)

def test_glb_is_small_and_loads():
    d = _stl((40, 40, 20)); path, size = assemble.write_glb(d)
    assert size < assemble.MAX_BYTES
    assert len(trimesh.load(path).geometry) == 1

def test_parts_real_fasteners_and_missing_card():
    s = parts.screw("M3-0.5", 12)
    assert abs(s.bounding_box().size.Z - 15) < 0.5       # 12 mm shank + 3 mm head
    try: parts.card("no-such-part"); assert False
    except KeyError: pass

def test_feasibility_gate_passes_good_and_fails_bad():
    from lib import feasibility
    d = tempfile.mkdtemp()
    ok, why = feasibility.check(d); assert not ok and "missing" in why[0]
    good = {"verdict": "buildable", "asked": "a", "building": "a", "riskiest_unknown": "x", "how_we_test_it": "y",
            "claims": [{"claim": "c1", "value": 1, "kind": "sourced", "source": "https://example.com"}, {"claim": "c2", "value": 2, "kind": "simulated", "source": "simulation: x"}, {"claim": "c3", "value": 3, "kind": "assumption", "source": "assumption"}]}
    json.dump(good, open(os.path.join(d, "feasibility.json"), "w")); ok, why = feasibility.check(d); assert ok, why
    bad = dict(good); bad["claims"] = [dict(good["claims"][0], source="no url")] + good["claims"][1:]
    json.dump(bad, open(os.path.join(d, "feasibility.json"), "w")); ok, why = feasibility.check(d); assert not ok
    imp = dict(good, verdict="impossible"); json.dump(imp, open(os.path.join(d, "feasibility.json"), "w")); ok, why = feasibility.check(d); assert not ok

def test_valet_dynamics_negative_control_falls():
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "products", "valet_strider"))
    import dynamics
    good = dynamics.walk(6.0); assert good["stable"] and good["tilt_max"] < 15 and good["speed_cm_s"] > 5, good
    bad = dynamics.walk(6.0, keep=(0, 1, 2)); assert (not bad["stable"]) or bad["tilt_max"] > 25, bad
