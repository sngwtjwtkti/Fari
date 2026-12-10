"""The engine's agent loop: brief in -> product folder that passes every gate out.
Needs ANTHROPIC_API_KEY. Usage: python agent.py "<brief>" <out_dir> [--max-turns 300] [--model claude-sonnet-5-5]
The agent gets: METHOD.md as its instructions, the parts library, the Sunseeker reference design, a sandboxed
shell in its product folder, and the gate runner. It ends by calling submit; submit runs the gates itself and only
accepts a PASS - otherwise the failures go back to the agent."""
import json, os, subprocess, sys, time, argparse, shutil

ENGINE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ENGINE)
from models import MODELS, cost as model_cost

TOOLS = [
    {"name": "read_file", "description": "Read a text file (path relative to the product folder, or engine/... for engine files).",
     "input_schema": {"type": "object", "properties": {"path": {"type": "string"}}, "required": ["path"]}},
    {"name": "write_file", "description": "Create or overwrite a text file in the product folder.",
     "input_schema": {"type": "object", "properties": {"path": {"type": "string"}, "content": {"type": "string"}}, "required": ["path", "content"]}},
    {"name": "run", "description": "Run a shell command inside the product folder (CAD, simulations, compilers). Returns the last 6000 characters of output.",
     "input_schema": {"type": "object", "properties": {"command": {"type": "string"}, "timeout_s": {"type": "integer"}}, "required": ["command"]}},
    {"name": "check_rules", "description": "Run the design rules on graph.json. Fast; run it after every graph change.",
     "input_schema": {"type": "object", "properties": {}}},
    {"name": "add_part", "description": "Add a sourced spec card to the parts library. Every number needs a source URL.",
     "input_schema": {"type": "object", "properties": {"key": {"type": "string"}, "card": {"type": "object"}}, "required": ["key", "card"]}},
    {"name": "submit", "description": "Run every gate. The design is accepted only if all pass; otherwise you get the failures and keep working.",
     "input_schema": {"type": "object", "properties": {"summary": {"type": "string"}}, "required": ["summary"]}},
    {"type": "web_search_20250305", "name": "web_search", "max_uses": 60},
]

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

def mark_cache(msgs):
    """Keep one moving cache breakpoint on the newest user turn, so each call reuses everything before it."""
    for m in msgs:
        if m["role"] == "user" and isinstance(m["content"], list):
            for b in m["content"]:
                if isinstance(b, dict): b.pop("cache_control", None)
    last = msgs[-1]["content"]
    if isinstance(last, list) and last and isinstance(last[-1], dict):
        last[-1]["cache_control"] = {"type": "ephemeral"}

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("brief"); ap.add_argument("out")
    ap.add_argument("--max-turns", type=int, default=300); ap.add_argument("--model", default=MODELS["build"])
    ap.add_argument("--client", default=None, help=argparse.SUPPRESS)
    a = ap.parse_args()
    ws = Workspace(a.out)
    if a.client == "mock":
        from tests.mock_client import MockClient; client = MockClient()
    else:
        import anthropic; client = anthropic.Anthropic()
    system = open(os.path.join(ENGINE, "METHOD.md")).read() + \
        f"\n\nYour product folder is the current folder. Engine files are readable as engine/..., e.g. engine/parts/library.json, " \
        f"engine/products/sunseeker/cad.py. Today is {time.strftime('%Y-%m-%d')}."
    # Prompt caching: the method, tools and the conversation so far are re-read every turn, so they are cached.
    # Cache reads cost 5% of normal input on Sonnet/Opus 5.5, which is most of an agent run's input.
    system_blocks = [{"type": "text", "text": system, "cache_control": {"type": "ephemeral"}}]
    tools = [dict(t) for t in TOOLS]; tools[-2] = {**tools[-2], "cache_control": {"type": "ephemeral"}}
    msgs = [{"role": "user", "content": [{"type": "text", "text": f"Brief from the person:\n\n{a.brief}"}]}]
    usage = {"in": 0, "out": 0, "cache_write": 0, "cache_read": 0}; t0 = time.time(); log = []; accepted = False; turn = -1
    for turn in range(a.max_turns):
        mark_cache(msgs)
        resp = client.messages.create(model=a.model, max_tokens=16000, system=system_blocks, tools=tools, messages=msgs)
        u = resp.usage
        usage["in"] += u.input_tokens; usage["out"] += u.output_tokens
        usage["cache_write"] += getattr(u, "cache_creation_input_tokens", 0) or 0
        usage["cache_read"] += getattr(u, "cache_read_input_tokens", 0) or 0
        msgs.append({"role": "assistant", "content": resp.content})
        calls = [b for b in resp.content if getattr(b, "type", None) == "tool_use"]
        if not calls:
            msgs.append({"role": "user", "content": [{"type": "text", "text": "Keep going until submit returns ACCEPTED."}]}); continue
        results, accepted = [], False
        for c in calls:
            try: out = getattr(ws, c.name)(**c.input)
            except Exception as e: out = f"error: {e}"
            if c.name == "submit" and out.startswith("ACCEPTED"): accepted = True
            log.append({"turn": turn, "tool": c.name, "ok": not str(out).startswith("error")})
            results.append({"type": "tool_result", "tool_use_id": c.id, "content": str(out)})
        msgs.append({"role": "user", "content": results})
        if accepted: break
    cost = model_cost(a.model, usage)
    run = {"brief": a.brief, "model": a.model, "accepted": accepted, "turns": turn + 1, "minutes": round((time.time() - t0) / 60, 1),
           "tokens": usage, "model_cost_usd": None if cost is None else round(cost, 2), "tool_calls": log}
    json.dump(run, open(os.path.join(ws.d, "run.json"), "w"), indent=2)
    print(json.dumps({k: v for k, v in run.items() if k != "tool_calls"}))
    sys.exit(0 if accepted else 1)

if __name__ == "__main__":
    main()
