# Module 05: Job Matching Engine

**Owner:** Lead Full-Stack Engineer  
**Status:** In Progress  
**Dependencies:** `01-profile-engine` (Layer 2)

---

## Purpose
Manages engineering job roles in India (₹ LPA), category filtering, search queries, and HNSW vector cosine candidate-job matching.

---

## Component & File Mapping
- **Frontend Component:** `src/components/MercorExploreView.jsx`
- **Database Tables:** `job_roles`
- **Key API Endpoints:** `GET /v1/jobs`, `GET /v1/jobs/:id`

---

## Inputs & Outputs
- **Input:** Search query, Category filter ('ML', 'Full Stack', 'DevOps'), Candidate Skill Vector
- **Output:** Ranked List of Engineering Roles with Match Percentages (e.g. 98.4%)
