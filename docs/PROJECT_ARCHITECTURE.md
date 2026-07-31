# TalentForge AI — Project Architecture & System Design

**Version:** 2.0.0  
**Role:** Principal Software Architect Specification  
**Status:** Approved Architectural Standard

---

## 1. System Vision & Single Source of Truth

TalentForge AI is built around a single, canonical domain entity: **The Unified Candidate Profile**.

```
                           ┌───────────────────────────────┐
                           │      CANDIDATE INPUTS         │
                           │  - Resume (PDF/DOCX)          │
                           │  - GitHub Commit Forensics    │
                           │  - LinkedIn Profile URL       │
                           │  - Code Sandbox Assessments   │
                           │  - TruGen AI Video Telemetry  │
                           └───────────────┬───────────────┘
                                           │
                                           ▼
                           ┌───────────────────────────────┐
                           │    UNIFIED CANDIDATE PROFILE  │
                           │     (Single Source of Truth)  │
                           └───────────────┬───────────────┘
                                           │
         ┌─────────────────────────────────┼─────────────────────────────────┐
         │                                 │                                 │
         ▼                                 ▼                                 ▼
┌─────────────────┐               ┌─────────────────┐               ┌─────────────────┐
│  Talent Score   │               │   Job Matching  │               │    Recruiter    │
│    Engine       │               │     Engine      │               │    Kanban       │
└─────────────────┘               └─────────────────┘               └─────────────────┘
```

All downstream AI modules (Talent Score, Career Guidance, Resume Builder, Job Matching, Recruiter Dashboard, Fraud Guard) consume data exclusively from the **Unified Candidate Profile Data Bus**. No module parses raw input independently.

---

## 2. Monorepo / Modular Architecture Map

```
Data_Axle/
├── docs/                      # Master Engineering Documentation (Source of Truth)
│   ├── PROJECT_ARCHITECTURE.md
│   ├── ENGINEERING_PLAYBOOK.md
│   ├── DATABASE_SCHEMA.md
│   ├── API_SPEC.md
│   ├── MODULE_SPECIFICATIONS.md
│   ├── TASK_BOARD.md
│   ├── DEVELOPMENT_ROADMAP.md
│   ├── CONTRIBUTING.md
│   ├── CODE_STYLE_GUIDE.md
│   └── UI_DESIGN_SYSTEM.md
│
├── modules/                   # Independent Feature Modules (Parallel Dev Boundaries)
│   ├── 01-profile-engine/     # Unified Candidate Profile & Resume Parser
│   ├── 02-talent-score/       # 6-Axis AI Talent Score™ Calculation
│   ├── 03-resume-builder/     # Automated ATS Resume Generator
│   ├── 04-career-guidance/    # Skill Gap & Career Roadmap Engine
│   ├── 05-job-matching/       # HNSW Vector Cosine Skill Matcher
│   ├── 06-interview/          # TruGen WebRTC Video & Judge0 Pytest Sandbox
│   ├── 07-fraudguard/         # SHA-256 Merkle Root & Git Commit Forensics
│   ├── 08-recruiter/          # Kanban Pipeline & Candidate Evaluation Studio
│   ├── 09-hackathon/          # Leaderboard, PR Velocity & Offer Generator
│   └── 10-analytics/          # Enterprise Hiring Velocity Analytics
│
├── src/                       # Production React 19 Frontend Shell
│   ├── App.jsx                # View Router & Shell Context
│   ├── index.css              # Custom CSS Utility System & Theme Tokens
│   ├── components/            # UI Components
│   └── shared/                # Core Shared Primitives & Utilities
│
├── vercel.json                # Vercel Deployment Configuration
└── package.json               # Dependencies & Build Scripts
```

---

## 3. High-Level Dependency Graph

```
[01-profile-engine] ───► [02-talent-score] ───► [03-resume-builder]
       │                         │                     │
       ▼                         ▼                     ▼
[07-fraudguard]     ───► [05-job-matching] ───► [04-career-guidance]
       │                         │
       ▼                         ▼
[06-interview]      ───► [08-recruiter]    ───► [09-hackathon] ───► [10-analytics]
```

### Module Layer Hierarchy
1. **Layer 0 (Foundation):** `01-profile-engine`
2. **Layer 1 (Core AI Evaluation):** `02-talent-score`, `07-fraudguard`
3. **Layer 2 (Candidate Tools):** `03-resume-builder`, `04-career-guidance`, `05-job-matching`
4. **Layer 3 (Intake & Assessment):** `06-interview`
5. **Layer 4 (Recruiter & Enterprise):** `08-recruiter`, `09-hackathon`
6. **Layer 5 (Reporting & Intelligence):** `10-analytics`

---

## 4. Communication & Data Bus Protocol

1. **Client-Side Event Bus:** Shared React Context (`ShellContext`) tracks active user state, role mode (`applicant` vs `recruiter`), and selected view.
2. **API Data Transfer Objects (DTOs):** Strict JSON schema validation across all module endpoints.
3. **Realtime WebRTC/WebSocket Bus:** Low-latency WebRTC streams for video media, and WebSockets for AI voice and live agent swarm updates.
