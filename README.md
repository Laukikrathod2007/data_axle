<div align="center">

<br />

<img src="https://img.shields.io/badge/TalentForge-AI-6366f1?style=for-the-badge&logo=sparkles&logoColor=white" alt="TalentForge AI" />

# TalentForge AI — Engineering Workspace & Architecture

### Autonomous Talent Acquisition Operating System for India's Tech Ecosystem

**Production-grade modular architecture designed for parallel multi-developer engineering.**

<br />

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://data-axle.vercel.app)
[![GitHub](https://img.shields.io/badge/Source-GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Laukikrathod2007/data_axle)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)

<br />

![Build Status](https://img.shields.io/badge/Build-Passing-10b981?style=flat-square) ![Architecture](https://img.shields.io/badge/Architecture-Modular-6366f1?style=flat-square) ![Parallel Dev](https://img.shields.io/badge/Parallel%20Dev-Conflict--Free-f59e0b?style=flat-square)

</div>

---

## 📖 Welcome Teammates!

Welcome to the **TalentForge AI** repository (`data_axle`).

This repository is structured into **10 independent modules** and **master engineering specifications** in `docs/` so multiple developers and AI coding agents can work concurrently without merge conflicts or breaking the working UI shell.

---

## 📚 Master Engineering Specifications (`docs/`)

Before starting work on any feature, read the master documentation in the `docs/` directory:

| Document | Purpose |
|---|---|
| 📐 [**`docs/PROJECT_ARCHITECTURE.md`**](docs/PROJECT_ARCHITECTURE.md) | High-level monorepo architecture, Unified Profile Data Bus & dependency tree |
| 📋 [**`docs/ENGINEERING_PLAYBOOK.md`**](docs/ENGINEERING_PLAYBOOK.md) | **12-Step Definition of Done (DoD)** & conflict prevention matrix |
| 🗄️ [**`docs/DATABASE_SCHEMA.md`**](docs/DATABASE_SCHEMA.md) | PostgreSQL / Supabase SQL schema, table relationships, enums & module ownership |
| 🔌 [**`docs/API_SPEC.md`**](docs/API_SPEC.md) | REST JSON DTOs, endpoint contracts & WebSocket specifications |
| 🧩 [**`docs/MODULE_SPECIFICATIONS.md`**](docs/MODULE_SPECIFICATIONS.md) | Detailed specifications for all 10 feature modules |
| 🎯 [**`docs/TASK_BOARD.md`**](docs/TASK_BOARD.md) | Sprint 1, 2, and 3 tasks, priorities, effort estimates & dependencies |
| 🗺️ [**`docs/DEVELOPMENT_ROADMAP.md`**](docs/DEVELOPMENT_ROADMAP.md) | 5-Phase product roadmap from infrastructure to production deployment |
| 🔀 [**`docs/CONTRIBUTING.md`**](docs/CONTRIBUTING.md) | Git branch naming standards (`feature/XX-name`), PR rules & merge policy |
| 💻 [**`docs/CODE_STYLE_GUIDE.md`**](docs/CODE_STYLE_GUIDE.md) | React 19 standards, prop destructuring, CSS class usage & code formatting |
| 🎨 [**`docs/UI_DESIGN_SYSTEM.md`**](docs/UI_DESIGN_SYSTEM.md) | Color tokens, CSS button/card/input classes & responsive layout rules |

---

## 🗂️ Project Structure & Module Directory (`modules/`)

```
Data_Axle/
├── docs/                             # Master Engineering Specifications
│   ├── PROJECT_ARCHITECTURE.md       # Architecture & data bus spec
│   ├── ENGINEERING_PLAYBOOK.md       # Definition of Done & safety rules
│   ├── DATABASE_SCHEMA.md            # Database schema & migrations
│   ├── API_SPEC.md                   # REST DTOs & API endpoints
│   ├── MODULE_SPECIFICATIONS.md      # Feature module specifications
│   ├── TASK_BOARD.md                 # Sprint task board
│   ├── DEVELOPMENT_ROADMAP.md        # 5-phase product roadmap
│   ├── CONTRIBUTING.md               # Git branch naming & PR guidelines
│   ├── CODE_STYLE_GUIDE.md           # React 19 standards
│   └── UI_DESIGN_SYSTEM.md           # Color tokens & CSS utility classes
│
├── modules/                          # Independent Feature Modules
│   ├── 01-profile-engine/            # Unified Candidate Profile (Single Source of Truth)
│   ├── 02-talent-score/              # 6-Axis AI Talent Score™ Engine
│   ├── 03-resume-builder/            # ATS-Friendly Resume PDF Generator
│   ├── 04-career-guidance/           # Skill Gap & Career Roadmap Engine
│   ├── 05-job-matching/              # HNSW Vector Cosine Job Matcher
│   ├── 06-interview/                 # WebRTC Video Intake & Judge0 Code Sandbox
│   ├── 07-fraudguard/                # SHA-256 Merkle Root & Git Commit Forensics
│   ├── 08-recruiter/                 # Candidate Evaluation Kanban Pipeline
│   ├── 09-hackathon/                 # Hackathon Leaderboard & 1-Click Offer Generator
│   └── 10-analytics/                 # 5-Agent AI Swarm & Executive Analytics
│
├── src/                              # Production React 19 Frontend Shell
│   ├── App.jsx                       # View Router & Shell Context
│   ├── index.css                     # Custom CSS Design System & Utility Classes
│   ├── components/                   # UI Components
│   └── shared/                       # Shared UI Primitives
│
├── vercel.json                       # Vercel Deployment Configuration
├── README.md                         # This file
└── package.json                      # Dependencies & Scripts
```

---

## 🧱 The 10 Engineering Modules & Owners

Each module in `modules/` contains its own dedicated `README.md`:

| Module Directory | Purpose | Primary Component | Owned DB Tables |
|---|---|---|---|
| [`modules/01-profile-engine`](modules/01-profile-engine/README.md) | Single Source of Truth candidate profile & resume parser | `CandidateHub.jsx` | `candidate_profiles`, `candidate_skills` |
| [`modules/02-talent-score`](modules/02-talent-score/README.md) | 6-Axis AI Talent Score™ calculation | `CandidateHub.jsx` | Derived profile columns |
| [`modules/03-resume-builder`](modules/03-resume-builder/README.md) | ATS-friendly PDF resume generator | `CandidateHub.jsx` | Consumes profiles |
| [`modules/04-career-guidance`](modules/04-career-guidance/README.md) | Skill gap analysis & career roadmaps | `CandidateHub.jsx` | Consumes skills & jobs |
| [`modules/05-job-matching`](modules/05-job-matching/README.md) | Engineering job roles in India & vector match | `MercorExploreView.jsx` | `job_roles` |
| [`modules/06-interview`](modules/06-interview/README.md) | WebRTC video intake & Judge0 code sandbox | `TruGenInterview.jsx` | `vetting_evaluations` |
| [`modules/07-fraudguard`](modules/07-fraudguard/README.md) | SHA-256 Merkle root & commit forensics | `FraudGuard.jsx` | `fraud_forensics` |
| [`modules/08-recruiter`](modules/08-recruiter/README.md) | Candidate Kanban evaluation pipeline | `RecruiterStudio.jsx` | `applications`, `users` |
| [`modules/09-hackathon`](modules/09-hackathon/README.md) | Leaderboard, PR charts & 1-click offer generator | `HackathonPipeline.jsx` | Consumes applications |
| [`modules/10-analytics`](modules/10-analytics/README.md) | 5-Agent AI Swarm & executive analytics | `MultiAgentSwarm.jsx` | Consumes evaluations |

---

## ⚡ Quick Start for Developers

### 1. Clone & Install

```bash
# Clone the repository
git clone https://github.com/Laukikrathod2007/data_axle.git
cd data_axle

# Install dependencies
npm install

# Start the Vite development server
npm run dev
```

App opens at **`http://localhost:5173`**

### 2. Build Verification

```bash
# Always test build before submitting a Pull Request
npm run build
```

---

## 🔀 Git Workflow & Branch Safety

To prevent merge conflicts when multiple developers work simultaneously:

### 1. Branch Naming
- **Features:** `feature/01-profile-parser` or `feature/06-judge0-api`
- **Fixes:** `fix/mercor-apply-modal`
- **Chores:** `chore/bundle-splitting`

### 2. Pull Request Rules
- Target branch is always `main`.
- Must satisfy the **Definition of Done** in [`docs/ENGINEERING_PLAYBOOK.md`](docs/ENGINEERING_PLAYBOOK.md).
- `npm run build` must complete with **0 errors**.

### 3. File Conflict Warning
⚠️ **High Conflict Risk Files:** Exercise caution when modifying:
- `src/App.jsx` (Add view IDs inside `VIEWS` object only)
- `src/index.css` (Append new utility classes at bottom of file)
- `src/components/LeftSidebarRail.jsx`
- `src/components/Navbar.jsx`

Work within your assigned module in `modules/` or component in `src/components/`.

---

## 🎨 UI Design Tokens

When styling components, use the standard design system tokens defined in [`docs/UI_DESIGN_SYSTEM.md`](docs/UI_DESIGN_SYSTEM.md):

- **Background:** `#f8fafc` (`bg-[#f8fafc]`)
- **Headings:** `#0f172a` (`text-slate-900`)
- **Body Text:** `#64748b` (`text-slate-500`)
- **Primary Buttons:** `.btn-indigo` (Indigo `#6366f1`)
- **Secondary Buttons:** `.btn-slate` / `.btn-solid-white`
- **Cards:** `.card-light` or `bg-white border border-slate-200 rounded-2xl`
- **Inputs:** `.input-light`

---

## 🌐 Live Staging Deployment

The frontend shell is live and automatically deployed via Vercel:
👉 **[https://data-axle.vercel.app](https://data-axle.vercel.app)**

---

<div align="center">

*TalentForge AI — Modular Engineering Workspace*

</div>
