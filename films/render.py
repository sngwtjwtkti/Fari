"""Render the Fari product films on Modal GPUs, one frame per container, then encode.

    modal run films/render.py --films levitate,ferro --samples 256
    modal run films/render.py --stills      # one frame of each, to check the look
"""
import os
import pathlib

import modal

app = modal.App("fari-films")
image = (
    modal.Image.debian_slim(python_version="3.13")
    .apt_install("libxrender1", "libxxf86vm1", "libxfixes3", "libxi6", "libxkbcommon0", "libsm6", "libgl1", "libegl1", "libgomp1", "libx11-6", "libxext6", "ffmpeg")
    .pip_install("bpy==5.3.1")
    .add_local_file(pathlib.Path(__file__).parent / "scenes.py", "/root/scenes.py")
)
FRAMES = 144


@app.function(image=image, gpu="L4", timeout=1500, max_containers=48, retries=1)
def frame(name: str, f: int, samples: int) -> tuple[int, bytes, str]:
    import sys
    sys.path.insert(0, "/root")
    import scenes
    out = f"/tmp/{name}_{f:04d}.png"
    dev = scenes.render_frame(name, f, out, samples, 100, gpu=True)
    return f, pathlib.Path(out).read_bytes(), dev


@app.function(image=image, timeout=1800, cpu=8)
def encode(name: str, frames: list[bytes]) -> dict[str, bytes]:
    import subprocess
    d = pathlib.Path(f"/tmp/{name}")
    d.mkdir(exist_ok=True)
    for i, b in enumerate(frames):
        (d / f"{i:04d}.png").write_bytes(b)
    mp4 = d / f"{name}.mp4"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", "24", "-i", str(d / "%04d.png"), "-c:v", "libx264", "-preset", "slow", "-crf", "21",
                    "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", str(mp4)], check=True)
    poster = d / f"{name}.webp"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(d / "0000.png"), "-quality", "82", str(poster)], check=True)
    return {f"{name}.mp4": mp4.read_bytes(), f"{name}.webp": poster.read_bytes()}


@app.local_entrypoint()
def main(films: str = "levitate,ferro,ring,clock", samples: int = 256, stills: bool = False):
    out = pathlib.Path(os.environ.get("FILMS_OUT", "web/public/films"))
    out.mkdir(parents=True, exist_ok=True)
    names = films.split(",")
    if stills:
        jobs = [(n, f, samples) for n in names for f in (10, 72, 130)]
        for (n, fr, _), (_, png, dev) in zip(jobs, frame.starmap(jobs)):
            (out / f"still_{n}_{fr}.png").write_bytes(png)
            print(n, fr, dev)
        return
    for n in names:
        results = sorted(frame.starmap([(n, f, samples) for f in range(FRAMES)]), key=lambda r: r[0])
        print(n, "rendered on", results[0][2])
        for fname, data in encode.remote(n, [r[1] for r in results]).items():
            (out / fname).write_bytes(data)
            print("wrote", fname, len(data) // 1024, "KB")
