# Module 04: Career Guidance & Skill Gap Engine

**Owner:** AI Product Engineer  
**Status:** Planned  
**Dependencies:** `01-profile-engine`, `02-talent-score` (Layer 2)

---

## Purpose
Provides candidate skill gap career roadmaps by comparing current candidate profiles against high-paying target engineering roles in India.

---

## Component & File Mapping
- **Frontend Component:** Career Guidance UI Cards in `src/components/CandidateHub.jsx`
- **Database Tables:** Consumes `candidate_skills`, `job_roles`
- **Key API Endpoints:** `GET /v1/career-roadmap/:candidateId`

---

## Inputs & Outputs
- **Input:** Candidate Skill Vector + Target Role Category
- **Output:** Skill Gap Breakdown + Learning Recommendations
