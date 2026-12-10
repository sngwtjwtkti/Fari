"""Run every gate on a product folder and write gates_report.json. A design ships only if all gates pass.
Folder layout (what the agents must produce):
  graph.json            product graph (parts, rails, pins, actuators)  -> design rules
  cad.py                writes cad_report.json                          -> fit gate
  physics.py            prints PASS/FAIL lines                          -> physics gate
  fea.py                writes fea/fea_report.json                      -> strength gate
  firmware/<name>/      Arduino sketch                                  -> compile gate
  twin/world.cpp        digital twin around the firmware                -> behaviour gate
Usage: python run_gates.py <product_dir> [--quick]"""
import json, os, re, subprocess, sys, time

ENGINE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ENGINE)
from rules import check

ARDUINO = os.environ.get("ARDUINO_CLI", "/home/claude/tools/arduino-cli")

def sh(cmd, cwd, timeout):
    t = time.time()
    p = subprocess.run(cmd, cwd=cwd, shell=True, capture_output=True, text=True, timeout=timeout)
    return p.returncode, p.stdout + p.stderr, round(time.time() - t, 1)

def gate_rules(d, q):
    f = check(json.load(open(os.path.join(d, "graph.json"))))
    errs = [m for s, _, m in f if s == "error"]
    return not errs, errs or ["all design rules pass"]

def gate_fit(d, q):
    rc, out, _ = sh("python3 cad.py", d, 1800)
    if rc: return False, [out[-800:]]
    c = json.load(open(os.path.join(d, "cad_report.json")))["checks"]
    bad = [f"{k} = {v}" for k, v in c.items() if ("interference" in k or "breaking out" in k or "overlapping" in k) and v]
    return not bad, bad or ["0 mm3 interference between all parts"]

def gate_physics(d, q):
    rc, out, _ = sh("python3 physics.py", d, 300)
    fails = [l.strip() for l in out.splitlines() if "FAIL" in l]
    return rc == 0 and not fails, fails or [l.strip() for l in out.splitlines() if "PASS" in l]

def gate_strength(d, q):
    rc, out, _ = sh("python3 fea.py", d, 3600)
    if rc: return False, [out[-800:]]
    r = json.load(open(os.path.join(d, "fea", "fea_report.json")))
    return r["result"] == "PASS", [f"safety factor {r['safety_factor']}, max {r['max_von_mises_MPa']} MPa, sag {r['max_displacement_mm']} mm"]

def gate_compile(d, q):
    sk = [os.path.join(d, "firmware", n) for n in os.listdir(os.path.join(d, "firmware")) if os.path.isfile(os.path.join(d, "firmware", n, n + ".ino"))][0]
    fqbn = json.load(open(os.path.join(d, "graph.json"))).get("fqbn", "esp32:esp32:XIAO_ESP32S3")
    rc, out, _ = sh(f"{ARDUINO} compile --fqbn {fqbn} --warnings all --build-property runtime.tools.ctags.path=/usr/bin "
                    f"--output-dir {os.path.join(d, 'firmware', 'build')} {sk}", os.path.dirname(ARDUINO), 1800)
    own = [l for l in out.splitlines() if "warning" in l and os.path.basename(sk) in l]
    use = [l for l in out.splitlines() if l.startswith("Sketch uses")]
    return rc == 0 and not own, (own or use) if rc == 0 else [out[-800:]]

def gate_twin(d, q):
    t = os.path.join(d, "twin")
    rc, out, _ = sh("g++ -O2 -std=c++17 -Imock -include mock/Arduino.h world.cpp ../firmware/*/*_main.cpp -o twin", t, 600)
    if rc: return False, [out[-800:]]
    n = ("300", "100", "20") if q else ("1000", "500", "100")
    try: rc, out, _ = sh(f"./twin {n[0]} && ./twin day {n[1]} && ./twin battery {n[2]}", t, 1200 if q else 7200)
    except subprocess.TimeoutExpired: return False, ["twin did not finish in time: the firmware hangs or never yields (a busy loop with no delay)"]
    lines = [l for l in out.splitlines() if l[:6].strip() in ("LIGHT", "CHARGE", "SLEEP", "6-DAY", "CHECKS", "DAY", "DRIVE", "BATTERY")]
    nums = lambda pat: [int(x) for x in re.findall(pat, out)]
    bad = sum(nums(r"falls (\d+)")) + sum(nums(r"drove (\d+) times")) + sum(nums(r"rolling: (\d+)")) \
        + sum(nums(r"boost off: (\d+)")) + sum(nums(r"unpowered: (\d+)")) + sum(nums(r"pump on: (\d+)")) \
        + sum(nums(r"below 15% battery (\d+)")) + sum(nums(r"pump-while-driving (\d+)"))
    if rc != 0:
        return False, [f"twin stopped (exit {rc}): " + (out.strip().splitlines() or ["no output"])[-1]] + lines
    return bad == 0, lines

GATES = [("design rules", gate_rules), ("fit", gate_fit), ("physics", gate_physics), ("strength", gate_strength),
         ("firmware compiles", gate_compile), ("digital twin", gate_twin)]

if __name__ == "__main__":
    d, quick = os.path.abspath(sys.argv[1]), "--quick" in sys.argv
    report, allok = {"product": d, "quick": quick, "gates": []}, True
    only = os.environ.get("ENGINE_GATES")                 # e.g. "design rules" for fast tests
    for name, fn in [g for g in GATES if not only or g[0] in only.split(",")]:
        t = time.time()
        try: ok, detail = fn(d, quick)
        except Exception as e: ok, detail = False, [f"gate crashed: {e}"]
        allok &= ok
        report["gates"].append({"gate": name, "pass": ok, "seconds": round(time.time() - t, 1), "detail": detail})
        print(f"{'PASS' if ok else 'FAIL'}  {name:18s} {round(time.time() - t, 1):7.1f} s  {detail[0] if detail else ''}", flush=True)
        if not ok and name == "design rules": break            # don't spend compute on a design the rules already reject
    report["result"] = "PASS" if allok else "FAIL"
    json.dump(report, open(os.path.join(d, "gates_report.json"), "w"), indent=2)
    print("RESULT", report["result"])
    sys.exit(0 if allok else 1)
