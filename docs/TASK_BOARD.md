# TalentForge AI — Engineering Task Board

---

## 🟢 SPRINT 1: Database & Core Profile Engine (Priority: HIGH)

| Task ID | Module | Feature Task | Dependencies | Status | Effort | Owner |
|---|---|---|---|---|---|---|
| `TASK-101` | `01-profile-engine` | Setup Supabase / PostgreSQL database schema | None | ⏳ In Progress | 2 Days | DB Engineer |
| `TASK-102` | `01-profile-engine` | Implement Candidate Profile CRUD API endpoints | `TASK-101` | 📅 Todo | 3 Days | Backend Lead |
| `TASK-103` | `01-profile-engine` | Wire Resume PDF Upload to S3/Supabase Storage | `TASK-102` | 📅 Todo | 2 Days | Full Stack |
| `TASK-104` | `01-profile-engine` | Connect Profile Tab UI to API endpoints | `TASK-102` | 📅 Todo | 2 Days | Frontend Lead |

---

## 🟡 SPRINT 2: Code Execution & WebRTC Intake (Priority: HIGH)

| Task ID | Module | Feature Task | Dependencies | Status | Effort | Owner |
|---|---|---|---|---|---|---|
| `TASK-201` | `06-interview` | Connect Judge0 REST API endpoint to Sandbox IDE | `TASK-101` | 📅 Todo | 3 Days | Full Stack |
| `TASK-202` | `06-interview` | Connect LiveKit WebRTC server stream for video intake | `TASK-101` | 📅 Todo | 4 Days | Media Engineer |
| `TASK-203` | `07-fraudguard` | Implement server-side GitHub commit velocity fetcher | `TASK-101` | 📅 Todo | 3 Days | Backend Lead |

---

## 🔵 SPRINT 3: Recruiter Kanban & AI Matching (Priority: MEDIUM)

| Task ID | Module | Feature Task | Dependencies | Status | Effort | Owner |
|---|---|---|---|---|---|---|
| `TASK-301` | `05-job-matching` | Setup Pinecone Vector Index for HNSW Candidate Match | `TASK-102` | 📅 Todo | 4 Days | AI Lead |
| `TASK-302` | `08-recruiter` | Persist Kanban candidate status changes to DB | `TASK-101` | 📅 Todo | 2 Days | Full Stack |
| `TASK-303` | `09-hackathon` | Generate PDF offer letters from template | `TASK-302` | 📅 Todo | 2 Days | Full Stack |
