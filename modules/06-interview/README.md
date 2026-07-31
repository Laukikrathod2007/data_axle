# Module 06: TruGen AI Video Interview & Code Sandbox

**Owner:** Media & Hardware API Specialist  
**Status:** Frontend Client Ready (Pending LiveKit/Judge0 API)  
**Dependencies:** `01-profile-engine`, `05-job-matching` (Layer 3)

---

## Purpose
Manages WebRTC camera/mic intake stream, real-time gaze tracking, audio volume telemetry, interactive transcript stepper, and live Judge0 Pytest code sandbox IDE.

---

## Component & File Mapping
- **Frontend Component:** `src/components/TruGenInterview.jsx`, `src/components/CodilitySandboxView.jsx`
- **Database Tables:** `vetting_evaluations`
- **Key API Endpoints:** `POST /v1/submissions/judge0`, `WSS /v1/trugen/realtime`

---

## Inputs & Outputs
- **Input:** WebRTC Stream, Candidate Code Snippet
- **Output:** Gaze Stability Score, Speech Confidence, Pytest Pass Rate, Time Complexity
