"""Fari's engine on Modal: costs nothing while idle, billed per second while it designs.

How work reaches it:
  1. A new row in public.jobs makes Postgres POST to `kick` (see supabase/migrations/0005_engine_kick.sql).
  2. `kick` checks the queue and, if anything is waiting, starts `run` in the background.
  3. `run` boots the full engine image, works through every waiting job, saves the work folders, and exits.
  4. `sweep` does the same check every 10 minutes, in case a kick was ever missed.

Secrets: one Modal secret named "fari" with SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OPENAI_API_KEY (MOONSHOT_API_KEY only if a job is moved to Kimi).
Deploy:  modal deploy engine/modal_app.py   (GitHub Actions does this on every push to main)."""
import os
from pathlib import Path
import modal

ROOT = Path(__file__).resolve().parent.parent
app = modal.App("fari-engine")
secret = modal.Secret.from_name("fari")
work = modal.Volume.from_name("fari-work", create_if_missing=True)   # keeps each project's design folder for later revisions

engine_image = modal.Image.from_dockerfile(ROOT / "Dockerfile.worker", context_dir=ROOT).pip_install("fastapi[standard]")   # the play endpoint
light_image = modal.Image.debian_slim(python_version="3.12").pip_install("requests", "fastapi[standard]")

@app.function(image=engine_image, secrets=[secret], volumes={"/work": work},
              cpu=8.0, memory=16384, timeout=8 * 3600, max_containers=3,
              scaledown_window=600)   # stays warm 10 min after a job: the next design starts instantly, no idle cost beyond that
def run():
    import subprocess
    work.reload()
    try:
        subprocess.run(["python3", "/app/engine/worker.py", "--drain"], check=False,
                       env={**os.environ, "WORK_DIR": "/work"})
    finally:
        work.commit()

def queued() -> int:
    import requests
    sb, key = os.environ["SUPABASE_URL"].rstrip("/"), os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    r = requests.get(f"{sb}/rest/v1/jobs?status=eq.queued&select=id&limit=5",
                     headers={"apikey": key, "Authorization": f"Bearer {key}"}, timeout=20)
    r.raise_for_status()
    return len(r.json())

def start_if_needed() -> dict:
    n = queued()
    if n: run.spawn()
    return {"queued": n, "started": bool(n)}

@app.function(image=light_image, secrets=[secret])
@modal.fastapi_endpoint(method="POST")
def kick():
    # No token needed: anyone calling this can only make the engine look at the queue. With nothing queued it stops at once.
    return start_if_needed()

@app.function(image=light_image, secrets=[secret], schedule=modal.Period(minutes=10))
def sweep():
    print(start_if_needed())


# ---- Play: run the REAL Sunseeker firmware in its digital twin with settings chosen in the browser ----
_TWIN = "/tmp/sunseeker_twin"
def _twin():
    import subprocess
    if not os.path.exists(_TWIN):
        d = "/app/engine/products/sunseeker/twin"
        subprocess.run(f"g++ -O2 -std=c++17 -Imock -include mock/Arduino.h world.cpp ../firmware/*/*_main.cpp -o {_TWIN}", shell=True, cwd=d, check=True)
    return _TWIN

@app.function(image=engine_image, cpu=2.0, memory=2048, timeout=60, scaledown_window=600, max_containers=5)
@modal.fastapi_endpoint(method="GET")
def play(w: float = 1.0, h: float = 0.7, x: float = 0.3, y: float = 0.3, heading: float = 0.0,
         sx: float = 0.7, sy: float = 0.4, sr: float = 0.12, soil: float = 1200, batt: float = 100,
         wakes: int = 3, night: int = 0, cable: int = 0, seed: int = 1):
    import subprocess, json
    from fastapi import HTTPException
    c = lambda v, lo, hi: max(lo, min(hi, v))
    a = [c(w, .4, 2.0), c(h, .3, 1.2), c(x, .09, 1.9), c(y, .09, 1.1), c(heading, -720, 720), c(sx, 0, 2), c(sy, 0, 1.2),
         c(sr, .05, .4), c(soil, 200, 2000), c(batt, 0, 100), int(c(wakes, 1, 6)), int(night > 0), int(cable > 0), int(c(seed, 0, 99999))]
    a[2] = c(a[2], .1, a[0] - .1); a[3] = c(a[3], .1, a[1] - .1)       # the robot always starts on the desk
    r = subprocess.run([_twin(), "play", *map(str, a)], capture_output=True, text=True, timeout=45)
    if r.returncode: raise HTTPException(500, "simulation failed")
    return json.loads(r.stdout)
