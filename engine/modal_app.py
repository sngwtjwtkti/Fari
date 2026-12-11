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

engine_image = modal.Image.from_dockerfile(ROOT / "Dockerfile.worker", context_dir=ROOT)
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
