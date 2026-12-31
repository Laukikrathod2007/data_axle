-- Module 07 — TruGen AI Video Interview
-- Run this in your Supabase SQL editor or PostgreSQL instance
-- ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS interviews (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id            TEXT NOT NULL DEFAULT 'demo-user',
    job_id                  UUID REFERENCES job_roles(id) ON DELETE SET NULL,
    job_role                TEXT,
    transcript_json         JSONB DEFAULT '[]',
    behavioral_signals_json JSONB DEFAULT '{}',
    report_json             JSONB DEFAULT '{}',
    conducted_at            TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for fast candidate lookup
CREATE INDEX IF NOT EXISTS idx_interviews_candidate ON interviews(candidate_id);
CREATE INDEX IF NOT EXISTS idx_interviews_conducted ON interviews(conducted_at DESC);

-- ─────────────────────────────────────────────────────────────
-- behavioral_signals_json structure (reference)
-- {
--   "gaze_pct": 0-100,
--   "head_stability": 0-100,
--   "speech_pace_wpm": integer,
--   "filler_word_rate": float,
--   "answer_latency_ms": integer,
--   "words_spoken": integer,
--   "filler_count": integer,
--   "tab_switches": integer,
--   "session_duration_s": integer,
--   "integrity_log": [...],
--   "privacy_note": "Client-side proxies only. Raw video never uploaded or stored."
-- }
--
-- report_json structure (reference)
-- {
--   "confidence_score": 0-100,
--   "technical_rating": 0-100,
--   "communication_rating": 0-100,
--   "overall_score": 0-100,
--   "hiring_recommendation": "Strong Hire|Hire|Maybe|No Hire",
--   "strengths": [...],
--   "gaps": [...],
--   "technical_summary": "...",
--   "behavioral_summary": "...",
--   "communication_summary": "...",
--   "rubric_breakdown": {
--     "problem_solving": 0-100,
--     "system_design": 0-100,
--     "collaboration": 0-100,
--     "clarity": 0-100
--   },
--   "evaluated_at": "ISO timestamp",
--   "ai_model": "llama-3.3-70b-versatile"
-- }
-- ─────────────────────────────────────────────────────────────
