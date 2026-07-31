# TalentForge AI — Code Style & Quality Standards

---

## 1. Component Architecture & Patterns
- **Functional Components:** All components must use React 19 functional components with hooks.
- **File Naming:** React components use `PascalCase.jsx` (e.g. `MercorExploreView.jsx`).
- **Hook Rules:** Place all `useState`, `useRef`, `useMemo`, `useEffect` hooks at the top of the component body.
- **Props Validation:** Destructure props in component signature with default parameter fallbacks.

---

## 2. Styling Standards
- Primary background must use light SaaS tokens (`#f8fafc` / `bg-[#f8fafc]`).
- Primary text must use `#0f172a` (`text-slate-900`).
- Primary brand buttons must use `.btn-indigo` class.
- Secondary buttons must use `.btn-slate` or `.btn-solid-white` class.
- Card containers must use `.card-light` or `bg-white border border-slate-200 rounded-2xl`.

---

## 3. Formatting Rules
- 2-space indentation.
- Single quotes for string literals.
- Omit semicolons where optional, or maintain clean standard JS formatting.
