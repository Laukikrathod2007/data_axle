# Module 07: Git-Forensics FraudGuard

**Owner:** Security & Data Integrity Engineer  
**Status:** In Progress  
**Dependencies:** `01-profile-engine` (Layer 1)

---

## Purpose
Validates candidate authenticity using SHA-256 Merkle root hashes, 90-day commit velocity charts (Recharts), GPG signature verification, and plagiarism risk metrics.

---

## Component & File Mapping
- **Frontend Component:** `src/components/FraudGuard.jsx`
- **Database Tables:** `fraud_forensics`
- **Key API Endpoints:** `POST /v1/fraud/verify-hash`, `GET /v1/fraud/commit-history/:githubUser`

---

## Inputs & Outputs
- **Input:** GitHub Repository URL / SHA-256 Receipt Hash
- **Output:** Authenticity Score (e.g. 98.4%), Commit Velocity Flag, GPG Status
