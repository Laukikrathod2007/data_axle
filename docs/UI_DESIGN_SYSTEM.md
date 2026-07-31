# TalentForge AI — UI Design System & Token Specification

---

## 🎨 Color Tokens

| Token Name | Hex Code | Tailwind Equivalent | Usage |
|---|---|---|---|
| **Brand Primary** | `#4f46e5` / `#6366f1` | `bg-indigo-600` / `text-indigo-600` | Primary buttons, active tabs, brand accents |
| **Brand Hover** | `#4338ca` / `#4f46e5` | `hover:bg-indigo-700` | Button hover states |
| **Success / Verified** | `#10b981` / `#059669` | `text-emerald-600` / `bg-emerald-500` | Verified badges, pass status, positive metrics |
| **Warning / Hot** | `#f59e0b` / `#d97706` | `text-amber-500` / `bg-amber-500` | High Demand tags, warnings, pending steps |
| **Danger / Fraud** | `#ef4444` / `#dc2626` | `text-red-500` / `bg-red-500` | Error messages, fraud flags, rejection |
| **Dark Heading** | `#0f172a` | `text-slate-900` | Main card titles, hero headings |
| **Body Text** | `#475569` / `#64748b` | `text-slate-600` / `text-slate-500` | Description text, metadata subtitles |
| **Page Background** | `#f8fafc` | `bg-[#f8fafc]` | App shell background |
| **Card Background** | `#ffffff` | `bg-white` | Card container background |
| **Border Slate** | `#e2e8f0` | `border-slate-200` | Card borders, dividers, input borders |

---

## 🧩 Reusable Component CSS Classes (`src/index.css`)

### Buttons
```css
/* Primary Action Button */
.btn-indigo {
  background: linear-gradient(135deg, #6366f1, #4f46e5);
  color: #ffffff;
  border-radius: 12px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 4px 16px rgba(99,102,241,.35);
  transition: all .2s;
  border: none;
}

/* Secondary White Card Button */
.btn-solid-white {
  background: #ffffff;
  color: #0f172a;
  border-radius: 12px;
  font-weight: 800;
  cursor: pointer;
  border: 1px solid #e2e8f0;
}

/* Slate Action Button */
.btn-slate {
  background: #f1f5f9;
  color: #475569;
  border-radius: 12px;
  font-weight: 700;
  border: 1px solid #e2e8f0;
}
```

### Cards & Container Tokens
```css
.card-light {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  box-shadow: 0 1px 3px rgba(0,0,0,.05), 0 4px 16px rgba(0,0,0,.04);
}
```

### Form Inputs
```css
.input-light {
  width: 100%;
  padding: 10px 14px;
  border-radius: 10px;
  border: 1.5px solid #e2e8f0;
  background: #f8fafc;
  color: #0f172a;
  font-size: 13px;
  font-weight: 500;
  outline: none;
}
.input-light:focus {
  border-color: #6366f1;
  box-shadow: 0 0 0 3px rgba(99,102,241,.12);
}
```

---

## 📐 Layout & Dimensions
- **Left Navigation Rail:** Fixed width `72px`
- **Top Header Bar:** Fixed height `56px` (`h-14`)
- **Main Container:** Dynamic width with `max-w-screen-xl`
- **Border Radius:** Default `16px` (`rounded-2xl`) for cards, `12px` (`rounded-xl`) for buttons, `8px` (`rounded-lg`) for tags.
