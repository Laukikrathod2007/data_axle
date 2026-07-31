# Module 08: Recruiter Studio & Pipeline Kanban

**Owner:** Lead Full-Stack Engineer  
**Status:** In Progress  
**Dependencies:** `01-profile-engine`, `05-job-matching`, `06-interview`, `07-fraudguard` (Layer 4)

---

## Purpose
Provides recruiters with candidate discovery, search, match cards, and a 4-column candidate Kanban evaluation pipeline (Discovered ➔ Shortlisted ➔ Interviewed ➔ Hired).

---

## Component & File Mapping
- **Frontend Component:** `src/components/RecruiterStudio.jsx`
- **Database Tables:** `applications`, `users`
- **Key API Endpoints:** `GET /v1/recruiter/pipeline`, `PATCH /v1/applications/:id/status`

---

## Inputs & Outputs
- **Input:** Recruiter Search Filters, Candidate Stage Drag Events
- **Output:** Updated Candidate Stage Status + Persisted Application Pipeline
