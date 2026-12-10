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
export ANTHROPIC_API_KEY=...                      # from console.anthropic.com
python agent.py "<idea>" runs/my-idea             # one product from scratch
python evals/run_evals.py 10 sunseeker            # repeatability: 10 cold runs
```

## Machine
Linux. Needs:
- python3 with build123d, gmsh, numpy, matplotlib and the anthropic package
- CalculiX (`ccx`)
- g++
- arduino-cli with the ESP32 core
- Blender, for renders only

## The number that decides what comes next
The pass rate of `evals/run_evals.py 10 sunseeker`, plus the minutes and model cost per run.
