# Module 03: Resume Builder

**Owner:** Frontend Developer  
**Status:** Planned  
**Dependencies:** `01-profile-engine`, `02-talent-score` (Layer 2)

---

## Purpose
Generates high-converting, ATS-friendly PDF resumes from the candidate's verified profile data and AI talent sub-scores.

---

## Component & File Mapping
- **Frontend Component:** Resume Tab in `src/components/CandidateHub.jsx`
- **Database Tables:** Consumes `candidate_profiles`
- **Key API Endpoints:** `POST /v1/resume/generate-pdf`

---

## Inputs & Outputs
- **Input:** Unified Candidate Profile + Chosen Template Theme
- **Output:** Downloadable ATS Resume PDF
