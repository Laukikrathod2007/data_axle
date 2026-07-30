# DataAxle TalentIQ — Backend

FastAPI + SQLAlchemy backend for the TalentIQ platform. **Module 9 (AI PPT Analyzer &
Presentation Intelligence) is implemented.** Modules 1–8 and 10–12 are not built yet;
this doc explains the layout so they slot in without rework.

---

## 1. Setup

```bash
cd backend
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Behind a TLS-inspecting proxy, pip needs:
`--trusted-host pypi.org --trusted-host files.pythonhosted.org`

**LibreOffice is required** for PowerPoint decks (it renders `.pptx`/`.ppt` → PDF so the AI
can see layout and diagrams). Without it the module still runs, but PowerPoint falls back to
text-only analysis. Install: `winget install --id TheDocumentFoundation.LibreOffice --source winget`

Run:
```bash
# from repo root
backend\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000 --app-dir backend --reload
```
Interactive API docs: <http://localhost:8000/docs> · Health: `/health`

Frontend (separate terminal, repo root): `npm install` then `npm run dev`.
Vite proxies `/api` → `localhost:8000`, so no CORS setup is needed.

### Config (`.env` at repo root — gitignored)

| Key | Default | Notes |
|---|---|---|
| `GEMINI_API_KEY` | — | Required |
| `DATABASE_URL` | empty | Empty = local SQLite. Set the Supabase URL for Postgres; JSONB is used automatically |
| `GEMINI_MODEL` | `gemini-flash-latest` | Primary model |
| `GEMINI_FALLBACK_MODELS` | 6 models | Tried in order on 404/429/503 |
| `SOFFICE_PATH` | auto-detected | Only needed if LibreOffice is installed somewhere unusual |
| `CA_BUNDLE` / `SSL_VERIFY` | — | Only for TLS-inspecting proxies |

Tables are auto-created on startup (`init_db`). No migration tool yet — if you change a
model during development, delete `backend/talentiq.db` and restart.

---

## 2. Layout

```
app/
  core/      config, database (engine/session/Base), errors (shared error envelope)
  models/    SQLAlchemy tables
  schemas/   Pydantic request/response models + AI-output validation
  services/  business logic — the layer that does the work
  agents/    LLM agents, each exposing run(input) -> output
  prompts/   prompt text + response schemas, kept out of the service code
  routers/   HTTP endpoints only; no logic
```

**The one rule worth keeping:** deterministic work stays in Python, the LLM only does
semantic judgment. Scores, hashes, similarity math and weighted totals are all computed in
code so they're reproducible and auditable — the model never computes a final number.

All errors return the same envelope, so the frontend has one code path:
```json
{ "error": { "code": "gemini_rate_limited", "message": "...", "details": {} } }
```
Raise `ApiError("message", code="...", status_code=...)` from anywhere.

---

## 3. Module 9 — how it works

**Endpoints** (all under `/api/v1/pitch`):

| Method | Path | Purpose |
|---|---|---|
| POST | `/analyze` | Upload a deck and analyse it. Form fields: `file`, `submission_id`, `candidate_id`, `event_id`, `context_notes` |
| GET | `/analyses` | List analyses (filter by `submission_id` / `candidate_id` / `event_id`) |
| GET | `/analyses/{id}` | Full analysis |
| GET | `/submissions/{id}/latest` | **Module 11 reads this** for its Pitch Score term |
| POST | `/decks/{id}/reanalyze` | Re-score a stored deck without re-uploading |
| GET | `/decks`, `/decks/{id}` | Deck records |
| GET | `/decks/{id}/slides` | Per-slide extracted text (evidence / debugging) |
| GET | `/decks/{id}/plagiarism` | Live template-plagiarism audit (no AI cost) |
| GET | `/signals` | Trust signals this module published |
| GET | `/capabilities` | What this deployment can do — **check this before claiming visual analysis in UI** |

**Pipeline** (`services/pitch_analyzer.py` orchestrates):

1. **Extract** (`deck_extractor.py`) — SHA-256 hash, LibreOffice conversion, per-slide text,
   layout fingerprints. Deck row is committed *before* the AI call, so a 30s model call
   doesn't hold a write lock open.
2. **Evaluate** (`agents/presentation_evaluation_agent.py`) — one Gemini call with an enforced
   JSON response schema. Output is validated with Pydantic before anything consumes it.
   Seven axes scored against anchored rubrics (level 0–3 + evidence + slide refs), plus
   problem-solution drift, slide summaries and slide-numbered suggestions.
3. **Deterministic signals** — `genericness.py` (buzzword density, vague claims, quantified
   claims) and `template_plagiarism.py` (layout fingerprints + 5-word text shingles vs other
   submissions).
4. **Merge & persist** — `overall_score` is a weighted average computed in Python. Flags are
   tagged `source: ai | deterministic` and also written to the shared `fraud_signals` table.

**Tables:** `pitch_decks`, `pitch_analyses`, `fraud_signals`.

### `fraud_signals` is shared — please use it

Any module producing an integrity signal writes here; Module 10 aggregates it into the
Candidate Authenticity Score. Module 9 is the first writer:

```python
from app.services import fraud_signals

fraud_signals.record(
    db, module="module_6_skills", flags=flags, reference_id=<artifact_id>,
    candidate_id=..., submission_id=..., evidence={...},
)
```
Writes are keyed on `(module, reference_id)` and replace prior rows, so re-running a module
doesn't stack duplicates. Only `info`/`warning`/`critical` are stored — `ok` findings are
confirmations, not risks.

---

## 4. Testing it

Sample decks are in `samples/` (regenerate with
`backend\.venv\Scripts\python.exe samples\generate_samples.py`):

| File | Expect |
|---|---|
| `strong-deck-meditriage.pptx` | ~79/100, `drift: aligned`, genericness 0 |
| `weak-deck-synergyflow.pptx` | ~30/100, genericness ~71, buzzword + vague-claim flags |
| `strong-deck-meditriage.pdf` | ~79/100 — same deck, tests the native-PDF path |

```bash
curl -X POST http://localhost:8000/api/v1/pitch/analyze \
  -F "file=@samples/strong-deck-meditriage.pptx" \
  -F "submission_id=team-meditriage" -F "event_id=logic-loop-2026"
```

Uploading the `.pptx` and the `.pdf` under *different* submission IDs is a deliberate demo:
it's the same content twice, so the plagiarism audit correctly reports 100% / critical.

---

## 5. Known constraints

- **Gemini free tier: 20 requests per day, per model.** The quota is metered *per model*
  (`GenerateRequestsPerDayPerProjectPerModel`), which is why `GEMINI_FALLBACK_MODELS` lists
  six extras — that's ~140 analyses/day. When all are exhausted you get HTTP 429 with
  `gemini_rate_limited`. Budget your test runs; the deterministic endpoints
  (`/plagiarism`, `/slides`) cost nothing.
- **Scores vary a few points between runs** (temperature 0.2 on a thinking model). Anchored
  rubrics keep levels stable. Results are persisted, so demo from a stored analysis rather
  than re-running live.
- **Cross-format layout comparison is skipped.** PDF page fingerprints and PowerPoint shape
  fingerprints describe different things, so when schemes differ the audit uses text overlap
  only and reports `layout_confidence: "incomparable"`.
- **No authentication.** Fine for the hackathon, but `POST /analyze` accepts uploads from
  anyone who can reach the port. Don't expose it publicly as-is.
- **No AI-authorship detection**, by design — see the PRD's Responsible AI section. We report
  observable genericness instead. All trust output is an advisory risk signal, never a verdict.
