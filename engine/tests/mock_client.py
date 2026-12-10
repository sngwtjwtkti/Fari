"""Scripted stand-in for the model, to test the agent loop without an API key.
Script: write a BROKEN graph (rev B sensors) -> submit -> must be rejected by the rules gate ->
write the fixed graph -> submit -> must be accepted."""
import json, os
from types import SimpleNamespace as NS
ENGINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
good = json.load(open(os.path.join(ENGINE, "products", "sunseeker_revC.json")))
bad = json.loads(json.dumps(good)); bad["parts"][5].update({"card": "qtr-1a", "mount_mm": 13, "rail": "3v3", "sleep": "on"})
def call(i, name, **inp): return NS(type="tool_use", id=f"t{i}", name=name, input=inp)
SCRIPT = [
    [call(1, "read_file", path="engine/METHOD.md")],
    [call(2, "write_file", path="graph.json", content=json.dumps(bad)), call(3, "submit", summary="first try")],
    [call(4, "write_file", path="graph.json", content=json.dumps(good)), call(5, "check_rules"), call(6, "submit", summary="fixed")],
]
class MockClient:
    def __init__(self): self.i = 0; self.messages = self; self.seen = []
    def create(self, **kw):
        if self.i: self.seen.append(kw["messages"][-1]["content"])
        step = SCRIPT[min(self.i, len(SCRIPT) - 1)]; self.i += 1
        return NS(content=step, usage=NS(input_tokens=1000, output_tokens=200))
