# Engine: brief → verified product

This is the core of the platform. It turns a written idea into a product folder that has passed every check, without a human steering.

| Piece | File | Status |
|---|---|---|
| Method: the agents' standing instructions | `METHOD.md` | done |
| Parts library: spec cards, every number sourced | `parts/library.json` | 14 parts from Sunseeker |
| Design rules: block bad designs before building | `rules.py` | 7 rules; catch every bug found while building Sunseeker (`tests/test_rules.py`: 8/8) |
| Gates: one command runs every check | `run_gates.py` | Sunseeker passes all 6 gates in ~4 min (quick mode) |
| Agent loop: brief in, accepted design out | `agent.py` | loop tested with a scripted model; first live run needs an API key |
| Repeatability evals: 5 hard briefs × N runs | `evals/` | ready; needs an API key |
| Reference design | `products/sunseeker/` | passes |

## Run it
```
python tests/test_rules.py                        # rules vs known bugs
python run_gates.py products/sunseeker --quick    # all gates on the reference design
export ANTHROPIC_API_KEY=...                      # from platform.claude.com
python agent.py "<idea>" runs/my-idea             # one product from scratch
python evals/run_evals.py 10 sunseeker            # repeatability: 10 cold runs
```

## Models
Set in `models.py`; each can be overridden with an env var.

| Job | Model | Why |
|---|---|---|
| Concept replies and short answers (`FARI_MODEL_CHAT`) | Claude Haiku 5.5, $0.10 / $0.50 per M tokens | Short JSON and plain replies; cheapest model that writes well |
| The design agent (`FARI_MODEL_BUILD`) | Claude Sonnet 5.5, $2 / $10 | Long tool-using engineering runs; caching makes most input cost $0.10 per M |
| Third and last attempt (`FARI_MODEL_RESCUE`) | Claude Opus 5.5, $4 / $20 | Used only when the build model fails the gates twice |

`run.json` in each product folder records tokens (including cache reads and writes) and the real cost of the run.

## Deploy the worker (Railway)
`Dockerfile.worker` and `railway.json` at the repo root build the worker with every tool it needs.
Set three variables on the Railway service: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`.

## Machine
Linux. Needs:
- python3 with build123d, gmsh, numpy, matplotlib and the anthropic package
- CalculiX (`ccx`)
- g++
- arduino-cli with the ESP32 core
- Blender, for renders only

## The number that decides what comes next
The pass rate of `evals/run_evals.py 10 sunseeker`, plus the minutes and model cost per run.
