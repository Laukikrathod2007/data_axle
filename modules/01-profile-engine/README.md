# Module 01: Profile Engine

**Owner:** Lead Full-Stack Engineer  
**Status:** In Progress  
**Dependencies:** None (Foundation Layer 0)

---

## Purpose
Serves as the Single Source of Truth (SSOT) for candidate profiles. Parses PDF/DOCX resumes, validates LinkedIn & GitHub identity URLs, extracts skill lists, and generates the Unified Candidate Profile DTO consumed by all downstream AI modules.

---

## Component & File Mapping
- **Frontend Component:** `src/components/CandidateHub.jsx`
- **Database Tables:** `candidate_profiles`, `candidate_skills`
- **Key API Endpoints:** `GET /v1/profile/me`, `POST /v1/profile/resume`

---

## Inputs & Outputs
- **Input:** Raw Resume File (PDF/DOCX), User Form Fields (Name, Phone, LinkedIn)
- **Output:** Unified Candidate Profile Object (`candidate_profiles` + `candidate_skills`)
