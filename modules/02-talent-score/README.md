# Module 02: Talent Score Engine

**Owner:** AI / ML Staff Engineer  
**Status:** Design Ready  
**Dependencies:** `01-profile-engine` (Layer 1)

---

## Purpose
Calculates the 6-Axis AI Talent Score™ (Coding Quality 30%, System Architecture 20%, Problem Solving 20%, Commit Consistency 15%, Technical Leadership 10%, Cultural Alignment 5%).

---

## Component & File Mapping
- **Frontend Component:** Profile Metrics Bar in `src/components/CandidateHub.jsx`
- **Database Tables:** Computed columns on `candidate_profiles`
- **Key API Endpoints:** `GET /v1/talent-score/:candidateId`

---

## Inputs & Outputs
- **Input:** Unified Candidate Profile + GitHub Commit Logs + Code Sandbox Evaluation
- **Output:** Overall Score (e.g. 94/100) + 6 Sub-scores with explainability bullets
