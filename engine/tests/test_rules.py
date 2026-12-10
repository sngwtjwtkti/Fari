"""Regression: the rules must catch every mistake found the slow way while building Sunseeker,
and must pass the corrected design. Each case = a real bug from that session."""
import json, copy, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from rules import check, sleep_draw_ua

base = json.load(open(os.path.join(os.path.dirname(__file__), "..", "products", "sunseeker_revC.json")))
def mutate(f):
    g = copy.deepcopy(base); f(g); return g
def part(g, pid): return next(p for p in g["parts"] if p["id"] == pid)
def rail(g, rid): return next(r for r in g["rails"] if r["id"] == rid)

def revB(g):            # the design before today's fixes
    g["name"] = "Sunseeker rev B"; g["mcu_sleep"] = "light"
    e = part(g, "edge_sensors"); e["card"] = "qtr-1a"; e["rail"] = "3v3"; e["mount_mm"] = 13; e["sleep"] = "on"
    part(g, "charger_boost")["sleep"] = "on"
def ctrl_held_low(g):   # switching QTRX LEDs off via CTRL instead of cutting their ground
    part(g, "edge_sensors")["rail"] = "3v3"; part(g, "edge_sensors")["sleep_ua"] = 0
    g["pins"]["D0"].update({"to": "QTRX CTRL x8", "sleep": "held_low", "into_pullup_ohm": 10000, "into_pullup_v": 3.3, "count": 8})
def en_direct(g):       # driving PowerBoost EN straight from a 3.3 V pin
    g["pins"]["D3"].update({"to": "PowerBoost EN (needs 0.8 x 4.2 V)", "target_vih_v": 0.8 * 4.2})
def boost_on_at_boot(g):  # no pull-up on the FET gate: boost floats on while UART pins toggle
    rail(g, "5v_boost")["on_at_boot"] = True
def gauge_plug(g):      # first plug-detect idea
    g["plug_detect"] = "fuel_gauge_charge_rate"
def stall_overload(g):  # 0.33 ohm sense resistors: 2 x 0.6 A stall
    rail(g, "5v_boost")["peak_ma"] = 1205
def wrong_divider(g):   # USB sense without a divider
    g["pins"]["MTDO"]["receives_v"] = 5.25

CASES = [
    ("rev C (fixed design)",                 lambda g: None,   set()),
    ("rev B: wrong sensors + always-on loads", revB,           {"sensor-range", "sleep-budget"}),
    ("LEDs off via CTRL pin",                ctrl_held_low,    {"sleep-budget"}),
    ("boost EN driven from 3.3 V pin",       en_direct,        {"logic-level"}),
    ("boost on at boot",                     boost_on_at_boot, {"boot-safety"}),
    ("plug detect by charge rate",           gauge_plug,       {"charging"}),
    ("both motors stalled, 0.33 ohm",        stall_overload,   {"rail-current"}),
    ("5 V USB straight into a pin",          wrong_divider,    {"logic-level"}),
]
ok = True
for name, f, expect in CASES:
    g = mutate(f); got = {r for s, r, _ in check(g) if s == "error"}
    passed = got == expect
    ok &= passed
    print(f"{'PASS' if passed else 'FAIL'}  {name:42s} expected {sorted(expect) or 'clean'}, got {sorted(got) or 'clean'}")
    if name.startswith("rev B") or name.startswith("LEDs"):
        for s, r, m in check(g):
            if s == "error": print("        ->", m)
tot = sum(v for _, v in sleep_draw_ua(base) if v is not None)
print(f"rev C sleep draw from datasheets: {tot:.1f} uA")
sys.exit(0 if ok else 1)
