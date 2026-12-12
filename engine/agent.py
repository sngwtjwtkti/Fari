"""The engine's agent loop: brief in -> product folder that passes every gate out.
Needs OPENAI_API_KEY (or the key of the provider in --model). Usage: python agent.py "<brief>" <out_dir> [--max-turns 300] [--model openai:gpt-6.1-sol]
The agent gets: METHOD.md as its instructions, the parts library, the Sunseeker reference design, a sandboxed
shell in its product folder, and the gate runner. It ends by calling submit; submit runs the gates itself and only
accepts a PASS - otherwise the failures go back to the agent."""
import json, os, subprocess, sys, time, argparse, shutil

ENGINE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ENGINE)
from models import MODELS, cost as model_cost

# Provider-neutral tool list. OpenAI models also get a built-in web search (for sourcing parts and datasheets).
TOOLS = [
    {"name": "read_file", "description": "Read a text file (path relative to the product folder, or engine/... for engine files).",
     "parameters": {"type": "object", "properties": {"path": {"type": "string"}}, "required": ["path"]}},
    {"name": "write_file", "description": "Create or overwrite a text file in the product folder.",
     "parameters": {"type": "object", "properties": {"path": {"type": "string"}, "content": {"type": "string"}}, "required": ["path", "content"]}},
    {"name": "run", "description": "Run a shell command inside the product folder (CAD, simulations, compilers). Returns the last 6000 characters of output.",
     "parameters": {"type": "object", "properties": {"command": {"type": "string"}, "timeout_s": {"type": "integer"}}, "required": ["command"]}},
    {"name": "check_rules", "description": "Run the design rules on graph.json. Fast; run it after every graph change.",
     "parameters": {"type": "object", "properties": {}}},
    {"name": "add_part", "description": "Add a sourced spec card to the parts library. Every number needs a source URL.",
     "parameters": {"type": "object", "properties": {"key": {"type": "string"}, "card": {"type": "object"}}, "required": ["key", "card"]}},
    {"name": "submit", "description": "Run every gate. The design is accepted only if all pass; otherwise you get the failures and keep working.",
     "parameters": {"type": "object", "properties": {"summary": {"type": "string"}}, "required": ["summary"]}},
]

TOOL_NAMES = {t["name"] for t in TOOLS}

class Workspace:
    def __init__(self, out):
        self.d = os.path.abspath(out); os.makedirs(self.d, exist_ok=True)
    def _p(self, path):
        if path.startswith("engine/"): return os.path.join(ENGINE, path[7:])
        p = os.path.abspath(os.path.join(self.d, path))
        if not p.startswith(self.d): raise ValueError("path outside the product folder")
        return p
    def read_file(self, path): return open(self._p(path)).read()[:60000]
    def write_file(self, path, content):
        p = self._p(path)
        if p.startswith(ENGINE) and not p.startswith(self.d): raise ValueError("engine files are read-only")
        os.makedirs(os.path.dirname(p), exist_ok=True); open(p, "w").write(content); return f"wrote {len(content)} chars to {path}"
    def run(self, command, timeout_s=1800):
        r = subprocess.run(command, cwd=self.d, shell=True, capture_output=True, text=True, timeout=min(timeout_s, 7200))
        return f"exit {r.returncode}\n" + (r.stdout + r.stderr)[-6000:]
    def check_rules(self):
        r = subprocess.run([sys.executable, os.path.join(ENGINE, "rules.py"), "graph.json"], cwd=self.d, capture_output=True, text=True)
        return r.stdout + r.stderr
    def add_part(self, key, card):
        if not card.get("sources"): return "rejected: a spec card needs sources"
        lib_p = os.path.join(ENGINE, "parts", "library.json"); lib = json.load(open(lib_p))
        lib[key] = card; json.dump(lib, open(lib_p, "w"), indent=2); return f"added {key}"
    def submit(self, summary):
        r = subprocess.run([sys.executable, os.path.join(ENGINE, "run_gates.py"), self.d], capture_output=True, text=True, timeout=14400)
        return ("ACCEPTED\n" if r.returncode == 0 else "REJECTED - fix these and submit again\n") + r.stdout[-6000:]

import math, re as _re
def say_step(label, turn):
    """One line the worker turns into live progress: what the agent is doing, and roughly how far along it is."""
    print("@@step " + json.dumps({"label": label, "pct": min(92, round(90 * (1 - math.exp(-turn / 45))))}), flush=True)

def describe(name, args, out=""):
    """Plain-language name for a tool call, or None when it isn't worth showing."""
    if name == "add_part": return f"Sourcing a part: {str(args.get('key', ''))[:40]}"
    if name == "check_rules": return "Checking the design rules"
    if name == "submit": return "A test failed, fixing it" if str(out).startswith("REJECTED") else "Running every test"
    if name == "write_file":
        path = str(args.get("path", "")).lower()
        if path.endswith("graph.json"): return "Laying out the parts and connections"
        if path.endswith((".ino", ".c", ".cpp", ".h")): return "Writing the firmware"
        if "cad" in path or path.endswith(".scad"): return "Drawing the 3D model"
        return None
    if name == "run":
        c = str(args.get("command", "")).lower()
        if _re.search(r"gate|twin|sim|physics|strength|fea", c): return "Running simulations"
        if _re.search(r"platformio|arduino|gcc|make|compile", c): return "Compiling the firmware"
        if _re.search(r"cad|glb|step|render|blender", c): return "Building the 3D model and pictures"
        return None
    return None

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("brief"); ap.add_argument("out")
    ap.add_argument("--max-turns", type=int, default=300); ap.add_argument("--max-usd", type=float, default=float(os.environ.get("FARI_MAX_USD_PER_RUN", "3"))); ap.add_argument("--model", default=MODELS["build"])
    ap.add_argument("--client", default=None, help=argparse.SUPPRESS)
    a = ap.parse_args()
    ws = Workspace(a.out)
    system = open(os.path.join(ENGINE, "METHOD.md")).read() + \
        f"\n\nYour product folder is the current folder. Engine files are readable as engine/..., e.g. engine/parts/library.json, " \
        f"engine/products/sunseeker/cad.py. Today is {time.strftime('%Y-%m-%d')}."
    if a.client == "mock":
        from tests.mock_client import MockSession; chat = MockSession()
    else:
        import llm   # prompt caching is automatic on OpenAI and Kimi; the cache key keeps one project's turns together
        chat = llm.session(a.model, system, TOOLS, cache_key="fari-" + os.path.basename(ws.d))
    usage = {"in": 0, "out": 0, "cache_write": 0, "cache_read": 0}; t0 = time.time(); log = []; accepted = False; turn = -1
    say_step("Reading the brief and planning the build", 0)
    step = chat.start(f"Brief from the person:\n\n{a.brief}")
    for turn in range(a.max_turns):
        for k in usage: usage[k] += step.usage.get(k, 0)
        if not step.calls:
            if turn + 1 < a.max_turns: step = chat.nudge("Keep going until submit returns ACCEPTED.")
            continue
        outputs = []
        for c in step.calls:
            try:
                if c.name not in TOOL_NAMES: raise ValueError(f"no tool named {c.name}")
                out = getattr(ws, c.name)(**c.args)
            except Exception as e: out = f"error: {e}"
            if c.name == "submit" and str(out).startswith("ACCEPTED"): accepted = True
            brief_arg = str(c.args.get("command") or c.args.get("path") or c.args.get("key") or c.args.get("summary") or "")[:160]
            log.append({"turn": turn, "tool": c.name, "ok": not str(out).startswith("error"), "arg": brief_arg, "result": str(out)[-400:]})   # kept so a failed run can be read afterwards
            lab = describe(c.name, c.args, out)
            if lab: say_step(lab, turn)
            outputs.append((c.id, str(out)))
        if accepted: break
        spent = model_cost(a.model, usage)
        if spent is not None and spent >= a.max_usd:      # hard stop: one run can never spend more than this
            print(f"@@step {json.dumps({'label': 'Stopped at the spending limit', 'pct': 0})}", flush=True)
            print(f"COST CAP: spent ${spent:.2f} of ${a.max_usd:.2f}", flush=True); break
        step = chat.reply(outputs)
    cost = model_cost(a.model, usage)
    run = {"brief": a.brief, "model": a.model, "accepted": accepted, "turns": turn + 1, "minutes": round((time.time() - t0) / 60, 1),
           "tokens": usage, "model_cost_usd": None if cost is None else round(cost, 2), "tool_calls": log}
    json.dump(run, open(os.path.join(ws.d, "run.json"), "w"), indent=2)
    print(json.dumps({k: v for k, v in run.items() if k != "tool_calls"}))
    sys.exit(0 if accepted else 1)

if __name__ == "__main__":
    main()
