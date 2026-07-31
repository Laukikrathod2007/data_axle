# TalentForge AI — Production Database Schema & Migration Spec

**Database Engine:** PostgreSQL 16+ / Supabase  
**ORM Support:** Prisma / Drizzle ORM  
**Owner:** Database Infrastructure Lead

---

## 1. Entity Relationship Overview

```
[ users ] ───1:1───► [ candidate_profiles ] ───1:N───► [ applications ]
    │                      │                                   │
    │ 1:1                  │ 1:N                               │ 1:N
    ▼                      ▼                                   ▼
[ recruiter_profiles ] [ candidate_skills ]           [ vetting_evaluations ]
                                                               │
                                                               │ 1:1
                                                               ▼
                                                      [ fraud_forensics ]
```

---

## 2. Table Specifications

### 2.1 Core Identity & User Engine

```sql
CREATE TYPE user_role AS ENUM ('applicant', 'recruiter', 'admin');

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    role user_role DEFAULT 'applicant',
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
```

### 2.2 Unified Candidate Profile Engine (`01-profile-engine`)

```sql
CREATE TABLE candidate_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    legal_name VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    linkedin_url TEXT,
    github_url TEXT,
    portfolio_url TEXT,
    bio TEXT,
    resume_file_url TEXT,
    resume_sha256 VARCHAR(64),
    talent_score INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE candidate_skills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id UUID REFERENCES candidate_profiles(id) ON DELETE CASCADE,
    skill_name VARCHAR(100) NOT NULL,
    proficiency_level VARCHAR(50), -- 'Beginner', 'Intermediate', 'Expert'
    verified_by_assessment BOOLEAN DEFAULT FALSE,
    UNIQUE(candidate_id, skill_name)
);
```

### 2.3 Job Marketplace & Matching (`05-job-matching`)

```sql
CREATE TABLE job_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recruiter_id UUID REFERENCES users(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    company VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    salary_package_inr VARCHAR(100) NOT NULL, -- e.g. "₹32,00,000 / yr (₹32 LPA)"
    salary_num_lpa NUMERIC(5,2) NOT NULL,      -- e.g. 32.00
    location VARCHAR(255) NOT NULL,
    work_mode VARCHAR(50) NOT NULL,            -- 'Remote', 'Hybrid', 'Onsite'
    experience_req VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    required_skills TEXT[] NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_job_roles_cat ON job_roles(category);
CREATE INDEX idx_job_roles_active ON job_roles(is_active);
```

### 2.4 Applications & Vetting Pipeline (`06-interview`, `07-fraudguard`, `08-recruiter`)

```sql
CREATE TYPE application_status AS ENUM (
    'Submitted', 'Identity Screen', 'Video Intake', 'Code Assessed', 'Interview Scheduled', 'Offered', 'Rejected'
);

CREATE TABLE applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id UUID REFERENCES candidate_profiles(id) ON DELETE CASCADE,
    job_id UUID REFERENCES job_roles(id) ON DELETE CASCADE,
    status application_status DEFAULT 'Submitted',
    sha256_receipt VARCHAR(64) UNIQUE NOT NULL,
    current_stage_idx INT DEFAULT 1,
    applied_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(candidate_id, job_id)
);

CREATE TABLE vetting_evaluations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID UNIQUE REFERENCES applications(id) ON DELETE CASCADE,
    gaze_stability_score NUMERIC(5,2),
    speech_confidence_score NUMERIC(5,2),
    pytest_passed_tests INT,
    pytest_total_tests INT,
    execution_time_seconds NUMERIC(6,4),
    time_complexity VARCHAR(50),
    match_precision_score NUMERIC(5,2),
    swarm_consensus_score INT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE fraud_forensics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID UNIQUE REFERENCES applications(id) ON DELETE CASCADE,
    github_authenticity_score NUMERIC(5,2) DEFAULT 98.4,
    commit_velocity_flag BOOLEAN DEFAULT FALSE, -- True if 10k lines dumped in < 60s
    gpg_signature_verified BOOLEAN DEFAULT TRUE,
    code_plagiarism_pct NUMERIC(5,2) DEFAULT 0.0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

---

## 3. Module Ownership Mapping

| Module Folder | Owned Tables |
|---|---|
| `01-profile-engine` | `candidate_profiles`, `candidate_skills` |
| `02-talent-score` | Computes derived metrics on `candidate_profiles` |
| `05-job-matching` | `job_roles` |
| `06-interview` | `vetting_evaluations` |
| `07-fraudguard` | `fraud_forensics` |
| `08-recruiter` | `applications`, `users` |
