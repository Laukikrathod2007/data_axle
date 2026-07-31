# TalentForge AI — REST & WebSocket API Specification

**Version:** 1.0.0  
**Base URL:** `https://api.talentforge.ai/v1`  
**Authentication:** Bearer JWT Token  
**Format:** JSON (`application/json`)

---

## 1. Authentication & Profiles (`01-profile-engine`)

### `GET /profile/me`
* **Purpose:** Fetch logged-in user's unified candidate profile.
* **Auth Required:** Yes (`Bearer <token>`)
* **Response (200 OK):**
```json
{
  "id": "cand-8941",
  "legalName": "James Clear",
  "email": "james.clear@example.in",
  "phone": "+91 98765 43210",
  "linkedinUrl": "https://linkedin.com/in/james-clear-dev",
  "githubUrl": "https://github.com/jamesclear",
  "resume": {
    "fileName": "James_Clear_CV.pdf",
    "sizeKb": 245.8,
    "hash": "a7f3b2c8d9e1f4a6b5c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8",
    "extractedSkills": ["React 19", "Node.js", "Python", "FastAPI"]
  },
  "talentScore": 94
}
```

---

## 2. Job Marketplace & Matching (`05-job-matching`)

### `GET /jobs`
* **Purpose:** Query engineering job roles in India.
* **Query Parameters:** `category` (string), `query` (string), `location` (string)
* **Response (200 OK):**
```json
{
  "roles": [
    {
      "id": "r1",
      "title": "Lead GenAI & LLM Systems Engineer",
      "company": "TalentForge AI Core Lab",
      "category": "ML, Data & AI",
      "salaryPackageInr": "₹32 LPA",
      "location": "Bangalore",
      "workMode": "Hybrid",
      "experienceReq": "4+ yrs",
      "tags": ["PyTorch", "FastAPI", "MLOps"]
    }
  ]
}
```

---

## 3. Applications & Vetting (`06-interview`, `07-fraudguard`)

### `POST /applications`
* **Purpose:** Submit application and generate SHA-256 Merkle receipt.
* **Auth Required:** Yes
* **Request Payload:**
```json
{
  "jobId": "r1",
  "candidateName": "James Clear",
  "email": "james.clear@example.in",
  "phone": "+91 98765 43210",
  "experienceYears": 4
}
```
* **Response (201 Created):**
```json
{
  "applicationId": "APP-2026-8941",
  "status": "Submitted",
  "sha256Receipt": "a7f3b2c8d9e1f4a6b5c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8",
  "createdAt": "2026-07-30T10:00:00Z"
}
```

### `POST /submissions/judge0`
* **Purpose:** Execute pytest unit test suite in live code sandbox.
* **Auth Required:** Yes
* **Request Payload:**
```json
{
  "sourceCode": "def test_fastapi(): assert True",
  "languageId": 71
}
```
* **Response (200 OK):**
```json
{
  "status": "200 OK - PASSED",
  "testsPassed": "4/4",
  "executionTime": "0.042s",
  "memoryMb": 14.2,
  "timeComplexity": "O(N log N)"
}
```
