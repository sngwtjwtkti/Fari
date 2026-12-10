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
export OPENAI_API_KEY=...                         # from platform.openai.com  (optional: MOONSHOT_API_KEY for Kimi)
python agent.py "<idea>" runs/my-idea             # one product from scratch
python evals/run_evals.py 10 sunseeker            # repeatability: 10 cold runs
```

## Models
Set in `models.py` as `provider:model`; each job can be overridden with an env var. `llm.py` talks to the providers.

| Job | Model | Price per M tokens (in / out) | Why |
|---|---|---|---|
| Concept replies (`FARI_MODEL_CHAT`) | OpenAI GPT-6.1 Terra | $1 / $5 | Short replies; half Sol's price |
| Design agent (`FARI_MODEL_BUILD`) | OpenAI GPT-6.1 Sol, effort high | $2 / $10, cached input $0.10 | Best long-task engineering result per dollar outside Anthropic; built-in web search for parts |
| Last attempt (`FARI_MODEL_RESCUE`) | Kimi K3.1 Pro (if `MOONSHOT_API_KEY` is set), otherwise GPT-6.1 Sol at max effort | $2 / $10 | Highest Terminal-Bench 4.0 score outside Anthropic; a different model family looks at the problem fresh |

`run.json` in each product folder records tokens (including cache reads and writes) and the real cost of the run.

## Where it runs: Modal (pay only while designing)
`engine/modal_app.py`. Idle costs nothing; while a design runs it is billed per second (4 cores, 8 GB).
A new job makes Postgres call the engine's `kick` address (`supabase/migrations/0005_engine_kick.sql`), which starts
the engine; it works through the queue, saves each project's folder to the `fari-work` volume, and shuts down.
A 10-minute `sweep` catches anything a kick missed.

One-time setup:
1. Modal account, then a secret named `fari` with `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, and optionally `MOONSHOT_API_KEY`.
2. A Modal API token, saved in GitHub as repository secrets `MODAL_TOKEN_ID` and `MODAL_TOKEN_SECRET`.
   Every push to main that touches the engine then deploys it (`.github/workflows/deploy-engine.yml`).
3. Store the kick address in the database: `private.settings` key `engine_kick_url`.

`deploy/` still has a one-command install for an ordinary always-on server, if that is ever cheaper at high volume.

## Machine
Linux. Needs:
- python3 with build123d, gmsh, numpy, matplotlib and the openai package
- CalculiX (`ccx`)
- g++
- arduino-cli with the ESP32 core
- Blender, for renders only

## The number that decides what comes next
The pass rate of `evals/run_evals.py 10 sunseeker`, plus the minutes and model cost per run.
