"""Valet Strider dynamics (MuJoCo). Run: python dynamics.py. Prints PASS or FAIL lines.
Model: the 3.1 kg body on 16 feet. Each foot follows the real Jansen foot path (the solved linkage, phase order from the stability search)
through a stiff position servo, and touches a floor with friction. Joint friction, backlash and the link masses are NOT modelled:
the legs are ideal, so this tests balance, traction and the power the motors must deliver, not the linkage's wear.
Assumptions marked ASSUME: motor continuous torque = one third of stall (stall 21 kg.cm from the Pololu listing)."""
import os, sys, math, numpy as np, mujoco
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
from jansen import joints, NP, PATH, SC, STANCE, STANCE_FRAC, PERM
from lib import dyn

DECK_Z = 0.224; SP = 0.06; MASS = 3.33; RPM = 30.0   # 3.113 kg estimate + 0.217 kg: the CAD says the 16 leg sets weigh 987 g, not the 770 g first assumed
COG = (-0.0312, 0.0134, 0.3034 - DECK_Z)          # from the CAD report, relative to the deck level
FOOT_R = 0.008; KP = 4000.0; KV = 60.0
MOTOR_STALL_NM = 21 * 0.0980665; MOTOR_CONT_NM = MOTOR_STALL_NM / 3      # ASSUME one third of stall as continuous

def foot_xy(frac):                                     # foot position relative to the hip, metres (x forward, z up)
    k = (frac % 1.0) * NP; i = int(k) % NP; f = k - int(k)
    a, b = PATH[i], PATH[i + 1]; return ((a[0] + f * (b[0] - a[0])) * SC, (a[1] + f * (b[1] - a[1])) * SC)

def build(load_kg=0.0, keep=range(8)):
    feet = []; bodies = ""; acts = ""
    for side, perm in ((1, PERM["L"]), (-1, PERM["R"])):
        for i in keep:
            n = f"f{'L' if side > 0 else 'R'}{i}"; y = side * (0.11 + (i - 3.5) * 0.0125); x = (i - 3.5) * SP
            x0, z0 = foot_xy(perm[i] / 8.0)
            bodies += f'<body name="{n}" pos="{x + x0:.5f} {y:.5f} {-(0.0) + z0:.5f}"><joint name="{n}x" type="slide" axis="1 0 0" damping="{KV}"/><joint name="{n}z" type="slide" axis="0 0 1" damping="{KV}"/>' \
                      f'<geom type="sphere" size="{FOOT_R}" mass="0.1" friction="1.2 0.02 0.001" condim="3"/></body>'
            acts += f'<position name="{n}xa" joint="{n}x" kp="{KP}" kv="{KV}" ctrlrange="-0.5 0.5"/><position name="{n}za" joint="{n}z" kp="{KP}" kv="{KV}" ctrlrange="-0.5 0.5"/>'
            feet.append((n, x, perm[i] / 8.0, side))
    xml = f"""<mujoco><option timestep="0.001" gravity="0 0 -9.81" integrator="implicitfast"/>
<default><geom solref="0.004 1" solimp="0.95 0.99 0.001"/></default>
<worldbody><geom name="floor" type="plane" size="5 5 .1" friction="1.2 0.02 0.001"/>
<body name="robot" pos="0 0 {DECK_Z + 0.003}"><freejoint/>
<geom type="box" size="0.24 0.17 0.0015" mass="0.001" contype="0" conaffinity="0"/>
<geom name="mass" type="sphere" size="0.02" pos="{COG[0]} {COG[1]} {COG[2]}" mass="{MASS + load_kg}" contype="0" conaffinity="0"/>
{bodies}</body></worldbody><actuator>{acts}</actuator></mujoco>"""
    return xml, feet

def walk(seconds=12.0, load_kg=0.0, push_n=0.0, rpm=RPM, push_t=6.0, keep=range(8)):
    xml, feet = build(load_kg, keep); m, d = dyn.load(xml)
    # The feet are children of the robot body, so the servo targets are relative to the body (the hip), in metres.
    ctrl_idx = {}
    for n, x, ph, side in feet:
        ctrl_idx[n] = (mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_ACTUATOR, n + "xa"), mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_ACTUATOR, n + "za"),
                       mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_JOINT, n + "x"), mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_JOINT, n + "z"))
    # slide joints are relative to the body frame at the initial pose: displacement = target - initial position
    init = {}
    for n, x, ph, side in feet:
        x0, z0 = foot_xy(ph); init[n] = (x0, z0)
    robot = mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_BODY, "robot")
    freq = -rpm / 60.0;   # the crank turns this way for the body to go forward (a motor wiring direction)
    seconds_ = seconds; steps = int(seconds / m.opt.timestep); tilt_max = 0.0; power = 0.0; pn = 0
    x_start = None; stance_counts = []; Lpow = Rpow = 0.0; win = []
    prev_q = {n: (0.0, 0.0) for n in ctrl_idx}
    ramp = 1.5
    for s in range(steps):
        t = d.time; th = min(1.0, t / ramp) * 0 + 0.0
        # phase advances only after settle so the robot first stands on its feet
        tw = max(0.0, t - 1.0)
        for n, x, ph, side in feet:
            ax, az, jx, jz = ctrl_idx[n]
            fx, fz = foot_xy(ph + freq * tw)
            d.ctrl[ax] = fx - init[n][0]; d.ctrl[az] = fz - init[n][1]
        d.xfrc_applied[robot, :] = 0
        if push_n and push_t <= t < push_t + 0.3: d.xfrc_applied[robot, 1] = push_n
        mujoco.mj_step(m, d)
        if s == int(1.0 / m.opt.timestep): x_start = d.qpos[0]
        if t > 1.0:
            tilt_max = max(tilt_max, dyn.tilt_deg(m, d, "robot"))
            # power the legs must supply in an ideal (frictionless-joint) linkage = work lost sliding on the floor + change of body energy.
            # Slip: for every contact, tangential force x sliding speed. (Servo force x velocity is NOT used: the position-driven feet fight
            # each other through the floor, which inflates it by orders of magnitude.)
            f6 = np.zeros(6)
            for ci in range(d.ncon):
                c = d.contact[ci]
                mujoco.mj_contactForce(m, d, ci, f6)
                g = c.geom[1] if c.geom[0] == 0 else c.geom[0]
                bid = m.geom_bodyid[g]
                v = np.zeros(6); mujoco.mj_objectVelocity(m, d, mujoco.mjtObj.mjOBJ_BODY, bid, v, 0)      # world-frame linear velocity in v[3:]
                fr = c.frame.reshape(3, 3)
                ft = fr[1] * f6[1] + fr[2] * f6[2]; slip = abs(float(np.dot(ft, v[3:])))
                side = 1 if d.xpos[bid][1] > d.qpos[1] else -1
                if side > 0: Lpow += slip
                else: Rpow += slip
            pn += 1
            if pn % 200 == 0: win.append((Lpow, Rpow)); Lpow = Rpow = 0.0
    ok = bool(np.all(np.isfinite(d.qpos)) and np.all(np.isfinite(d.qvel)))
    dist = d.qpos[0] - (x_start if x_start is not None else 0.0)
    omega = 2 * math.pi * freq
    return dict(stable=ok, tilt_max=tilt_max, speed_cm_s=dist / max(1e-9, seconds - 1.0) * 100, torque_L=float(np.mean([w[0] / 200 for w in win])) / abs(omega), torque_R=float(np.mean([w[1] / 200 for w in win])) / abs(omega),
                final_tilt=dyn.tilt_deg(m, d, "robot"), z=d.qpos[2], y_drift=d.qpos[1])

def report(name, ok, text): print(("PASS " if ok else "FAIL ") + name + ": " + text); return ok

if __name__ == "__main__":
    allok = True
    r = walk(12.0)
    allok &= report('simulation is numerically stable', r['stable'], 'no NaN or blow-up in 12 s' if r['stable'] else 'the model blew up: results below are meaningless')
    if not r['stable']: sys.exit(1)
    allok &= report("stays upright walking", r["tilt_max"] < 15 and r["final_tilt"] < 15, f"max tilt {r['tilt_max']:.1f} deg, final {r['final_tilt']:.1f} deg over 11 s at {RPM:.0f} rpm")
    allok &= report("it actually walks forward", r["speed_cm_s"] > 5, f"{r['speed_cm_s']:.1f} cm/s forward (design target about 16 cm/s), sideways drift {r['y_drift']*100:.0f} cm")
    tq = max(r["torque_L"], r["torque_R"])
    allok &= report("motors have the torque", tq < MOTOR_CONT_NM / 5, f"ideal torque from floor-slip losses is {tq:.3f} N.m per side at {RPM:.0f} rpm; each motor gives {MOTOR_CONT_NM:.2f} N.m continuous (ASSUME one third of stall). Required: ideal torque under one fifth of that (ASSUME 5x allowance for friction in about 90 joints per side, unmeasured)")
    r2 = walk(12.0, load_kg=1.5)
    allok &= report("loaded run is stable", r2["stable"], "no blow-up")
    allok &= report("carries 1.5 kg of laundry", r2["tilt_max"] < 15, f"max tilt {r2['tilt_max']:.1f} deg with 1.5 kg added; needs {max(r2['torque_L'], r2['torque_R']):.2f} N.m per side")
    r3 = walk(12.0, push_n=10.0)
    allok &= report("pushed run is stable", r3["stable"], "no blow-up")
    allok &= report("survives a 10 N sideways shove", r3["tilt_max"] < 25 and r3["final_tilt"] < 15, f"max tilt {r3['tilt_max']:.1f} deg, final {r3['final_tilt']:.1f} deg after a 0.3 s push")
    # negative control (METHOD rule 5): a check that cannot fail proves nothing. With only 3 legs per side the static search said it tips.
    r4 = walk(12.0, keep=(0, 1, 2))
    allok &= report("negative control: 3 legs per side falls over", (not r4["stable"]) or r4["tilt_max"] > 25, f"max tilt {r4['tilt_max']:.1f} deg (must be above 25, otherwise the balance check above proves nothing)")
    sys.exit(0 if allok else 1)
