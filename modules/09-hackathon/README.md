# Module 09: Hackathon-to-Hiring Pipeline

**Owner:** Full-Stack Engineer  
**Status:** In Progress  
**Dependencies:** `08-recruiter` (Layer 4)

---

## Purpose
Manages hackathon team leaderboards, pull request contribution charts, campus heatmaps, and 1-click offer letter generation with predicted market salary packages in INR (₹ LPA).

---

## Component & File Mapping
- **Frontend Component:** `src/components/HackathonPipeline.jsx`
- **Database Tables:** Consumes `applications`, `job_roles`
- **Key API Endpoints:** `GET /v1/hackathon/leaderboard`, `POST /v1/offers/generate`

---

## Inputs & Outputs
- **Input:** Selected Top Candidate from Leaderboard
- **Output:** Formatted Offer Letter with INR Package (e.g. ₹32 LPA) ready to copy/download
