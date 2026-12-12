"""Dynamics helpers on MuJoCo (free, runs on CPU): a product's dynamics.py builds an MJCF model and uses these to
test what static maths cannot: tipping under pushes, slipping, walking, motor torque and speed limits over time.
Each check prints a PASS or FAIL line with numbers, the same convention as physics.py."""
import numpy as np
import mujoco

def load(xml): 
    m = mujoco.MjModel.from_xml_string(xml); return m, mujoco.MjData(m)

def run(m, d, seconds, ctrl=None, every=None):
    """Step the model; ctrl(t, m, d) is called each step to set d.ctrl. Returns a list of [time, qpos copy] samples."""
    out, n = [], int(seconds / m.opt.timestep)
    for i in range(n):
        if ctrl: ctrl(d.time, m, d)
        mujoco.mj_step(m, d)
        if every and i % every == 0: out.append((d.time, d.qpos.copy()))
    return out

def tilt_deg(m, d, body):
    """Angle between the body's up axis and world up, in degrees."""
    R = d.xmat[mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_BODY, body)].reshape(3, 3)
    return float(np.degrees(np.arccos(np.clip(R[2, 2], -1, 1))))

def push_test(xml, body, newtons, seconds=1.5, settle=1.0, direction=(1, 0, 0)):
    """Settle on the floor, push the body's centre with a steady horizontal force for 0.2 s, watch the tilt.
    Returns (max tilt in degrees, final tilt in degrees). Final tilt well above zero means it fell over."""
    m, d = load(xml); run(m, d, settle)
    bid = mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_BODY, body)
    f = np.array(direction, float); f = f / np.linalg.norm(f) * newtons
    mx = 0.0
    for i in range(int(seconds / m.opt.timestep)):
        d.xfrc_applied[bid, :3] = f if d.time - settle < 0.2 else 0
        mujoco.mj_step(m, d); mx = max(mx, tilt_deg(m, d, body))
    return mx, tilt_deg(m, d, body)

def mass_kg(m): return float(m.body_mass.sum())
