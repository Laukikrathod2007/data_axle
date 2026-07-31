# TalentForge AI — Contributing & Git Workflow

---

## 1. Branch Naming Conventions
- `feature/module-name-description` (e.g. `feature/06-interview-judge0-api`)
- `fix/module-name-description` (e.g. `fix/01-profile-resume-upload-bug`)
- `chore/description` (e.g. `chore/vite-bundle-chunk-optimization`)

---

## 2. Pull Request Rules
1. **Target Branch:** All feature branches PR into `main`.
2. **Merge Strategy:** Squash and Merge only to maintain a clean linear commit history.
3. **Checklist:** Every PR must satisfy the **Definition of Done (DoD)** in `ENGINEERING_PLAYBOOK.md`.
4. **CI Build Check:** `npm run build` must pass cleanly with 0 errors.

---

## 3. Conflict Prevention Checklist
- Do NOT edit `src/App.jsx` unless adding a route.
- Do NOT edit global styles in `src/index.css` unless adding a scoped utility class.
- Work inside your assigned module directory under `modules/` or designated component file under `src/components/`.
