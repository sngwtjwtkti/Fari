"""Fari engine worker: takes jobs from the database queue and turns them into concepts and tested designs.
Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OPENAI_API_KEY, [MOONSHOT_API_KEY], [WORK_DIR], [FARI_MODEL_CHAT / _BUILD / _RESCUE]
Run:  python engine/worker.py            (loops forever; run as many as you like, jobs are claimed atomically)
      python engine/worker.py --once     (one job, then exit)
      python engine/worker.py --drain    (every waiting job, then exit; how the Modal deployment runs it)"""
import json, os, re, shutil, subprocess, sys, time, mimetypes
from datetime import datetime, timezone
import requests

ENGINE = os.path.dirname(os.path.abspath(__file__))
SB = os.environ.get("SUPABASE_URL", "").rstrip("/")
KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
sys.path.insert(0, ENGINE)
from models import MODELS
WORK = os.environ.get("WORK_DIR", os.path.join(ENGINE, "work"))
H = {"apikey": KEY, "Authorization": f"Bearer {KEY}", "content-type": "application/json"}

# plain-language names for the gates, as the person sees them
GATE_TEXT = {
    "feasibility": ("Buildable", "Can it be built, with what, and what is the biggest risk"),
    "design rules": ("Design rules", "Power, voltages, pins, boot safety"),
    "fit": ("Everything fits", "Every part checked against every other"),
    "printable": ("Can be printed", "Closed solids, fit the printer, wall thickness, overhangs"),
    "physics": ("Physics", "Torque, stopping, tipping, power"),
    "dynamics": ("Moves correctly", "Pushed, loaded and run over time in a physics engine"),
    "render": ("Pictures and 3D model", "Studio render and model made from the real CAD"),
    "strength": ("Strong enough", "Stress simulation of the body"),
    "firmware compiles": ("Firmware", "Built for the real chip, all warnings on"),
    "digital twin": ("Works in simulation", "Hundreds of randomized runs"),
}

def now(): return datetime.now(timezone.utc).isoformat()

def rest(method, path, **kw):
    r = requests.request(method, f"{SB}/rest/v1/{path}", headers={**H, "Prefer": "return=representation"}, timeout=60, **kw)
    r.raise_for_status(); return r.json() if r.text else None

# Live progress: what the engine is doing right now, written to the job row so the person watches it happen.
CUR = {"id": None, "steps": [], "t0": 0.0, "last": 0.0}
def begin(job_id):
    CUR.update(id=job_id, steps=[], t0=time.time(), last=0.0)
def step(label, pct=None):
    if not CUR["id"]: return
    try:
        steps = CUR["steps"]
        if not steps or steps[-1]["label"] != label: steps.append({"t": round(time.time() - CUR["t0"], 1), "label": label})
        if time.time() - CUR["last"] < 1.0 and pct is not None and pct < 99: return
        CUR["last"] = time.time()
        rest("PATCH", f"jobs?id=eq.{CUR['id']}", json={"progress": {"label": label, "pct": pct, "steps": steps[-14:]}})
    except Exception as e:
        print("progress write failed:", e, flush=True)

def say(project_id, body, kind="text", data=None):
    rest("POST", "messages", json={"project_id": project_id, "role": "fari", "kind": kind, "body": body, "data": data or {}})

def upload(path_local, key):
    with open(path_local, "rb") as f:
        r = requests.post(f"{SB}/storage/v1/object/project-files/{key}", data=f, timeout=300,
                          headers={"apikey": KEY, "Authorization": f"Bearer {KEY}", "x-upsert": "true",
                                   "content-type": mimetypes.guess_type(path_local)[0] or "application/octet-stream"})
    r.raise_for_status(); return key

def ask(system, user, model=None):
    import llm
    return llm.text(model or MODELS["chat"], system, user)

CONCEPT_SYSTEM = open(os.path.join(ENGINE, "METHOD.md")).read() + """

You are answering the person's first message with a CONCEPT, before any detailed design. Reply with JSON only:
{"title": short product name (2-3 words, original, never Hebrew),
 "reply": 3-5 plain sentences to the person: what you'll make and how it works, the assumptions you made (labelled as assumptions), and that the full design and tests come next,
 "price_low_usd": number, "price_high_usd": number   (parts + making, honest range),
 "impossible": null or one sentence if physics, law or safety rules it out, followed by the closest version that works}"""

def do_concept(job, project):
    step("Reading your idea", 8)
    msgs = rest("GET", f"messages?project_id=eq.{project['id']}&order=created_at")
    step("Working out how it works and what it would cost", 30)
    text = ask(CONCEPT_SYSTEM, msgs[-1]["body"])
    step("Writing up the concept", 88)
    c = json.loads(re.search(r"\{.*\}", text, re.S).group(0))
    rest("PATCH", f"projects?id=eq.{project['id']}", json={
        "title": c["title"][:60], "stage": "designing",
        "price_low_cents": int(c["price_low_usd"] * 100), "price_high_cents": int(c["price_high_usd"] * 100)})
    say(project["id"], c["reply"] + (("\n\n" + c["impossible"]) if c.get("impossible") else ""), kind="concept")
    if c.get("impossible"): return
    # The full design uses one design from the person's plan; on Free, offer the plans instead.
    if rest("POST", "rpc/consume_design", json={"p_owner": project["owner"]}):
        rest("POST", "jobs", json={"project_id": project["id"], "kind": "build", "input": {}})
    else:
        rest("PATCH", f"projects?id=eq.{project['id']}", json={"stage": "concept"})
        say(project["id"], "That's the concept. The next step is the full design: real parts, 3D model, firmware and every test, with an exact price. "
            "Full designs are part of the paid plans, from $29 a month. Pick a plan and I'll start right away.", kind="upgrade")

AGENT = {}   # what the last agent run reported: summary line, last output, error tail. Stored on the job so a failure can be read.
def run_agent(project, brief, out, model):
    # The agent prints "@@step {json}" lines as it works; they become the live progress the person sees.
    errp = os.path.join(WORK, f"{project['id']}.agent.err")
    os.makedirs(WORK, exist_ok=True)
    with open(errp, "w") as err:
        p = subprocess.Popen([sys.executable, os.path.join(ENGINE, "agent.py"), brief, out, "--model", model],
                             stdout=subprocess.PIPE, stderr=err, text=True)
        t0 = time.time(); tail = []
        for line in p.stdout:
            if line.startswith("@@step "):
                try: d = json.loads(line[7:]); step(d["label"], d.get("pct"))
                except Exception: pass
            else:
                tail.append(line.rstrip()[:600]); tail[:] = tail[-12:]
            if time.time() - t0 > 6 * 3600: p.kill(); break
        rc = p.wait()
    try: etail = open(errp).read()[-2500:]
    except Exception: etail = ""
    AGENT.clear(); AGENT.update(model=model, exit=rc, seconds=round(time.time() - t0), out=tail[-6:], err=etail)
    return rc == 0

def publish(project, out):
    prev = rest("GET", f"versions?project_id=eq.{project['id']}&select=number&order=number.desc&limit=1")
    n = (prev[0]["number"] + 1) if prev else 1
    base = f"{project['id']}/v{n}"
    files = {"images": []}
    for f in sorted(os.listdir(out)):
        p = os.path.join(out, f)
        if f.startswith("render") and f.endswith((".webp", ".png", ".jpg")):
            files["images"].append(upload(p, f"{base}/{f}"))
        elif f.endswith(".glb"): files["model"] = upload(p, f"{base}/{f}")
        elif f == "BUILD.md": files["build_sheet"] = upload(p, f"{base}/{f}")
    report = json.load(open(os.path.join(out, "gates_report.json")))
    checks = [{"name": GATE_TEXT.get(g["gate"], (g["gate"],))[0], "plain": GATE_TEXT.get(g["gate"], ("", ""))[1],
               "result": "Passed" if g["pass"] else "Not passed", "pass": g["pass"], "detail": (g["detail"] or [""])[0][:140]}
              for g in report["gates"]]
    graph = json.load(open(os.path.join(out, "graph.json")))
    rest("POST", "versions", json={"project_id": project["id"], "number": n, "graph": graph, "files": files,
                                    "gates": {"checks": checks, "raw": report}, "result": "pass" if report["result"] == "PASS" else "fail"})
    upd = {"stage": "ready" if report["result"] == "PASS" else "checking"}
    if files["images"]: upd["cover_path"] = files["images"][0]
    if graph.get("price_usd"): upd["price_cents"] = int(graph["price_usd"] * 100)
    rest("PATCH", f"projects?id=eq.{project['id']}", json=upd)
    return report["result"] == "PASS"

def do_build(job, project, revise=False):
    out = os.path.join(WORK, project["id"])
    if not revise and os.path.isdir(out): shutil.rmtree(out)
    msgs = rest("GET", f"messages?project_id=eq.{project['id']}&order=created_at")
    convo = "\n".join(f"{'Person' if m['role'] == 'user' else 'Fari'}: {m['body']}" for m in msgs)
    brief = project["brief"] if not revise else f"Existing design is in this folder. Conversation so far:\n{convo}\n\nApply the person's latest request, then pass every gate again."
    tries = int(job["input"].get("tries", 0))
    model = MODELS["rescue"] if tries >= 2 else MODELS["build"]     # the third and last attempt gets the strongest model
    step("Starting the design", 5)
    ok = run_agent(project, brief, out, model)
    NOCREDIT = ("no credits remaining", "insufficient_quota", "credit balance is too low", "invalid_api_key", "Incorrect API key", "invalid x-api-key")
    if not ok and os.environ.get("OPENROUTER_API_KEY") and not model.startswith("openrouter:") and any(k in (AGENT.get("err") or "") for k in NOCREDIT):
        # the paid provider is out of credit: carry on in free test mode so the whole pipeline still gets exercised
        free = os.environ.get("FARI_FREE_MODEL", "openrouter:openrouter/free")
        print(f"{model} has no credit; continuing on {free}", flush=True); step("Continuing in free test mode", 5)
        model = free; ok = run_agent(project, brief, out, model)
    try:
        rj = json.load(open(os.path.join(out, "run.json")))
        AGENT.update(cost_usd=rj.get("model_cost_usd"), turns=rj.get("turns"), minutes=rj.get("minutes"), accepted=rj.get("accepted"), tokens=rj.get("tokens"),
                     log=[{k: t.get(k) for k in ("turn", "tool", "ok", "arg", "result")} for t in rj.get("tool_calls", [])[-60:]])   # last 60 steps, readable in jobs.output.agent.log
    except Exception: pass
    try: rest("PATCH", f"jobs?id=eq.{CUR['id']}", json={"output": {"agent": dict(AGENT)}})
    except Exception as e: print("could not store agent report:", e, flush=True)
    step("Saving your design and pictures", 95)
    passed = os.path.exists(os.path.join(out, "gates_report.json")) and publish(project, out)
    err = (AGENT.get("err") or "")
    if not ok and any(k in err for k in NOCREDIT):
        # Not a design problem: the AI provider account is out of credit or the key is wrong. Retrying only wastes the person's time.
        print("PROVIDER PROBLEM:", err.strip().splitlines()[-1][:300], flush=True)
        say(project["id"], "I couldn't start your design because our design engine is temporarily unavailable. Nothing is wrong with your idea, and this is not counted against you. Please try again in a little while.", kind="checks")
        return
    if ok and passed:
        say(project["id"], "Designed and tested. Every check passed: the results are next to the pictures, and the exact parts list and price are below them.", kind="checks")
    else:
        say(project["id"], "I haven't got every check passing yet, so I'm not showing you a design that might fail. I'm continuing to work on it.", kind="checks")
        tries += 1
        capped = "COST CAP" in " ".join(AGENT.get("out") or [])
        if capped:
            # Never spend again on its own: stop and tell the person, so a human decides whether to pay for another attempt.
            say(project["id"], "I reached the spending limit I set for this design before every check passed, so I stopped instead of spending more. Nothing was charged to you for this attempt.")
        elif tries < 3:
            rest("POST", "jobs", json={"project_id": project["id"], "kind": "revise", "input": {"retry_of": job["id"], "tries": tries}})
        else:
            say(project["id"], "This one needs a person on our team to look at it. We'll message you here as soon as it passes every check.")

def handle(job):
    begin(job["id"])
    step("Picked up your request", 3)
    project = rest("GET", f"projects?id=eq.{job['project_id']}")[0]
    if job["kind"] == "concept": do_concept(job, project)
    elif job["kind"] == "build": do_build(job, project)
    else: do_build(job, project, revise=True)

def main():
    if not (SB and KEY): sys.exit("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.")
    once, drain = "--once" in sys.argv, "--drain" in sys.argv
    while True:
        jobs = rest("POST", "rpc/claim_job", json={})
        if not jobs:
            if once or drain: return
            time.sleep(3); continue
        job = jobs[0]
        try:
            handle(job)
            rest("PATCH", f"jobs?id=eq.{job['id']}", json={"status": "done", "finished_at": now()})
        except Exception as e:
            print("job failed", job["id"], e, flush=True)
            if int(job.get("attempts") or 1) < 3:   # a passing hiccup (network, provider busy): try again shortly
                rest("PATCH", f"jobs?id=eq.{job['id']}", json={"status": "queued", "output": {"error": str(e)[:2000]}})
                time.sleep(20)
            else:
                rest("PATCH", f"jobs?id=eq.{job['id']}", json={"status": "failed", "output": {"error": str(e)[:2000]}, "finished_at": now()})
                say(job["project_id"], "Something on our side stopped this step three times, so a person on the Fari team is taking it from here. "
                                       "You don't need to do anything; you'll see the next update in this conversation.")
        if once: return

if __name__ == "__main__":
    main()
