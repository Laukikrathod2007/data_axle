# DataAxle TalentIQ (formerly TalentForge AI)
### Next-Generation AI Talent Intelligence, Identity Resolution & Recruitment Ecosystem
**Prepared for:** Logic Loop Hackathon — organized by Data Axle
**Team:** Midnight Ciphers · JSPM RSCOE, Pune
**Theme:** AI-Powered Talent Discovery, Verification & Recruitment Ecosystem

---

## Table of Contents
1. Executive Summary
2. Problem Statement
3. Our Solution & Vision
4. Benchmark & Improvement Framework
5. System Architecture Overview
6. Technology Stack Summary
7. Module 1 — AI-Based Profile Generation (Data Axle Identity Resolution)
8. Module 2 — AI Talent Score™
9. Module 3 — AI Resume & Portfolio Builder
10. Module 4 — AI Career Guidance System
11. Module 5 — AI Job Matching Engine (HNSW Vector Search)
12. Module 6 — AI Skill Verification Engine
13. Module 7 — TruGen AI Video Interview Agent
14. Module 8 — Team Contribution Analytics
15. Module 9 — AI PPT Analyzer & Presentation Intelligence
16. Module 10 — Data Axle Trust & Git-Forensics Fraud Guard
17. Module 11 — Hackathon-to-Hiring Pipeline
18. Module 12 — Hiring Analytics Dashboard
19. Candidate Dashboard
20. Recruiter Dashboard
21. Bonus Features
22. Cross-Module Data Reuse Map
23. Data Model Summary
24. Responsible AI & Ethics Notes
25. Suggested Execution Plan (7-Day Build)

---

## 1. Executive Summary

DataAxle TalentIQ is an AI-native talent intelligence and recruitment ecosystem that replaces resume/keyword-based hiring with verified, evidence-backed candidate profiles. The platform fuses resumes, GitHub activity, certifications, hackathon performance, and community contributions into a single trusted **Master Talent Identity**, scores candidates on real ability rather than self-reported claims, verifies skills through live assessments and AI-conducted interviews, and connects recruiters directly to proven talent — including a dedicated pipeline from hackathon performance straight into hiring and outreach.

The system is built around one architectural principle repeated in every module: computation is split between **deterministic, data-driven scoring** (fast, explainable, free) and **LLM-based semantic reasoning** (used only where human-like judgment is genuinely required). The same underlying signals — GitHub data, vector embeddings, cryptographic verification, and a reusable "consistency-checking" pattern — are reused across profile generation, scoring, verification, fraud detection, and analytics, so the platform functions as one connected pipeline rather than a set of disconnected features.

Since the original PRD, the MVP build added four concrete upgrades: indexed **HNSW vector search** (`pgvector`) replacing flat embedding comparison, **Git-Forensics commit-velocity fraud detection**, **cryptographic certificate/commit verification** (SHA-256 + GPG/SSH), and a **1-click AI offer generator** closing the hackathon-to-hiring loop. These are implementation upgrades to existing modules, not scope changes — the platform's 12-module structure is unchanged.

## 2. Problem Statement

Traditional recruitment relies on resumes and keyword matching, which fails to identify genuinely skilled candidates and creates heavy manual screening overhead for recruiters. Meanwhile, thousands of developers generate real, verifiable proof of skill — hackathon wins, open-source contributions, GitHub activity, project builds — that never reaches recruiters because there is no system to collect, verify, and surface it.

**For Candidates:** Resumes cannot showcase real ability; genuine skill and community contribution go unseen; there is no unified, trusted digital identity for technical talent.

**For Recruiters:** Screening is slow and manual; claims cannot be verified; strong candidates who lack polished resumes remain invisible; hiring quality suffers from resume-only signals; existing tools (LinkedIn, Eightfold, HackerRank) each solve one slice of the problem but none unify identity, verification, and hiring into one evidence chain.

The hackathon brief calls for a unified ecosystem connecting candidates, recruiters, hackathon organizers, and developer communities into one verified hiring pipeline — covering profile generation, talent scoring, resume/portfolio building, career guidance, job matching, skill verification, AI interviews, team contribution analysis, pitch-deck intelligence, fraud prevention, hackathon-to-hiring pipelines, and hiring analytics.

## 3. Our Solution & Vision

DataAxle TalentIQ directly answers the brief with a single-profile, multi-source data fusion engine (Module 1, powered by **Data Axle Identity Resolution**) that becomes the foundation for every other feature — a Talent Score that is transparent and explainable rather than a black-box number (Module 2), AI-generated resumes/portfolios reusing the same profile data (Module 3), career guidance grounded in real job-market data (Module 4), a hybrid HNSW-vector + LLM job matching engine (Module 5), genuine skill verification via code execution and rubric-based AI judging (Module 6), a privacy-respecting **TruGen** video interview agent (Module 7), team contribution analytics separating real contributors from passengers (Module 8), a multimodal pitch-deck analyzer (Module 9), a **Git-Forensics** fraud-detection layer that aggregates signals already produced elsewhere (Module 10), a hackathon-to-hiring pipeline that turns competition results directly into recruiter shortlists and offers (Module 11), and a hiring analytics layer that closes the loop for recruiters (Module 12).

**Vision:** an AI-native talent infrastructure where hiring decisions are grounded in verified skills and real contributions — not resumes alone — while remaining transparent, explainable, cryptographically defensible, and honest about the limits of what AI can reliably detect.

## 4. Benchmark & Improvement Framework

For every module, DataAxle TalentIQ benchmarks the current market leader, identifies its core limitation, and states the concrete upgrade delivered:

| Module | Industry Benchmark | Existing Limitation | DataAxle TalentIQ Improvement |
|---|---|---|---|
| Profile & Scoring | Mercor / Turing.com | Self-reported text claims; black-box score with no context | Data Axle Identity Resolution + Anchored Rubric AI Talent Score™ — 7-axis breakdown with an Explainability Card |
| Recruiter Search | Eightfold.ai / LinkedIn | Keyword matching misses skilled builders; slow queries | Natural Language AI Copilot + HNSW Cosine Vector Search (`pgvector`) over 384-dim embeddings |
| Technical Assessment | HackerRank + HireVue | Isolated algorithm tests; HireVue's emotion-detection risk | TruGen AI Video Interview + Judge0 sandbox + EU AI Act–compliant objective proxies only |
| Pitch Deck Intelligence | Manual human review | Slow; text summarizers ignore visual slide layout | Multimodal Gemini Vision problem-solution drift detector reading text, layout, and diagrams together |
| Fraud & Verification | Basic AI text detectors | High false positives; can't detect bought/cloned repos | Git-Forensics commit-velocity analysis + SHA-256 certificate hashing + GPG/SSH signature verification |
| Hackathon Pipeline | Devpost / Unstop | Static leaderboards; winners invisible after the event | Bidding-style recruiter access + team PR analytics + 1-click AI offer generator |

*Note: candidate matching mathematically expressed as* `similarity = cos(θ) = (A·B) / (‖A‖ ‖B‖)` *over 384-dimensional embeddings from `all-MiniLM-L6-v2`.*

## 5. System Architecture Overview

### 5.1 High-Level Flow (Input → Process → Output)
- **Step 1 — Input:** Candidate connects resume, LinkedIn PDF export, GitHub OAuth, certificates, hackathon submissions, community handles. Recruiter posts a job description. Organizer creates a hackathon event.
- **Step 2 — Ingestion:** Per-source parsers extract structured data — resume/LinkedIn-PDF parsing (Gemini native PDF understanding), GitHub GraphQL pull, certificate vision extraction (Gemini vision), community API calls.
- **Step 3 — Fusion & Processing:** The Profile Fusion Agent (LLM) merges all sources into one Unified Talent Profile (Master Identity) JSON, resolving conflicts and flagging inconsistencies. Downstream engines consume this profile: Talent Score, Skill Verification, Job Matching, Career Guidance, Fraud Signal Aggregator.
- **Step 4 — Intelligence Layer:** Hybrid scoring throughout — deterministic Python for objective signals (commit frequency, repo counts, HNSW vector similarity, commit-velocity math) + LLM calls (Groq/Llama, Gemini) for semantic judgment (project quality, innovation, cultural fit, pitch-deck evaluation), always via anchored rubrics for consistency.
- **Step 5 — Output:** Candidate Dashboard and Recruiter Studio both render live from the same underlying data — no duplicate computation.

### 5.2 Core Components

| Component | Responsibility | Key Technologies |
|---|---|---|
| Frontend | Candidate & recruiter dashboards, portfolio pages, interview UI, kanban, maps, charts | React, Tailwind CSS, Recharts, Lucide Icons, Leaflet.js, Monaco Editor, MediaPipe, Web Speech API |
| Backend / API | REST API, business logic, agent orchestration | Python (FastAPI) |
| AI / Agent Layer | LLM reasoning agents (fusion, scoring, verification, interview, fraud, PPT analysis, copilot) | Groq API (Llama 3.3 70B); Google Gemini (1.5 Flash) for native multimodal understanding |
| Embeddings & Vector Search | Skill similarity, job matching, duplicate/plagiarism detection | sentence-transformers (`all-MiniLM-L6-v2`) + **`pgvector` HNSW index** for indexed cosine search at scale |
| Code Execution Sandbox | Coding assessment execution & validation | Judge0 API (self-hostable / free tier) |
| Fraud/Integrity Layer | Commit forensics, cryptographic verification | Git commit-timestamp analysis, SHA-256 hashing, GPG/SSH signature validation |
| Database | Primary structured + vector data store | PostgreSQL via Supabase (Auth + Storage + `pgvector`) |
| External Data | Real verifiable candidate signal | GitHub REST/GraphQL API, Stack Overflow API |
| Hosting / Dev Tools | Version control, deployment | GitHub, Vercel/Render |

### 5.3 Architecture Diagram (textual)
```
Candidate/Recruiter (React) ⇄ FastAPI Backend ⇄ Agent Layer (Groq/Gemini LLM Agents) ⇄ PostgreSQL + pgvector (Supabase)
Agent Layer also calls: GitHub API, Judge0 API, sentence-transformers (local → pgvector HNSW), Stack Overflow API, Git-Forensics module
All agents read/write through the Unified Talent Profile and shared signal tables (fraud_signals, talent_scores, job_matches) —
no module computes in isolation.
```

## 6. Technology Stack Summary

| Layer | Technology | Why |
|---|---|---|
| Frontend | React + Tailwind CSS, Lucide Icons | Fast, distinctive dashboard development |
| Charts / Visuals | Recharts, Chart.js | Analytics, funnels, radar charts, trend graphs |
| Maps | Leaflet.js + OpenStreetMap | Free, no API key, powers Geo-Talent Heatmap |
| Code Editor | Monaco Editor | In-browser coding assessments |
| Video/Behavioral Signals | MediaPipe Face Mesh, Web Speech API | Client-side, free, privacy-preserving |
| Backend | Python (FastAPI) | Best ecosystem for AI glue code, async, fast to build |
| Database | PostgreSQL (Supabase) + `pgvector` | Free tier, built-in Auth + Storage, JSONB profiles, HNSW indexed vector search |
| LLM (text reasoning) | Groq API — Llama 3.3 70B | Free tier, sub-500ms inference for scoring/interview/copilot agents |
| LLM (multimodal) | Google Gemini 1.5 Flash | Native PDF/image/PPT understanding for resumes, certificates, pitch decks |
| Embeddings | sentence-transformers (MiniLM-L6-v2) | Free, local, 384-dim vectors — core of matching & fraud detection |
| Code Execution | Judge0 API | Free/self-hostable sandbox |
| Fraud Forensics | Git commit metadata, SHA-256, GPG/SSH | Cryptographically defensible authenticity checks at zero API cost |
| External Data | GitHub GraphQL/REST API, Stack Overflow API | Real, verifiable candidate signal at zero cost |

---

## 7. Module 1 — AI-Based Profile Generation (Data Axle Identity Resolution)

**Core Features Required:** Resume data, LinkedIn information, certifications, hackathon participation, GitHub contributions, open-source activities, community contributions.

**Solution & Innovation Approach**
The real challenge is not collecting data from many sources — it is fusing heterogeneous data (unstructured resume text, structured GitHub JSON, semi-structured certificates) into one coherent identity without manual editing. **Data Axle Identity Resolution** names this fusion layer explicitly as a branded capability: a second LLM pass merges all extracted fragments into one structured Master Talent Identity, resolving conflicts (e.g., resume claims "3 years React experience" but GitHub activity only spans 8 months → flagged discrepancy), cross-validating claims (e.g., "led a team of 5" checked against repo-admin/PR-review activity), and filling gaps with confidence-scored inferences.

LinkedIn is handled honestly: since LinkedIn blocks third-party scraping and has no public profile API, users export their profile as PDF and it is parsed exactly like a resume — stated transparently rather than claiming live LinkedIn integration.

**Confidence-based UI:** every profile field carries a source + confidence tag — 🟢 Verified (GitHub/certificate/cryptographic signature), 🟡 Inferred (from resume text), ⚪ Manually entered — visible to both candidate and recruiter, and reused later by Module 10 (Fraud Guard).

**Graceful fallback:** if a candidate has no resume/GitHub/certificates, a short guided conversational form (5–6 questions) builds the profile from chat instead of a blank form.

**Technical Implementation**
- PDF/Resume/LinkedIn-PDF parsing via Gemini's native PDF understanding.
- Certificate extraction via Gemini vision (structured JSON: issuer, title, date, credential ID) — feeds Module 10's SHA-256 hash verification.
- GitHub data pulled via GitHub GraphQL API in one query (repos, languages, contribution calendar, PR/issue counts, starred repos).
- Fusion Agent: single Groq/Llama-70B call with strict JSON schema + few-shot example, temperature 0.2.
- Profile schema supports partial documents from day one — downstream modules gracefully handle missing fields via dynamic weight redistribution.

**Tech Stack:** Python (FastAPI), Gemini API (PDF + vision), Groq API (fusion), GitHub GraphQL API, React.
**Data Storage:** Supabase Postgres — `profiles` (JSONB) + `profile_sources` (raw per-source data for attribution/debugging).

---

## 8. Module 2 — AI Talent Score™

**Core Features Required:** Coding Ability, Project Quality, Leadership, Problem Solving, Innovation, Community Participation, Technical Consistency.

**Solution & Innovation Approach**
Avoids the common trap of one opaque 0–100 number. Uses hybrid scoring: objectively measurable dimensions (Coding Ability, Technical Consistency, Community Participation) computed with deterministic Python formulas from GitHub/assessment data; dimensions requiring semantic judgment (Project Quality, Innovation, Leadership, Problem Solving) use LLM calls against **anchored rubrics** — explicit tiered anchors (e.g., Level 0: no proof → Level 3: production contributor) rather than free-form ratings, for consistency across candidates.

`TalentScore = Σ(weight_i × subscore_i) / Σ(weight_i for available dimensions)` — weights dynamically renormalize if a dimension has no data.

**Innovation — 6-Axis Radar + Explainability Card:** the score renders as a radar chart, and an LLM generates a short natural-language justification (e.g., "Strong technical consistency — 6-month unbroken contribution streak. Leadership is moderate — limited evidence of mentoring.").

**Technical Implementation**
- Default weights: Coding Ability 20%, Project Quality 20%, Problem Solving 15%, Technical Consistency 15%, Innovation 15%, Leadership 10%, Community Participation 5% (recruiter-adjustable per job as a stretch feature).
- Data-driven sub-scores via plain Python — zero LLM cost.
- LLM-judged sub-scores via one batched Groq/Llama call per candidate with rubric anchors in the prompt.
- Scores cached, recomputed only on profile change, not every dashboard load.
- Score history stored to power a trend graph.

**Tech Stack:** Python (FastAPI), Groq API, PostgreSQL, Recharts (radar chart).
**Data Storage:** `talent_scores` — per-sub-score columns + explanation_text + computed_at.

---

## 9. Module 3 — AI Resume & Portfolio Builder

**Core Features Required:** ATS-friendly resume, dynamic portfolio website, cover letters, company-specific resume optimization.

**Solution & Innovation Approach**
One data layer (the Master Talent Identity), four renderers. ATS Resume: LLM generates content only; rendered plain, single-column; a built-in **ATS Score Checker** scans for red flags (tables, headers/footers, missing keywords) and shows a score + fixes. Portfolio Website: a live shareable page (`/p/username`) rendered directly from profile JSON — pure frontend, no LLM needed — auto-embeds the Talent Score badge and Verified Skill Badges. Cover Letter Generator tailors content to a specific JD, referencing 2–3 concrete profile facts. Company-Specific Resume Optimization extracts JD requirements via LLM, compares against actual skills/projects using the same HNSW vector search built for Module 5, reorders/reweights sections, and flags genuine gaps.

**Technical Implementation**
- Text generation via Groq/Llama for all four outputs.
- PDF rendering via WeasyPrint or `docx` — AI handles content, code handles formatting.
- Portfolio hosted as a dynamic React route, server-rendered from the profile API.
- Generation cached; regenerated only on explicit refresh or profile update.

**Tech Stack:** Groq API, WeasyPrint/docx, React, reused embeddings from Module 5.
**Data Storage:** `generated_documents` — type, content, target_job_id (nullable), generated_at.

---

## 10. Module 4 — AI Career Guidance System

**Core Features Required:** Skill gap analysis, recommended certifications, career roadmaps, salary predictions, learning recommendations.

**Solution & Innovation Approach**
All five features share one comparison: current profile vs. a target role's requirement benchmark — built once, rendered five ways. Role benchmarks are grounded in real data: 10–20 representative job postings per role are seeded, an LLM extracts required skills, results aggregate into a skill-frequency profile per role — reused directly by Module 5. Salary Predictions are **not** an LLM guess — a seeded reference dataset (role × experience × location) is looked up and adjusted by the candidate's Talent Score percentile. Certifications and learning recommendations are grounded in curated reference tables, not hallucinated names.

**Technical Implementation**
- Gap analysis + roadmap: single Groq/Llama call, structured JSON, given profile + benchmark + gap list.
- Reference tables seeded manually into Postgres — intentionally not AI-generated, for trust.
- Role benchmarks precomputed and cached (recomputed weekly).
- Career Roadmap rendered as an actual visual timeline, not paragraph text.

**Tech Stack:** Groq API, Python (FastAPI), PostgreSQL, React timeline component.
**Data Storage:** `role_benchmarks`, `certifications_ref`, `learning_resources_ref`, `salary_bands`, `career_guidance_reports`.

---

## 11. Module 5 — AI Job Matching Engine (HNSW Vector Search)

**Core Features Required:** Candidate match percentage, skill similarity analysis, cultural fit analysis, project relevance score.

**Solution & Innovation Approach**
Hybrid split: Match % and Skill Similarity use embedding math (fast, free, deterministic); Cultural Fit and Project Relevance use LLM semantic reasoning. **Upgrade from the original design:** embeddings are now indexed via **`pgvector`'s HNSW index** directly inside Postgres rather than compared in a flat local loop — this keeps candidate search fast (`cos θ = (A·B)/(‖A‖‖B‖)` over 384-dim vectors) as the candidate pool scales past what an in-memory flat scan can handle live during a demo.

Skill Similarity weights matches by evidence strength — a 🟢 verified skill counts more than 🟡 inferred or ⚪ manually-typed (direct reuse of Module 1's confidence tags). `Match % = (Skill Similarity × 0.4) + (Project Relevance × 0.3) + (Talent Score alignment × 0.2) + (Experience fit × 0.1)` — reusing the Talent Score means a candidate with a weak resume but a strong verified GitHub history still ranks well. Project Relevance is evidence-backed: the LLM explains exactly which project demonstrates which requirement. Cultural Fit is scoped to concrete, observable signals only (PR review/collaboration activity, documentation clarity, solo vs. team-repo pattern) — never inferred from name, photo, or writing style.

**Technical Implementation**
- JD skill extraction via LLM (reuses Module 4's extractor).
- Embeddings via sentence-transformers, stored and indexed in `pgvector` (HNSW) for sub-linear similarity search.
- LLM reasoning (relevance + cultural fit) via one batched Groq/Llama call per candidate-job pair.
- Results precomputed and cached when job or profile changes.

**Tech Stack:** sentence-transformers, `pgvector` (HNSW), Groq API, PostgreSQL, FastAPI.
**Data Storage:** `job_matches` — job_id, candidate_id, match_pct, skill_sim, project_relevance, cultural_fit_notes, computed_at.

---

## 12. Module 6 — AI Skill Verification Engine

**Core Features Required:** Coding assessments, MCQ evaluations, project analysis, GitHub repository analysis.

**Solution & Innovation Approach**
Coding Assessments use Judge0 rather than a custom sandbox. The AI's real job is judging the approach: given the candidate's code and test results, an LLM evaluates code quality, edge-case handling, and complexity awareness. MCQ Evaluations use a static, pre-written, per-skill question bank for reliability. Project Analysis produces a `real_vs_tutorial_signal` — reused directly by Module 10. GitHub Repository Analysis is mostly data-driven and reuses computation from Module 2. Verified Skill Badges have transparent, disclosed criteria.

**Technical Implementation**
- Code execution: Judge0 API, 60+ languages.
- In-browser editor: Monaco Editor.
- MCQ engine: deterministic scoring, no AI.
- LLM judging: Groq/Llama, structured JSON rubric, low temperature.
- Question banks seeded manually as static reference data.

**Tech Stack:** Judge0 API, Monaco Editor, Groq API, PostgreSQL, FastAPI.
**Data Storage:** `verifications` — candidate_id, skill, type, score, evidence_json, verified_at.

---

## 13. Module 7 — TruGen AI Video Interview Agent

**Core Features Required:** Technical interviews, behavioral assessments, communication evaluation, Confidence Score / Technical Rating / Communication Rating / Hiring Recommendation reports.

**Solution & Innovation Approach**
**TruGen** is the branded evolution of this module: a more human, avatar-led interview experience layered on top of the original text/voice-chat design. It is deliberately **NOT** framed as emotion detection — facial-expression-based emotion inference is scientifically unreliable and restricted under regulations like the EU AI Act and Illinois' AI Video Interview Act. Instead, TruGen measures concrete, factual proxies: eye contact/gaze percentage, head stability, speaking pace, filler-word rate, and answer latency.

Two-agent separation for integrity: an **Interviewer Agent** conducts the conversation (asking seeded + adaptive follow-up questions personalized from the candidate's actual GitHub projects), while a separate **Evaluator Agent** — with no memory of "helping" the candidate — scores the final transcript against a strict rubric. Personalization is the key differentiator: the agent asks about the candidate's actual submitted project, only possible because of the unified profile from Module 1. Privacy-by-design: all facial/behavioral analysis runs entirely client-side (MediaPipe); raw video is never uploaded or stored — only derived numeric signals are sent to the server. "Confidence Score" is explicitly defined as answer consistency/directness from the transcript, never a claim of emotional state.

**Phased build note:** the original architecture intentionally used text/voice chat (not real-time video streaming) to avoid a multi-week speech pipeline. TruGen's avatar-led video experience is a scope increase on top of that baseline — recommended as a **phased rollout**: ship the text/voice interviewer + evaluator first (core rubric, personalization, privacy pipeline all working), then layer the avatar/video front-end as a stretch enhancement once the core scoring loop is proven, rather than building both simultaneously under hackathon time pressure.

**Technical Implementation**
- Baseline: text-based chat interview with optional browser-native SpeechSynthesis/SpeechRecognition.
- Stretch: TruGen avatar video front-end wrapping the same Interviewer/Evaluator agent logic.
- Behavioral signals via MediaPipe Face Mesh (gaze, head stability) and Web Speech API (pace, pauses, filler-word count) — both client-side, free.
- Interviewer Agent: Groq/Llama conversational loop; Evaluator Agent: separate Groq/Llama call over the full transcript with a strict rubric.
- Question banks (technical + behavioral) seeded per role, reusing Module 6's infrastructure.

**Tech Stack:** MediaPipe, Web Speech API, React, Groq API (two agent roles), PostgreSQL.
**Data Storage:** `interviews` — candidate_id, job_id, transcript_json, behavioral_signals_json, report_json, conducted_at.

---

## 14. Module 8 — Team Contribution Analytics

**Core Features Required:** GitHub commits, pull requests, task contributions, submission history.

**Solution & Innovation Approach**
Inherently relative — compares contributors against each other within a shared team/project repo. Commit analysis avoids the naive "raw commit count" metric; it weights by lines changed, files touched, and commit-message substance (feeding into, and now cross-checked by, Module 10's Git-Forensics velocity analysis). PR review activity given to teammates feeds directly into the Leadership sub-score (Module 2). Task/issue data is optional — excluded via dynamic weight-redistribution if unused. **Role-consistency flagging:** the AI cross-checks a team's claimed roles against actual GitHub evidence (e.g., if a claimed backend owner's commits are mostly CSS, this is flagged) — the consistency-checking pattern reused a third time across the platform.

**Technical Implementation**
- Data via GitHub GraphQL API — author-attributed commits/PRs/issues (same client as Module 1).
- LOC/file-change stats from the GitHub commit API response.
- LLM analysis (qualitative contribution substance): Groq/Llama, batched per team member.
- Submission history visualized as a timeline/burndown chart per member.

**Tech Stack:** GitHub GraphQL API, Python (FastAPI), Groq API, React.
**Data Storage:** `team_contributions`, linked to `hackathon_submissions` (Module 11).

---

## 15. Module 9 — AI PPT Analyzer & Presentation Intelligence

**Core Features Required:** Analyze PPT/PDF presentations; evaluate problem understanding & solution clarity; score business impact & innovation; analyze technical depth & feasibility; detect AI-generated/copied content; generate summaries; provide improvement suggestions.

**Solution & Innovation Approach**
Uses Gemini's native multimodal PDF understanding — PPTX converted to PDF (LibreOffice headless) and sent directly to Gemini 1.5 Flash, which reads text, layout, and diagrams together in one call. **Problem-Solution Drift Detector:** compares the problem slide and solution slide semantically — and now also checks visual tech-stack alignment — to verify the solution actually addresses the stated problem and matches the claimed architecture. Business Impact & Innovation use the same anchored-rubric technique as the Talent Score module. AI-generated/copied content detection is handled honestly: rather than claiming unreliable AI-text-authorship detection, the system flags "genericness" — overused buzzwords, vague claims, templated structure — plus a **template plagiarism audit** comparing slide layouts across submissions. Improvement suggestions are tied to specific slide numbers.

**Technical Implementation**
- PPTX→PDF conversion: LibreOffice headless CLI.
- Content extraction + scoring: Gemini 1.5 Flash (native PDF input, including diagrams).
- Scoring uses the same anchored-rubric-in-prompt technique used platform-wide.

**Tech Stack:** Gemini API, LibreOffice (headless), Python (FastAPI), PostgreSQL.
**Data Storage:** `pitch_analyses` — submission_id, scores_json, summary, flags_json, suggestions_json, analyzed_at.

---

## 16. Module 10 — Data Axle Trust & Git-Forensics Fraud Guard

**Core Features Required:** Fake certificates, fake projects, AI-generated resumes, duplicate profiles, plagiarized submissions.

**Solution & Innovation Approach**
Architected as an **aggregator**, not a new detector — every consistency flag already produced by Modules 1, 6, 8, and 9 is this module's raw material, plus two new cryptographic/forensic signal sources added in the MVP build:

- **Git-Forensics Commit Velocity Analysis:** analyzes commit timestamp deltas (`Δt = t[i+1] − t[i]`) and lines-changed to flag improbable "code-dump" commits (e.g., Δt < 60 seconds with >5,000 lines added) — a concrete, mathematically defined signal distinguishing organic development from bulk-pasted or purchased code.
- **SHA-256 Merkle Certificate Hashing + GPG/SSH Signature Verification:** certificates are cryptographically hashed and checked where a public issuer verifier exists (Coursera, AWS, Google, etc.); commits are checked via `gpg --verify` against public keys to prevent author spoofing. Certificates without a public verifier are flagged for manual recruiter review rather than falsely marked verified.

AI-Generated Resume detection avoids the unreliable "AI-text-detector" claim; it reuses genericness scoring (Module 9) and cross-validates resume claims against verified evidence elsewhere in the profile. Duplicate Profile detection uses exact match (email/phone) plus fuzzy matching (name, GitHub username, resume-text embedding similarity via `pgvector`). Plagiarized Submission detection is scoped honestly to description/documentation-level similarity between hackathon submissions, explicitly not full code-plagiarism detection. Output is a weighted **Candidate Authenticity Score (0–100%)** with severity levels, never a binary "fraud/not fraud" verdict — final judgment always stays with the human recruiter.

**Technical Implementation**
- Signal aggregation via SQL joins over a shared `fraud_signals` table that other modules write to as a side effect of their own processing.
- Commit-velocity math computed directly from GitHub commit timestamps/diff stats — no new external API needed.
- Certificate hashing/verification via SHA-256 + HTTP requests to public verifier URLs; commit signature checks via local `gpg`/`ssh` verification.
- Embedding similarity (duplicates, plagiarism) reuses the `pgvector` setup from Module 5.
- Minimal new LLM calls — mainly used to generate the final human-readable recommendation summary from aggregated signals.

**Tech Stack:** PostgreSQL, `pgvector`, Python (requests, hashlib, gnupg), Groq API (summary generation only).
**Data Storage:** `fraud_signals` (shared, multi-module writes), `authenticity_scores`, `commit_forensics_log`, `certificate_verifications`.

---

## 17. Module 11 — Hackathon-to-Hiring Pipeline

**Core Features Required:** Hackathon performance tracking, winner analytics, team rankings, project evaluation, innovation scoring, recruiter access to top performers.

**Solution & Innovation Approach**
Primarily an orchestration layer connecting Module 9 (PPT), Module 8 (Team Contribution), and Module 6 (Skill Verification) into one hackathon-specific view. `ProjectScore = (Pitch Score × 0.5) + (Technical execution signal × 0.3) + (Team's verified skill level × 0.2)` — computed entirely from three other modules with zero additional AI cost. Innovation Scoring compares each submission's score relative to others in the same event via embedding-clustering of problem/solution summaries. Team Rankings link through to Module 8's per-member breakdown, so a recruiter can identify who actually drove a winning result. Recruiter Access respects candidate consent via an explicit opt-in/opt-out toggle.

**New in this build — 1-Click AI Offer Generator:** once a recruiter shortlists a top performer from the hackathon leaderboard, a single action drafts a personalized conditional offer/outreach message (Groq/Llama) referencing the candidate's specific project and role fit, ready for recruiter review and send — closing the loop from "won a hackathon" to "received an offer" without leaving the platform.

**Technical Implementation**
- Event/submission management is standard CRUD (FastAPI + Postgres).
- Scoring aggregation is pure SQL joins + a weighted Python formula over already-computed module outputs.
- Cross-submission innovation comparison reuses the `pgvector` embedding setup from Modules 5 and 10.
- Offer generation: single Groq/Llama call, templated with profile + job + hackathon result context; output routed to recruiter for one-click approval before sending.

**Tech Stack:** FastAPI, PostgreSQL, `pgvector`, Groq API, React (leaderboard UI).
**Data Storage:** `hackathon_events`, `submissions` (linked to pitch_analyses & team_contributions), `rankings`, `offer_drafts`.

---

## 18. Module 12 — Hiring Analytics Dashboard

**Core Features Required:** Hiring funnel & time-to-hire, quality metrics (Talent Score / Match % of hires), source/channel analytics, fraud/trust overview, skill demand insights.

**Solution & Innovation Approach**
A pure reporting/visualization layer over data every other module already produces. Answers "how is our hiring actually going" (process health) as distinct from Job Matching's "who's a good fit for this job." Quality metrics self-validate the platform's own credibility. Skill Demand Insights closes a full-circle loop with Career Guidance (Module 4). A single LLM pass generates a short weekly narrative insight over the aggregated numbers.

**Technical Implementation**
- Core metrics via pure SQL aggregation over existing tables — no new data pipeline required.
- Charts via Recharts/Chart.js — funnel, trend lines, skill-demand bar charts.
- Narrative insight: single cached Groq/Llama call, regenerated on a schedule, not per page load.

**Tech Stack:** PostgreSQL (SQL views), Recharts/Chart.js, Groq API.
**Data Storage:** Computed on-the-fly via SQL views, or materialized into `analytics_snapshots` for demo performance.

---

## 19. Candidate Dashboard

| Dashboard Section | Source Module | What It Displays |
|---|---|---|
| Talent Analytics | Module 2 | 6-axis radar score, sub-dimension breakdown, trend graph, Explainability Card |
| Skill Reports | Module 6 + 1 | Per-skill verification status (🟢/🟡/⚪), assessment results, skill gaps from Module 4 |
| Job Recommendations | Module 5 | Reverse view of the matching engine — ranked jobs with match % and reasoning |
| Career Insights | Module 4 | Skill gaps, roadmap, certifications, salary predictions, learning resources |
| Verified Skill Badges | Module 6 | Badge grid with locked/unlocked states and unlock requirements |

**New/Extended Logic:**
- **Bidirectional Job Matching:** the candidate view needs the inverse query (candidate → ranked jobs) using the same `pgvector` index, just flipping which side is the query — cheap to add since the vectors are already computed.
- **Profile Completeness Indicator:** "Your profile is 70% complete, connect GitHub to unlock 2 more badges" — built from Module 1's per-field confidence/source tracking.

## 20. Recruiter Dashboard (Recruiter Studio)

| Dashboard Section | Source Module | What It Displays |
|---|---|---|
| Candidate Discovery | Module 1 + 5 | Browse/search candidates, filter by skill/talent score/location, ranked by match % |
| AI Shortlisting | Module 5 + 10 | Auto-ranked shortlist per job with authenticity score visible alongside fit |
| Hiring Analytics | Module 12 | Funnel, quality metrics, source breakdown |
| Recruitment Pipeline | New (CRUD) | Kanban-style candidate stage tracking |
| Recruiter AI Copilot | New (LLM agent) | Natural language search bar |
| 1-Click Offer Generator | Module 11 | Draft outreach/offer from a shortlisted hackathon or job candidate |

**Recruitment Pipeline Management:** Kanban board Applied → Shortlisted → Interview Scheduled → Interviewed → Offer → Hired/Rejected. Drag-and-drop candidate cards (status dropdown as fallback). Each stage transition feeds Module 12's hiring funnel directly.
Tech: React drag-and-drop, `pipeline_status` table (candidate_id, job_id, stage, updated_at, changed_by).

**Recruiter AI Copilot:** Natural language search — *"Find top AI developers from Delhi"*, *"Find React developers with hackathon experience."* A dedicated Query Parser Agent separates semantic intent (skills — via `pgvector` embeddings) from structured filters (location, score thresholds, hackathon flag — via SQL). One Groq/Llama call per query, strict JSON schema output; structured filters translate directly into SQL WHERE clauses; graceful fallback to keyword search if parsing is ambiguous. Parsed intent is shown back as filter chips for transparency.

## 21. Bonus Features

**21.1 Multi-Agent AI Architecture** — formalizes the LLM calls already designed across Modules 1–11 as named, composable agents with clear single responsibilities, organized under an orchestrator (`/agents` directory, consistent `run(input) → output` interface):

| Agent | Maps To |
|---|---|
| Resume Screening Agent | Module 1 — Profile Fusion Agent |
| Skill Verification Agent | Module 6 |
| Interview Agent (Interviewer + Evaluator) | Module 7 — TruGen |
| Career Guidance Agent | Module 4 |
| Recruiter Assistant Agent | Recruiter Copilot |
| Fraud Detection Agent | Module 10 |
| Presentation Evaluation Agent | Module 9 |
| Offer Drafting Agent | Module 11 |

**21.2 Community Reputation Score** — aggregates GitHub followers/stars/forks (already pulled) plus Stack Overflow reputation into one formalized score, feeding the Community Participation dimension of Module 2.

**21.3 Campus & Geo-Talent Heatmap** — a geographic view plotting candidate density, average Talent Score, and top regional skills by city/campus. Demo data deliberately seeded across 8–10 Indian cities using the Module 1 pipeline, clearly disclosed as demonstration data. Map via Leaflet.js + OpenStreetMap; aggregation via plain SQL `GROUP BY location` — zero new AI cost. Clickable map filters directly into Candidate Discovery.

## 22. Cross-Module Data Reuse Map — Innovation Highlights

| Reusable Component | Built In | Reused By |
|---|---|---|
| Consistency/fraud-signal checking pattern | Module 1 | Module 6 (real_vs_tutorial_signal), Module 8 (role_consistency_flag), Module 9 (drift checks), Module 10 (aggregation) |
| `pgvector` HNSW embeddings | Module 5 | Module 3 (resume optimization), Module 10 (duplicate/plagiarism), Module 11 (innovation comparison) |
| Anchored-rubric LLM scoring | Module 2 | Module 9 (PPT scoring) — one consistent methodology platform-wide |
| Talent Score | Module 2 | Module 5 (Match %), Module 11 (Project Evaluation) |
| GitHub GraphQL client | Module 1 | Module 2, Module 6, Module 8, Module 10 (commit forensics) |
| Master Talent Identity | Module 1 | Modules 2, 3, 4, 5, 6, 7 — the foundation every module reads from |
| Skill-frequency role benchmark | Module 4 | Module 5 (JD extractor) |
| Fraud signal aggregation table | Module 10 | Module 12 (fraud/trust overview) |
| Interviewer/Evaluator agent split | Module 7 | Multi-Agent Architecture (Bonus) |

## 23. Data Model Summary (Core Tables)

| Table | Purpose |
|---|---|
| `profiles` / `profile_sources` | Master Talent Identity (JSONB) + raw per-source data (Module 1) |
| `talent_scores` | Sub-scores, weights, explanation text, history (Module 2) |
| `generated_documents` | Resumes, cover letters, portfolio content (Module 3) |
| `role_benchmarks`, `certifications_ref`, `learning_resources_ref`, `salary_bands` | Career guidance reference data (Module 4) |
| `job_matches` | Match %, skill similarity, project relevance, cultural fit (Module 5) |
| `verifications` | MCQ/coding/project/repo verification results & badges (Module 6) |
| `interviews` | Transcript, behavioral signals, evaluation report (Module 7) |
| `team_contributions` | Per-member contribution breakdown (Module 8) |
| `pitch_analyses` | Pitch deck scores, flags, suggestions (Module 9) |
| `fraud_signals`, `authenticity_scores`, `commit_forensics_log`, `certificate_verifications` | Aggregated + cryptographic trust signals (Module 10) |
| `hackathon_events`, `submissions`, `rankings`, `offer_drafts` | Hackathon pipeline (Module 11) |
| `analytics_snapshots` (optional) | Cached hiring analytics (Module 12) |
| `pipeline_status` | Recruitment kanban stage tracking (Recruiter Studio) |

## 24. Responsible AI & Ethics Notes

- **No claim of emotion detection from video** — only concrete, observable behavioral proxies (gaze %, pace, latency) are measured, avoiding both scientifically unreliable inference and regulatory risk under EU AI Act / Illinois AI Video Interview Act restrictions on emotion-recognition AI in hiring.
- **No claim of reliable AI-text-authorship detection** — genericness scoring and cross-validation against verified data are used instead, since dependable AI-content detection does not currently exist even at major AI labs.
- **Cultural Fit scoring** is restricted to observable collaboration signals only — never inferred from name, photo, or non-technical writing style.
- **All fraud/authenticity outputs are risk scores with severity levels**, never automatic rejections — final hiring decisions always remain with a human recruiter, including outputs from the Git-Forensics and cryptographic verification layers.
- **All video-based behavioral analysis (TruGen) runs client-side** in the browser; raw video is never uploaded or stored, only derived signals are transmitted.
- **Cryptographic verification (GPG/SSH, SHA-256) is advisory**, not a legal attestation — flags absence of a valid signature for review rather than declaring a certificate or commit fraudulent outright.
- **Candidates control visibility** of their hackathon performance to recruiters via an explicit consent toggle.

## 25. Suggested Execution Plan (7-Day Build, Team of 3–4)

| Day(s) | Focus |
|---|---|
| Day 1 | Setup: Supabase schema + `pgvector` extension, FastAPI skeleton, GitHub OAuth, base React app. Begin Module 1 (Identity Resolution). |
| Day 2 | Finish Module 1; begin Module 2 (Talent Score) and Module 6 (Skill Verification — Judge0 + Monaco). |
| Day 3 | Module 5 (Job Matching — HNSW/`pgvector` setup) + Module 4 (Career Guidance) — share embedding/benchmark infrastructure. |
| Day 4 | Module 7 baseline (text/voice Interviewer + Evaluator agents) — highest-effort module, dedicate a focused owner; begin Module 9 (PPT Analyzer). |
| Day 5 | Module 8 (Team Contribution) + Module 11 (Hackathon Pipeline, incl. offer generator); Module 3 (Resume/Portfolio Builder). |
| Day 6 | Module 10 (Fraud Aggregation + Git-Forensics + certificate/GPG verification) + Module 12 (Hiring Analytics) + Recruiter Copilot + Pipeline Management. |
| Day 7 | Stretch: TruGen avatar video layer (if Module 7 baseline is stable early), Bonus features (Multi-Agent formalization, Community Reputation, Geo-Talent Heatmap with seeded data), end-to-end demo rehearsal, bug fixing, pitch deck prep. |

**Recommended flagship (deep-build) modules for maximum Innovation + AI Implementation impact:** Module 6 (Skill Verification), Module 7 (TruGen Video Interview Agent), Module 9 (PPT Analyzer), and Module 10 (Git-Forensics Fraud Guard) — with the remaining modules built genuinely functional but scoped tightly per the guidance above.

---
*Developed by Team Midnight Ciphers, JSPM RSCOE, Pune — for the Logic Loop Hackathon organized by Data Axle.*
