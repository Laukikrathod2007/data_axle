-- DataAxle TalentIQ — Database Schema
-- Run this in Supabase SQL Editor

-- Enable pgvector extension for vector similarity search (Module 5)
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. Profiles — Master Talent Identity (JSONB)
CREATE TABLE IF NOT EXISTS profiles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    profile_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    authenticity_score FLOAT DEFAULT 0,
    completeness_pct INT DEFAULT 0,
    sources_connected INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    is_public BOOLEAN DEFAULT false
);

-- 2. Profile Sources — raw per-source data (for attribution, debugging, auditing)
CREATE TABLE IF NOT EXISTS profile_sources (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    source_type TEXT NOT NULL CHECK (source_type IN ('resume', 'github', 'linkedin', 'certificate', 'hackathon', 'community', 'manual')),
    raw_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    extracted_skills TEXT[] DEFAULT '{}',
    file_hash TEXT,
    uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Talent Scores (Module 2 — prepared)
CREATE TABLE IF NOT EXISTS talent_scores (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    overall_score FLOAT DEFAULT 0,
    coding_ability FLOAT DEFAULT 0,
    project_quality FLOAT DEFAULT 0,
    leadership FLOAT DEFAULT 0,
    problem_solving FLOAT DEFAULT 0,
    innovation FLOAT DEFAULT 0,
    community_participation FLOAT DEFAULT 0,
    technical_consistency FLOAT DEFAULT 0,
    explanation_text TEXT,
    computed_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Fraud Signals (Module 10 — prepared)
CREATE TABLE IF NOT EXISTS fraud_signals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    signal_type TEXT NOT NULL,
    severity TEXT CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    description TEXT,
    source_module TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Certificates
CREATE TABLE IF NOT EXISTS certificate_verifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    issuer TEXT NOT NULL,
    title TEXT NOT NULL,
    credential_id TEXT,
    sha256_hash TEXT,
    verified BOOLEAN DEFAULT false,
    verified_at TIMESTAMPTZ
);

-- 6. Generated Documents (Module 3 — prepared)
CREATE TABLE IF NOT EXISTS generated_documents (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    doc_type TEXT CHECK (doc_type IN ('resume', 'cover_letter', 'portfolio', 'optimized_resume')),
    content TEXT,
    job_id UUID,
    generated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Job Matches (Module 5 — prepared)
CREATE TABLE IF NOT EXISTS job_matches (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    job_id UUID,
    profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    match_pct FLOAT DEFAULT 0,
    skill_similarity FLOAT DEFAULT 0,
    project_relevance FLOAT DEFAULT 0,
    cultural_fit_notes TEXT,
    embedding VECTOR(384),
    computed_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Pipeline Status (Recruiter Studio — prepared)
CREATE TABLE IF NOT EXISTS pipeline_status (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    candidate_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    job_id UUID,
    stage TEXT CHECK (stage IN ('applied','shortlisted','interview_scheduled','interviewed','offer','hired','rejected')),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    changed_by UUID REFERENCES auth.users(id)
);

-- Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE talent_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE fraud_signals ENABLE ROW LEVEL SECURITY;

-- Users can read/write their own profiles
CREATE POLICY "Users can manage own profile"
    ON profiles FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can manage own sources"
    ON profile_sources FOR ALL
    USING (profile_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

CREATE POLICY "Users can read own talent scores"
    ON talent_scores FOR SELECT
    USING (profile_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

CREATE POLICY "Users can read own fraud signals"
    ON fraud_signals FOR SELECT
    USING (profile_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

-- Recruiters can read public profiles (for discovery)
CREATE POLICY "Anyone can read public profiles"
    ON profiles FOR SELECT
    USING (is_public = true);

-- 9. TruGen Interviews (Module 7)
CREATE TABLE IF NOT EXISTS interviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id TEXT NOT NULL DEFAULT 'demo-user',
    job_id UUID,
    transcript_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    behavioral_signals_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    report_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    conducted_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_interviews_candidate ON interviews(candidate_id);
CREATE INDEX IF NOT EXISTS idx_interviews_conducted ON interviews(conducted_at DESC);

ALTER TABLE interviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all interview access for demo"
    ON interviews FOR ALL
    USING (true)
    WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_profiles_user ON profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_updated ON profiles(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_sources_profile ON profile_sources(profile_id);
CREATE INDEX IF NOT EXISTS idx_fraud_profile ON fraud_signals(profile_id);
CREATE INDEX IF NOT EXISTS idx_talent_profile ON talent_scores(profile_id);
CREATE INDEX IF NOT EXISTS idx_job_matches_embedding ON job_matches USING ivfflat (embedding vector_cosine_ops);
