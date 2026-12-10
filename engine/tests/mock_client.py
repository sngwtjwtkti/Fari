"""Scripted stand-in for the model, to test the agent loop without an API key.
Script: write a BROKEN graph (rev B sensors) -> submit -> must be rejected by the rules gate ->
write the fixed graph -> submit -> must be accepted."""
import json, os, sys
ENGINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ENGINE)
from llm import Call, Step
good = json.load(open(os.path.join(ENGINE, "products", "sunseeker_revC.json")))
bad = json.loads(json.dumps(good)); bad["parts"][5].update({"card": "qtr-1a", "mount_mm": 13, "rail": "3v3", "sleep": "on"})
SCRIPT = [
    [Call("t1", "read_file", {"path": "engine/METHOD.md"})],
    [Call("t2", "write_file", {"path": "graph.json", "content": json.dumps(bad)}), Call("t3", "submit", {"summary": "first try"})],
    [Call("t4", "write_file", {"path": "graph.json", "content": json.dumps(good)}), Call("t5", "check_rules", {}), Call("t6", "submit", {"summary": "fixed"})],
]
class MockSession:
    def __init__(self): self.i = 0; self.seen = []
    def _next(self):
        step = SCRIPT[min(self.i, len(SCRIPT) - 1)]; self.i += 1
        return Step(step, {"in": 1000, "out": 200, "cache_read": 0, "cache_write": 0})
    def start(self, text): return self._next()
    def nudge(self, text): return self._next()
    def reply(self, outputs): self.seen.append(outputs); return self._next()
