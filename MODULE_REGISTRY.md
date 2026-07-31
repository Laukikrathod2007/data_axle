# DataAxle TalentIQ — Module Registry

## Golden Rules for All Team Members

1. **NEVER edit `App.jsx`, `Navbar.jsx`, or `LeftSidebarRail.jsx`** — merge lead does this
2. Build your module as ONE standalone file in `src/components/`
3. Name it exactly as listed below
4. Push to a branch named `module-XX-name` (not `main`)
5. Add this comment block at the TOP of your component:

```jsx
// MODULE_XX: ModuleName
// Route ID: "routename"
// Nav label: "Label" · Icon: IconName (from lucide-react)
// Navbar title: "Title" · Sub: "Subtitle"
// Role: applicant | recruiter
```

---

## Module Assignments

| # | Module | Route ID | Component File | Nav Icon | Nav Label | Navbar Title | Role | Owner |
|---|--------|----------|---------------|----------|-----------|-------------|------|-------|
| 01 | Profile Builder | `profile` | `ProfileBuilder.jsx` | `Sparkles` | Profile | AI Profile Builder | Applicant | ✅ LAUKIK |
| 02 | Talent Score | `talentscore` | `TalentScore.jsx` | `BarChart3` | Talent Score | AI Talent Score | Applicant | — |
| 03 | Resume Builder | `resume` | `ResumeBuilder.jsx` | `FileText` | Resume | AI Resume Builder | Applicant | — |
| 04 | Career Guidance | `career` | `CareerGuidance.jsx` | `Compass` | Career | Career Guidance | Applicant | — |
| 05 | Job Matching | `jobs` | `JobMatching.jsx` | `Target` | Jobs | AI Job Matching | Applicant | — |
| 06 | Skill Verification | `skills` | `SkillVerification.jsx` | `CheckCircle2` | Verify Skills | Skill Verification | Applicant | — |
| 07 | TruGen Interview | `trugen` | `TruGenInterview.jsx` | `Video` | AI Interview | TruGen AI Video Interview | Recruiter | — |
| 08 | Team Analytics | `team` | `TeamAnalytics.jsx` | `Users` | Team Analytics | Team Contribution | Recruiter | — |
| 09 | PPT Analyzer | `pitch` | `PitchAnalyzer.jsx` | `Presentation` | PPT Analyzer | AI PPT Analyzer | Recruiter | — |
| 10 | FraudGuard | `fraud` | `FraudGuard.jsx` | `Shield` | FraudGuard | Git-Forensics | Recruiter | — |
| 11 | Hackathon Pipeline | `hackathon` | `HackathonPipeline.jsx` | `Trophy` | Pipeline | Hackathon Pipeline | Recruiter | — |
| 12 | Hiring Analytics | `analytics` | `HiringAnalytics.jsx` | `TrendingUp` | Analytics | Hiring Analytics | Recruiter | — |

---

## How to Build Your Module

### Step 1 — Create your file
```
src/components/YourModule.jsx
```

### Step 2 — Add the comment block
```jsx
// MODULE_07: TruGen AI Video Interview Agent
// Route ID: "trugen"
// Nav label: "AI Interview" · Icon: Video (from lucide-react)
// Navbar title: "TruGen AI Video Interview" · Sub: "Automated interviewer + evaluator"
// Role: recruiter

export default function YourComponent({ onEnter }) {
  return <div>Your module here</div>
}
```

### Step 3 — Push your branch
```bash
git checkout main
git pull origin main
git checkout -b module-XX-name
git add src/components/YourModule.jsx
git commit -m "Module XX: Your Module Name"
git push origin module-XX-name
```

That's it. Do NOT edit any other file.

---

## What the Merge Lead Does at the End

One person (the merge lead) does this ONCE after all branches are pushed:

### 1. Merge all branches
```bash
git checkout main
git merge module-01-profile-builder
git merge module-02-talent-score
# ... etc for all modules
```

### 2. Edit App.jsx — add imports + route
```jsx
import YourModule from './components/YourModule'

const VIEWS = {
  // ... existing routes ...
  yourroute: YourModule,  // ← add this line
}
```

### 3. Edit LeftSidebarRail.jsx — add nav item
```jsx
const APPLICANT_NAV = [
  // ... existing items ...
  { id: 'yourroute', label: 'Your Label', icon: YourIcon },
]
```

### 4. Edit Navbar.jsx — add page meta
```jsx
const VIEW_META = {
  // ... existing entries ...
  yourroute: { title: 'Your Title', sub: 'Your Subtitle' },
}
```

### 5. Commit + push
```bash
git add .
git commit -m "Merge: wire all modules into app"
git push origin main
```

---

## Conflict Prevention

| File | Who Edits? | When? |
|---|---|---|
| `YourModule.jsx` | YOU only | During build |
| `App.jsx` | Merge lead only | At final merge |
| `Navbar.jsx` | Merge lead only | At final merge |
| `LeftSidebarRail.jsx` | Merge lead only | At final merge |
| `backend/` | Backend lead only | Anytime |

**If you accidentally edit App.jsx/Navbar/Sidebar — DON'T commit those 3 files.** Only commit your module file.
