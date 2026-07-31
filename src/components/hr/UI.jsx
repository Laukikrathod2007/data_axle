/**
 * HackerRank-flavoured UI primitives shared by the Module 10-12 views.
 * Pairs with the hr-* classes in index.css.
 */

import { AlertCircle, Inbox, Loader2 } from 'lucide-react'

export function PageHeader({ title, subtitle, badge, actions }) {
  return (
    <div className="mb-5 flex flex-col gap-3 border-b border-[var(--hr-line)] pb-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        {badge && <div className="hr-eyebrow mb-1.5">{badge}</div>}
        <h1 className="text-[22px] font-semibold leading-tight text-[var(--hr-ink)]">{title}</h1>
        {subtitle && <p className="hr-sub mt-1 max-w-3xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Card({ title, subtitle, actions, children, padded = true, className = '' }) {
  return (
    <section className={`hr-card ${className}`}>
      {(title || actions) && (
        <header className="hr-card-head">
          <div>
            {title && <h2 className="hr-title">{title}</h2>}
            {subtitle && <p className="hr-sub mt-0.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={padded ? 'hr-card-pad' : ''}>{children}</div>
    </section>
  )
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <nav className="hr-tabs" role="tablist">
      {tabs.map(tab => (
        <button
          key={tab.id}
          role="tab"
          aria-selected={active === tab.id}
          onClick={() => onChange(tab.id)}
          className={`hr-tab ${active === tab.id ? 'hr-tab-active' : ''}`}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span className="ml-1.5 text-[11px] text-[var(--hr-ink-faint)]">({tab.count})</span>
          )}
        </button>
      ))}
    </nav>
  )
}

export function Badge({ tone = 'grey', children, className = '' }) {
  return <span className={`hr-badge hr-badge-${tone} ${className}`}>{children}</span>
}

export function Stat({ label, value, unit, tone, hint, meter }) {
  const color =
    tone === 'green' ? 'var(--hr-green-dark)'
      : tone === 'amber' ? 'var(--hr-amber)'
        : tone === 'red' ? 'var(--hr-red)'
          : 'var(--hr-ink)'
  return (
    <div className="hr-card hr-card-pad">
      <div className="hr-eyebrow">{label}</div>
      <div className="hr-stat-value mt-1.5" style={{ color }}>
        {value ?? '—'}
        {unit && value !== null && value !== undefined && <span className="hr-stat-unit">{unit}</span>}
      </div>
      {meter !== undefined && meter !== null && (
        <div className="hr-meter mt-2.5">
          <span style={{ width: `${Math.max(0, Math.min(100, meter))}%`, background: color }} />
        </div>
      )}
      {hint && <p className="hr-sub mt-2 text-[11px]">{hint}</p>}
    </div>
  )
}

/** Circular score dial — the HackerRank score-card motif. */
export function ScoreRing({ value, size = 116, label = 'Score', tone }) {
  const pct = value === null || value === undefined ? 0 : Math.max(0, Math.min(100, value))
  const radius = 46
  const circumference = 2 * Math.PI * radius
  const color =
    tone ??
    (pct >= 80 ? 'var(--hr-green)' : pct >= 55 ? '#1f7ae0' : pct >= 35 ? 'var(--hr-amber)' : 'var(--hr-red)')

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
        <circle cx="55" cy="55" r={radius} fill="none" stroke="#eef1f3" strokeWidth="9" />
        <circle
          cx="55" cy="55" r={radius} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * circumference} ${circumference}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[25px] font-semibold leading-none" style={{ color }}>
          {value === null || value === undefined ? '—' : value}
        </span>
        <span className="hr-eyebrow mt-1">{label}</span>
      </div>
    </div>
  )
}

export function Table({ columns, children }) {
  return (
    <div className="overflow-x-auto">
      <table className="hr-table">
        <thead>
          <tr>{columns.map(col => <th key={col}>{col}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

export function ErrorBanner({ error, onDismiss }) {
  if (!error) return null
  const message = typeof error === 'string' ? error : error.message
  const code = typeof error === 'object' ? error.code : null
  return (
    <div className="hr-card flex items-start gap-2.5 border-l-[3px] border-l-[var(--hr-red)] p-3.5 text-[13px]">
      <AlertCircle className="mt-px h-4 w-4 shrink-0 text-[var(--hr-red)]" />
      <div className="flex-1">
        <p className="font-semibold text-[var(--hr-red)]">{message}</p>
        {code && <p className="hr-mono mt-0.5 text-[11px] text-[var(--hr-ink-faint)]">{code}</p>}
      </div>
      {onDismiss && (
        <button onClick={onDismiss} className="hr-btn hr-btn-ghost hr-btn-sm">Dismiss</button>
      )}
    </div>
  )
}

export function EmptyState({ icon: Icon = Inbox, title, hint, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <Icon className="h-7 w-7 text-[var(--hr-ink-faint)]" />
      <p className="mt-3 text-[13px] font-semibold text-[var(--hr-ink)]">{title}</p>
      {hint && <p className="hr-sub mt-1 max-w-md">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-[13px] text-[var(--hr-ink-soft)]">
      <Loader2 className="h-4 w-4 animate-spin" /> {label}
    </div>
  )
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="hr-label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-[var(--hr-ink-faint)]">{hint}</span>}
    </label>
  )
}

/** Small labelled key/value row used inside cards. */
export function Row({ label, children }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <span className="text-[12px] text-[var(--hr-ink-soft)]">{label}</span>
      <span className="text-[13px] font-medium text-[var(--hr-ink)]">{children}</span>
    </div>
  )
}

export function CoverageNote({ coverage }) {
  if (!coverage) return null
  const pct = coverage.coverage_pct ?? 0
  const tone = pct >= 75 ? 'green' : pct >= 40 ? 'amber' : 'red'
  return (
    <div className="hr-card border-l-[3px] border-l-[var(--hr-amber)] p-3.5">
      <div className="flex items-center gap-2">
        <Badge tone={tone}>{pct}% coverage</Badge>
        <span className="text-[12px] font-medium text-[var(--hr-ink)]">
          {coverage.checks_performed} of {coverage.checks_available} checks run
        </span>
      </div>
      <p className="hr-sub mt-1.5">{coverage.caveat}</p>
    </div>
  )
}
