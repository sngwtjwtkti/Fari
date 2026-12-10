# Fari

Describe any physical thing. Fari designs it, proves it works in simulation, and has it made.

| Folder | What it is |
|---|---|
| `web/` | The app people use (Next.js, TypeScript). Landing, sign-in, "Your things", and the workspace: conversation on the left, the design, 3D model, proof and price on the right. Live updates over Supabase Realtime. |
| `engine/` | The brain. `METHOD.md` holds the agents' instructions. `rules.py` holds the design rules, `run_gates.py` runs every check, and `agent.py` takes a brief to a design that passes every check. `worker.py` takes jobs from the database. `evals/` tests repeatability. |
| `supabase/migrations/` | Database: projects, messages, versions, jobs, parts, orders. Owner-only row security, private file storage. |

## How a project flows
1. The person describes an idea. A `projects` row and their first `messages` row are created, and a database trigger queues a `concept` job.
2. The worker writes the concept reply and the price range, then queues a `build` job.
3. The build runs `agent.py`. The design is accepted only when `run_gates.py` passes every gate. Files go to private storage and a `versions` row stores the proof.
4. Each new message from the person queues a `revise` job, and the cycle repeats.

## Run it
```
cd web && cp .env.example .env.local && npm install && npm run dev
SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… ANTHROPIC_API_KEY=… python engine/worker.py
python engine/tests/test_rules.py && python engine/run_gates.py engine/products/sunseeker --quick
```
The worker machine needs CalculiX, gmsh, build123d, g++, arduino-cli with the ESP32 core, and Blender. See `engine/README.md`.
