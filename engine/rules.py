"""Design rules: a product graph is checked against these before anything is built or simulated.
Each rule returns findings: (severity, rule, message). 'error' blocks the design.
Every rule here is textbook practice or comes straight from a part's datasheet - not learned from failures."""
import json, sys, os

LIB = json.load(open(os.path.join(os.path.dirname(__file__), "parts", "library.json")))

def card(c): return LIB[c]

def r_sensor_range(g):
    """A sensor must sit within its published working range (optimal +-50%, never past max)."""
    out = []
    for p in g["parts"]:
        c = card(p["card"])
        if "range_mm" in c and "mount_mm" in p:
            opt, mx, h = c["range_mm"]["optimal"], c["range_mm"]["max"], p["mount_mm"]
            if h > mx:
                out.append(("error", "sensor-range", f"{p['id']}: mounted {h} mm from the target but {c['name']} works only to {mx} mm (best at {opt} mm)"))
            elif not (0.5 * opt <= h <= 1.5 * opt):
                out.append(("warn", "sensor-range", f"{p['id']}: {h} mm is outside {opt} mm +-50% (best range)"))
    return out

def sleep_draw_ua(g):
    """Every load's current while the product sleeps, from datasheets. Unknown -> None."""
    items = []
    rails = {r["id"]: r for r in g["rails"]}
    for p in g["parts"]:
        c = card(p["card"]); rail = rails[p["rail"]]; qty = p.get("qty", 1)
        if not rail["on_in_sleep"]:
            continue                                            # unpowered while asleep
        st = p.get("sleep", "on")
        if "sleep_ua" in p:   val = p["sleep_ua"]
        elif c["kind"] == "mcu": val = c["current"]["deep_sleep_ua_typ"] if g.get("mcu_sleep") == "deep" else c["current"]["light_sleep_ma_typ"] * 1000
        elif c["kind"] == "adc": val = c["powerdown_ua_max"]
        elif c["kind"] == "fuel_gauge": val = c["active_ua_max"]
        elif c["kind"] == "reflectance": val = c.get("always_on_ma", c.get("board_ma_max")) * 1000 if st == "on" else None
        elif c["kind"] == "boost_charger": val = c["quiescent_ma_enabled"] * 1000 if st == "on" else sum(c["shutdown_ua"].values())
        elif c["kind"] == "switch": val = c["idss_ua_max"]
        else: val = None
        items.append((p["id"], None if val is None else val * qty))
    for pin, d in g.get("pins", {}).items():                   # a pin held against a pull-up burns current
        if d.get("sleep") == "held_low" and d.get("into_pullup_ohm"):
            items.append((f"pull-up on {pin} ({d['to']})", d["into_pullup_v"] / d["into_pullup_ohm"] * 1e6 * d.get("count", 1)))
    return items

def r_sleep_budget(g):
    out, items = [], sleep_draw_ua(g)
    unknown = [i for i, v in items if v is None]
    for i in unknown:
        out.append(("error", "sleep-budget", f"{i}: draws power while asleep and has no published sleep current - switch it off or measure it"))
    tot = sum(v for _, v in items if v is not None)
    if tot > g["sleep_budget_ua"]:
        top = sorted([x for x in items if x[1] is not None], key=lambda x: -x[1])[:3]
        out.append(("error", "sleep-budget", f"asleep it draws {tot:.0f} uA, budget {g['sleep_budget_ua']} uA. Biggest: " + ", ".join(f"{i} {v:.0f} uA" for i, v in top)))
    return out

def r_logic_levels(g):
    """A driven input must see a high level >= its VIH and never more than the receiving pin's abs max."""
    out = []
    mcu = card(g["mcu_card"])
    for pin, d in g.get("pins", {}).items():
        if d.get("drives") == "push_pull" and d.get("target_vih_v") is not None:
            if mcu["logic_v"] < d["target_vih_v"]:
                out.append(("error", "logic-level", f"{pin} -> {d['to']}: a {mcu['logic_v']} V high is below the {d['target_vih_v']} V the input needs"))
        if d.get("receives_v") is not None and d["receives_v"] > mcu["pin_abs_max_v"]:
            out.append(("error", "logic-level", f"{pin} <- {d['to']}: {d['receives_v']} V into a pin rated {mcu['pin_abs_max_v']} V max"))
    return out

def r_boot_safety(g):
    """Pins that toggle at boot must not reach an actuator that has power at boot."""
    out = []
    mcu = card(g["mcu_card"]); rails = {r["id"]: r for r in g["rails"]}
    for a in g.get("actuators", []):
        bad = [p for p in a["pins"] if p in mcu.get("boot_toggling_pins", [])]
        if bad and rails[a["rail"]]["on_at_boot"]:
            out.append(("error", "boot-safety", f"{a['id']}: driven by {', '.join(bad)}, which toggle at boot ({mcu['boot_note']}), and its supply is on at boot"))
    return out

def r_pin_budget(g):
    out, used = [], {}
    for pin, d in g.get("pins", {}).items():
        if pin in used: out.append(("error", "pin-budget", f"{pin} used twice"))
        used[pin] = d
    avail = set(card(g["mcu_card"])["pins"])
    for pin in used:
        if pin not in avail: out.append(("error", "pin-budget", f"{pin} is not a pin on {g['mcu_card']}"))
    return out

def r_rail_current(g):
    out = []
    for r in g["rails"]:
        if r.get("rating_ma") and r.get("peak_ma") and r["peak_ma"] > r["rating_ma"]:
            out.append(("error", "rail-current", f"rail {r['id']}: worst-case {r['peak_ma']} mA exceeds its {r['rating_ma']} mA rating"))
    return out

def r_plug_detect(g):
    pd = g.get("plug_detect")
    if g.get("moves") and not pd:
        return [("error", "charging", "a moving product needs a way to know the cable is plugged in, or it drives off with it")]
    if pd == "fuel_gauge_charge_rate":
        return [("error", "charging", "charge rate falls to zero once the cell is full while the cable is still in (MAX17048 card) - read the USB line instead")]
    return []

RULES = [r_sensor_range, r_sleep_budget, r_logic_levels, r_boot_safety, r_pin_budget, r_rail_current, r_plug_detect]

def check(g):
    f = []
    for r in RULES: f += r(g)
    return f

if __name__ == "__main__":
    g = json.load(open(sys.argv[1]))
    f = check(g)
    for sev, rule, msg in f: print(f"{sev.upper():5} [{rule}] {msg}")
    errs = sum(1 for x in f if x[0] == "error")
    print(f"{g['name']}: {'PASS' if errs == 0 else 'BLOCKED'} ({errs} errors, {len(f) - errs} warnings)")
    sys.exit(1 if errs else 0)
