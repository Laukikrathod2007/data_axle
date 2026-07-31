# Module 10: Hiring Analytics & Multi-Agent Swarm

**Owner:** AI & Data Analytics Lead  
**Status:** In Progress  
**Dependencies:** `08-recruiter`, `09-hackathon` (Layer 5)

---

## Purpose
Provides high-level executive hiring metrics, DEI-blind scoring audits, and terminal log access for the 5-Agent Multi-Agent Swarm Console (CodeArchitect, QualityGuard, CultureFit, StrategyLead, ConsensusEngine).

---

## Component & File Mapping
- **Frontend Component:** `src/components/MultiAgentSwarm.jsx`, `src/components/PitchAnalyzer.jsx`
- **Database Tables:** Consumes `vetting_evaluations`, `applications`
- **Key API Endpoints:** `GET /v1/analytics/hiring-velocity`, `WSS /v1/swarm/console`

---

## Inputs & Outputs
- **Input:** Candidate ID / Application Pipeline Logs
- **Output:** Multi-Agent Consensus Score (e.g. 94/100) + Colored Terminal Log Output Stream
