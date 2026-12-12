"""Feasibility gate: the first thing every design does. Before any CAD, the agent writes feasibility.json:
  {"verdict": "buildable" | "nearest_buildable" | "impossible",
   "asked": "what the person asked for, in one sentence",
   "building": "what will actually be designed (same as asked unless nearest_buildable)",
   "claims": [{"claim": "...", "value": 123, "unit": "...", "source": "url or 'simulation: <file>' or 'assumption'", "kind": "sourced|simulated|assumption"}],
   "riskiest_unknown": "the one thing most likely to make it fail",
   "how_we_test_it": "the simulation or measurement that will show it (a count over many random trials where chance is involved)"}
The gate fails if the file is missing or thin: an unsourced number, no riskiest unknown, or 'impossible' without the numbers that prove it."""
import json, os

def check(product_dir):
    p = os.path.join(product_dir, "feasibility.json")
    if not os.path.exists(p): return False, ["feasibility.json is missing: write it before any CAD (METHOD.md, order of work)"]
    f = json.load(open(p)); bad = []
    if f.get("verdict") not in ("buildable", "nearest_buildable", "impossible"): bad.append("verdict must be buildable, nearest_buildable or impossible")
    for k in ("asked", "building", "riskiest_unknown", "how_we_test_it"):
        if not str(f.get(k, "")).strip(): bad.append(f"'{k}' is empty")
    cl = f.get("claims", [])
    if len(cl) < 3: bad.append("needs at least 3 numbered claims")
    for c in cl:
        if c.get("kind") not in ("sourced", "simulated", "assumption"): bad.append(f"claim '{str(c.get('claim'))[:40]}': kind must be sourced, simulated or assumption")
        if c.get("kind") == "sourced" and not str(c.get("source", "")).startswith("http"): bad.append(f"claim '{str(c.get('claim'))[:40]}': a sourced claim needs a URL")
        if "value" not in c: bad.append(f"claim '{str(c.get('claim'))[:40]}': no value")
    if f.get("verdict") == "impossible" and sum(1 for c in cl if c.get("kind") == "sourced") < 2: bad.append("'impossible' needs at least 2 sourced numbers that prove it")
    if f.get("verdict") == "nearest_buildable" and f.get("asked") == f.get("building"): bad.append("nearest_buildable but 'building' equals 'asked'")
    if bad: return False, bad
    n = {k: sum(1 for c in cl if c.get("kind") == k) for k in ("sourced", "simulated", "assumption")}
    return True, [f"{f['verdict']}: {n['sourced']} sourced, {n['simulated']} simulated, {n['assumption']} assumed; riskiest unknown named"]
