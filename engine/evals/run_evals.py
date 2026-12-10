"""Repeatability: run every brief N times from scratch and report pass rate, time and model cost.
Usage: python evals/run_evals.py [N] [brief_id ...]   (needs ANTHROPIC_API_KEY)"""
import json, os, subprocess, sys, time
E = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N = int(sys.argv[1]) if len(sys.argv) > 1 else 10
want = set(sys.argv[2:])
rows = []
for b in json.load(open(os.path.join(E, "evals", "briefs.json"))):
    if want and b["id"] not in want: continue
    for i in range(N):
        out = os.path.join(E, "evals", "runs", f"{b['id']}-{time.strftime('%Y%m%d-%H%M%S')}-{i}")
        subprocess.run([sys.executable, os.path.join(E, "agent.py"), b["brief"], out])
        r = json.load(open(os.path.join(out, "run.json"))) if os.path.exists(os.path.join(out, "run.json")) else {"accepted": False}
        rows.append({"id": b["id"], **{k: r.get(k) for k in ("accepted", "minutes", "model_cost_usd", "turns")}})
        print(rows[-1], flush=True)
summary = {}
for r in rows:
    s = summary.setdefault(r["id"], {"runs": 0, "passed": 0, "minutes": 0, "cost": 0})
    s["runs"] += 1; s["passed"] += bool(r["accepted"]); s["minutes"] += r["minutes"] or 0; s["cost"] += r["model_cost_usd"] or 0
for k, s in summary.items():
    print(f"{k:16s} pass {s['passed']}/{s['runs']}  avg {s['minutes']/s['runs']:.0f} min  avg ${s['cost']/s['runs']:.2f}")
json.dump({"rows": rows, "summary": summary}, open(os.path.join(E, "evals", f"results-{time.strftime('%Y%m%d-%H%M%S')}.json"), "w"), indent=2)
