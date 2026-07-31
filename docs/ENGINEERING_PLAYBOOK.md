# TalentForge AI — Engineering Playbook & Definition of Done

**Target Audience:** Staff Engineers, Modular Developers, AI Coding Agents  
**Purpose:** Ensure parallel multi-developer work without merge conflicts or regressions.

---

## 1. Definition of Done (DoD)

A module or feature branch is considered **100% DONE** and mergeable into `main` ONLY when all the following 12 criteria are satisfied:

- [ ] **1. UI Complete:** Pixel-matched to design specifications, clean light-mode SaaS aesthetic (`#f8fafc` background, `#0f172a` text, `#6366f1` indigo accent).
- [ ] **2. Responsive:** Verified across Desktop (1440px+), Laptop (1024px), Tablet (768px), and Mobile (375px).
- [ ] **3. Backend Connected:** Endpoint contract satisfied with zero unhandled client promises.
- [ ] **4. Database Connected:** Schema migration executed and data persisted to PostgreSQL/Supabase.
- [ ] **5. No Hardcoded Mock Values:** Dynamic data rendering driven by API responses or fallback state constants.
- [ ] **6. Auth & Authorization Enforced:** Route and API protected by Role-Based Access Control (RBAC) (`applicant` vs `recruiter`).
- [ ] **7. Error Handling:** Wrapped with Error Boundary fallback and standard user feedback alerts.
- [ ] **8. Hardware Safety:** WebRTC video/mic streams handle graceful permission denial with fallback state.
- [ ] **9. Code Style Clean:** Follows ESLint / Prettier rules and project naming conventions.
- [ ] **10. Zero Build Warnings/Errors:** `npm run build` compiles with 0 errors.
- [ ] **11. Tests Written:** Unit tests written for utility functions and core render paths.
- [ ] **12. Documentation Updated:** `README.md` inside module directory updated with changes.

---

## 2. Parallel Development Protocol (Multi-Agent & Developer Safety)

To prevent merge conflicts when multiple engineers or AI agents work concurrently:

### Isolated Workspaces
- Developers work ONLY within their designated module path (`modules/XX-name/` or `src/components/SpecificComponent.jsx`).
- Shared system components (`src/App.jsx`, `src/index.css`, `src/components/LeftSidebarRail.jsx`, `src/components/Navbar.jsx`) require explicit Pull Request review by the Tech Lead.

### Core Domain Locking
- **`Unified Candidate Profile`** schema (`modules/01-profile-engine/types.ts` / DTOs) is locked. Modifying core profile fields requires an architectural RFC (Request for Comments).

---

## 3. Conflict Prevention Matrix

| File / Location | Conflict Risk | Allowed Modifiers | Guidelines |
|---|---|---|---|
| `src/App.jsx` | 🔴 HIGH | Tech Lead / Core Maintainer | Add new view routes only in `VIEWS` object |
| `src/index.css` | 🔴 HIGH | Design System Lead | Add scoped CSS utility classes only at bottom |
| `src/components/LeftSidebarRail.jsx` | 🟡 MEDIUM | Core Maintainer | Do not alter `APPLICANT_NAV` or `RECRUITER_NAV` IDs |
| `src/components/Navbar.jsx` | 🟡 MEDIUM | Core Maintainer | Do not modify avatar or view meta keys |
| `modules/XX-module/` | 🟢 LOW | Module Owner | Full freedom inside designated module folder |
