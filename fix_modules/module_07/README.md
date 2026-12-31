# Module 07 — TruGen AI Video Interview

**Status:** Complete ✅  
**Branch:** `feat/module-07-trugen-interview`  
**Agent:** `c73935c0-db64-4956-99d5-573d22054f95` @ `https://app.trugen.ai/agent/...`

---

## Folder Structure

```
fix_modules/module_07/
├── README.md                          ← this file
│
├── backend/
│   ├── trugen_routes.py               ← FastAPI router (drop into main.py)
│   ├── requirements.txt               ← Python dependencies
│   └── services/
│       ├── trugen_service.py          ← Two-agent Groq/Llama pipeline
│       └── interview_store.py         ← Supabase + in-memory persistence
│
├── config/
│   ├── trugen_agent.json              ← Agent ID, iframe permissions, integrity config
│   └── .env.example                   ← Required environment variables
│
└── db/
    └── schema.sql                     ← PostgreSQL/Supabase table definition
```

---

## How It Works

### Two-Agent Architecture
- **Interviewer Agent** — Groq/Llama conversational loop. Asks personalized questions using candidate's GitHub profile. 5–7 exchanges, mix of technical + behavioral.
- **Evaluator Agent** — Completely separate Groq/Llama call over the full transcript. No memory of the interview conversation. Scores strictly from transcript quality + behavioral signals.

### TruGen Widget (Primary)
The frontend embeds the TruGen agent via iframe:
```
https://app.trugen.ai/agent/c73935c0-db64-4956-99d5-573d22054f95
```
This handles the actual video conversation. The backend agents are the fallback/scoring layer.

### Screen Lock & Integrity
All enforced client-side in `TruGenInterview.jsx`:
- Auto-fullscreen on interview start (`requestFullscreen()`)
- Re-enters fullscreen if user exits (200ms delay)
- Blocks Escape key during interview
- Tab switch counter + warning overlay
- Focus loss detection
- `beforeunload` prompt
- All violations logged in `behavioral_signals.integrity_log`

### Privacy
- No raw video uploaded to backend
- All behavioral signals (gaze%, WPM, filler words) computed client-side via MediaPipe + Web Speech API
- Only derived numeric signals sent to `/api/trugen/evaluate`

---

## Backend Integration

### 1. Add to `main.py`
```python
from fix_modules.module_07.backend.trugen_routes import router as trugen_router
app.include_router(trugen_router)
```

Or copy the routes from `trugen_routes.py` directly into your existing `main.py`.

### 2. Add services to `backend/services/`
Copy:
- `backend/services/trugen_service.py`
- `backend/services/interview_store.py`

### 3. Set environment variables
```env
GROQ_API_KEY=gsk_...
GROQ_API_KEY_2=gsk_...    # optional fallback
SUPABASE_URL=https://...  # optional, falls back to in-memory
SUPABASE_ANON_KEY=...
```

### 4. Create DB table
Run `db/schema.sql` in your Supabase SQL editor.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/trugen/start` | Start session → returns `interview_id` + opening message |
| POST | `/api/trugen/message` | Send candidate reply → returns AI reply + `interview_complete` flag |
| POST | `/api/trugen/evaluate` | Run evaluator on full transcript → returns report + saves to DB |
| GET | `/api/trugen/interviews/{id}` | Fetch saved interview by ID |

---

## Frontend Component

The frontend is **not** in this folder. It lives at:
`src/components/TruGenInterview.jsx`

It has 3 phases:
1. `precheck` — System checks (camera, mic, browser, internet)
2. `interview` — Fullscreen TruGen iframe + integrity monitoring
3. `done` — Completion page with DB save + navigation buttons

---

## GitHub OAuth Fix

If you see "redirect_uri not associated" error:
1. Go to **GitHub → Settings → Developer settings → OAuth Apps**
2. Find your app → Edit
3. Set **Authorization callback URL** to: `http://localhost:5173/auth/github/callback`

---

## Required npm packages (frontend)
```bash
npm install lucide-react  # icons (likely already installed)
```
No additional npm packages needed for Module 7 specifically.
