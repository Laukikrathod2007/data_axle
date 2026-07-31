# TalentForge AI — Module Specifications & Boundaries

This document defines the 10 core modules in the `modules/` directory.

---

## Module Inventory

### `modules/01-profile-engine`
* **Purpose:** Manages candidate profile data, resume parsing, LinkedIn link validation, and skills extraction.
* **Dependencies:** None (Foundation Module)
* **Owned Tables:** `candidate_profiles`, `candidate_skills`
* **Frontend Component:** `src/components/CandidateHub.jsx`

### `modules/02-talent-score`
* **Purpose:** Calculates 6-axis AI Talent Score™ (Coding Quality, System Architecture, Problem Solving, Commit Consistency, Leadership, Culture).
* **Dependencies:** `01-profile-engine`
* **Owned Tables:** Derived fields on `candidate_profiles`
* **Frontend Component:** Included in profile metrics

### `modules/03-resume-builder`
* **Purpose:** Generates ATS-friendly PDF resumes based on the candidate's verified profile data.
* **Dependencies:** `01-profile-engine`, `02-talent-score`
* **Frontend Component:** Resume tab in `CandidateHub.jsx`

### `modules/04-career-guidance`
* **Purpose:** Provides candidate skill gap analysis and personalized learning roadmaps.
* **Dependencies:** `01-profile-engine`, `02-talent-score`
* **Frontend Component:** Skill gap UI cards

### `modules/05-job-matching`
* **Purpose:** Vector HNSW cosine match between candidate skill graphs and job role requirements in India (₹ LPA).
* **Dependencies:** `01-profile-engine`
* **Owned Tables:** `job_roles`
* **Frontend Component:** `src/components/MercorExploreView.jsx`

### `modules/06-interview`
* **Purpose:** WebRTC video recording and Judge0 Pytest code sandbox assessment.
* **Dependencies:** `01-profile-engine`, `05-job-matching`
* **Owned Tables:** `vetting_evaluations`
* **Frontend Component:** `src/components/TruGenInterview.jsx`

### `modules/07-fraudguard`
* **Purpose:** SHA-256 Merkle root validation, 90-day commit velocity tracking, and GPG signature verification.
* **Dependencies:** `01-profile-engine`
* **Owned Tables:** `fraud_forensics`
* **Frontend Component:** `src/components/FraudGuard.jsx`

### `modules/08-recruiter`
* **Purpose:** Candidate evaluation Kanban pipeline (Discovered ➔ Shortlisted ➔ Interviewed ➔ Hired).
* **Dependencies:** `01-profile-engine`, `05-job-matching`, `06-interview`, `07-fraudguard`
* **Owned Tables:** `applications`
* **Frontend Component:** `src/components/RecruiterStudio.jsx`

### `modules/09-hackathon`
* **Purpose:** Leaderboard, pull request velocity charts, campus heatmap, and 1-click offer letter generator.
* **Dependencies:** `08-recruiter`
* **Frontend Component:** `src/components/HackathonPipeline.jsx`

### `modules/10-analytics`
* **Purpose:** Executive hiring velocity metrics, DEI-blind scoring audits, and funnel analytics.
* **Dependencies:** `08-recruiter`, `09-hackathon`
* **Frontend Component:** Recruiter analytics views
