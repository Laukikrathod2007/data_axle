/**
 * Console primitives shared by the Module 9-12 views.
 * Pairs with src/styles/console.css.
 *
 * Convention: labels are small/uppercase/tracked, values are large/monospace/tight.
 * Colour is only ever functional — green verified, amber review, red risk.
 */

import { AlertCircle, Inbox, Loader2 } from 'lucide-react'

/* Maps a 0-100 score onto the functional colour scale. */
export function scoreTone(value) {
  if (value === null || value === undefined) return 'grey'
  if (value >= 80) return 'green'
  if (value >= 55) return 'blue'
  if (value >= 35) return 'amber'
  return 'red'
}

const TONE_VAR = {
  green: 'var(--accent)',
  blue: 'var(--blue)',
  amber: 'var(--amber)',
  red: 'var(--red)',
  grey: 'var(--ink-3)',
}

export function toneColor(tone) {
  return TONE_VAR[tone] ?? 'var(--ink)'
}

/* ───────────────────────────────────────────────── page chrome ── */

export function PageHeader({ title, subtitle, badge, actions, meta }) {
  return (
    <header className="mb-5 border-b border-[var(--line)] pb-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          {badge && (
            <div className="mb-2 flex items-center gap-2">
              <span className="hr-dot" style={{ color: 'var(--accent)' }} />
              <span className="hr-eyebrow">{badge}</span>
            </div>
          )}
          <h1 className="hr-display">{title}</h1>
          {subtitle && <p className="hr-sub mt-1.5 max-w-3xl">{subtitle}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {meta && <div className="mt-3.5">{meta}</div>}
    </header>
  )
}

export function Card({ title, subtitle, actions, children, padded = true, className = '', rail }) {
  const railClass = rail ? `hr-rail hr-rail-${rail}` : ''
  return (
    <section className={`hr-card hr-enter ${railClass} ${className}`}>
      {(title || actions) && (
        <header className="hr-card-head">
          <div className="min-w-0">
            {title && <h2 className="hr-title">{title}</h2>}
            {subtitle && <p className="hr-sub mt-1">{subtitle}</p>}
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
            <span className="hr-num ml-1.5 text-[10.5px] text-[var(--ink-3)]">{tab.count}</span>
          )}
        </button>
      ))}
    </nav>
  )
}

export function Toolbar({ children }) {
  return <div className="hr-toolbar">{children}</div>
}

export function SectionLabel({ children, right }) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-3">
      <span className="hr-eyebrow">{children}</span>
      {right}
    </div>
  )
}

/* ─────────────────────────────────────────────────── indicators ── */

export function Badge({ tone = 'grey', children, dot = false, className = '' }) {
  return (
    <span className={`hr-badge hr-badge-${tone} ${className}`}>
      {dot && <span className="hr-dot" />}
      {children}
    </span>
  )
}

/** Signed delta, coloured by direction. */
export function Delta({ value, suffix = '' }) {
  if (value === null || value === undefined) return <span className="text-[var(--ink-3)]">—</span>
  const tone = value > 0 ? 'green' : value < 0 ? 'red' : 'grey'
  return (
    <span className="hr-num text-[12.5px] font-semibold" style={{ color: toneColor(tone) }}>
      {value > 0 ? '+' : ''}{value}{suffix}
    </span>
  )
}

/**
 * Segmented level gauge. Reads as an instrument rather than a progress bar,
 * which suits a score that is a measurement, not a task completion.
 */
export function Segments({ value, segments = 10, tone }) {
  const filled = value === null || value === undefined ? 0 : Math.round((Math.max(0, Math.min(100, value)) / 100) * segments)
  const color = toneColor(tone ?? scoreTone(value))
  return (
    <div className="hr-segments" aria-hidden="true">
      {Array.from({ length: segments }, (_, i) => (
        <i key={i} style={i < filled ? { background: color } : undefined} />
      ))}
    </div>
  )
}

/** Tiny bar chart for inline table cells. */
export function Sparkline({ values, highlight = () => false }) {
  const max = Math.max(1, ...values)
  return (
    <span className="hr-spark" aria-hidden="true">
      {values.map((v, i) => (
        <i
          key={i}
          className={highlight(v, i) ? 'on' : ''}
          style={{ height: `${Math.max(2, (v / max) * 16)}px` }}
        />
      ))}
    </span>
  )
}

export function Stat({ label, value, unit, tone, hint, meter, segments, footer }) {
  const resolved = tone ?? (typeof value === 'number' ? scoreTone(value) : undefined)
  const color = resolved ? toneColor(resolved) : 'var(--ink)'
  return (
    <div className="hr-stat hr-enter">
      <div className="hr-eyebrow">{label}</div>
      <div className="hr-stat-value mt-2" style={{ color }}>
        {value ?? '—'}
        {unit && value !== null && value !== undefined && <span className="hr-stat-unit">{unit}</span>}
      </div>
      {segments && <div className="mt-3"><Segments value={typeof value === 'number' ? value : null} tone={resolved} /></div>}
      {!segments && meter !== undefined && meter !== null && (
        <div className="hr-meter mt-3">
          <span style={{ width: `${Math.max(0, Math.min(100, meter))}%`, background: color }} />
        </div>
      )}
      {hint && <p className="hr-sub mt-2.5 text-[11.5px]">{hint}</p>}
      {footer && <div className="mt-2.5">{footer}</div>}
    </div>
  )
}

/**
 * Score dial. Deliberately a thin open arc with a tick scale rather than a
 * thick donut — closer to a gauge face than a pie chart.
 */
export function ScoreRing({ value, size = 132, label = 'Score', tone, caption }) {
  const known = value !== null && value !== undefined
  const pct = known ? Math.max(0, Math.min(100, value)) : 0
  const radius = 52
  const circumference = 2 * Math.PI * radius
  const color = toneColor(tone ?? scoreTone(value))

  return (
    <div className="flex shrink-0 flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 124 124" className="h-full w-full -rotate-90">
          {/* tick scale */}
          {Array.from({ length: 40 }, (_, i) => {
            const angle = (i / 40) * 2 * Math.PI
            const inner = 60
            return (
              <line
                key={i}
                x1={62 + Math.cos(angle) * inner}
                y1={62 + Math.sin(angle) * inner}
                x2={62 + Math.cos(angle) * (inner + (i % 5 === 0 ? 3.5 : 2))}
                y2={62 + Math.sin(angle) * (inner + (i % 5 === 0 ? 3.5 : 2))}
                stroke="var(--line-strong)"
                strokeWidth={i % 5 === 0 ? 1.4 : 0.8}
              />
            )
          })}
          <circle cx="62" cy="62" r={radius} fill="none" stroke="var(--surface-3)" strokeWidth="5" />
          <circle
            cx="62" cy="62" r={radius} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round"
            strokeDasharray={`${(pct / 100) * circumference} ${circumference}`}
            style={{ transition: 'stroke-dasharray .6s cubic-bezier(.22,.68,.32,1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="hr-num text-[30px] font-semibold leading-none" style={{ color }}>
            {known ? value : '—'}
          </span>
          <span className="hr-eyebrow mt-1.5">{label}</span>
        </div>
      </div>
      {caption && <span className="hr-sub text-center text-[11px]">{caption}</span>}
    </div>
  )
}

/* ────────────────────────────────────────────────────── tables ── */

export function Table({ columns, children, scroll = false }) {
  return (
    <div className={scroll ? 'hr-table-wrap' : 'overflow-x-auto'}>
      <table className="hr-table">
        <thead>
          <tr>{columns.map(col => <th key={col}>{col}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

/* ─────────────────────────────────────────────────────── states ── */

export function ErrorBanner({ error, onDismiss }) {
  if (!error) return null
  const message = typeof error === 'string' ? error : error.message
  const code = typeof error === 'object' ? error.code : null
  return (
    <div className="hr-card hr-rail hr-rail-red mt-4 flex items-start gap-2.5 p-3.5">
      <AlertCircle className="mt-px h-4 w-4 shrink-0" style={{ color: 'var(--red)' }} />
      <div className="min-w-0 flex-1">
        <p className="text-[12.5px] font-semibold" style={{ color: 'var(--red)' }}>{message}</p>
        {code && <p className="hr-mono mt-1 text-[var(--ink-3)]">{code}</p>}
      </div>
      {onDismiss && <button onClick={onDismiss} className="hr-btn hr-btn-ghost hr-btn-sm">Dismiss</button>}
    </div>
  )
}

export function Note({ tone = 'blue', title, children, icon: Icon }) {
  return (
    <div className={`hr-card hr-rail hr-rail-${tone} p-3.5`}>
      <div className="flex items-start gap-2.5">
        {Icon && <Icon className="mt-px h-4 w-4 shrink-0" style={{ color: toneColor(tone) }} />}
        <p className="hr-sub">
          {title && <span className="font-semibold text-[var(--ink)]">{title} </span>}
          {children}
        </p>
      </div>
    </div>
  )
}

export function EmptyState({ icon: Icon = Inbox, title, hint, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-[4px] border border-[var(--line)] bg-[var(--surface-2)]">
        <Icon className="h-[18px] w-[18px] text-[var(--ink-3)]" />
      </div>
      <p className="mt-3.5 text-[13px] font-semibold text-[var(--ink)]">{title}</p>
      {hint && <p className="hr-sub mt-1.5 max-w-md">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Spinner({ label = 'Loading' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-[12.5px] text-[var(--ink-2)]">
      <Loader2 className="h-4 w-4 animate-spin" style={{ color: 'var(--accent)' }} />
      {label}<span className="hr-num">…</span>
    </div>
  )
}

/* ──────────────────────────────────────────────────────── forms ── */

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="hr-label">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[10.5px] leading-snug text-[var(--ink-3)]">{hint}</span>}
    </label>
  )
}

export function Row({ label, children }) {
  return (
    <div className="hr-kv">
      <span className="hr-kv-key">{label}</span>
      <span className="hr-kv-val">{children}</span>
    </div>
  )
}

/**
 * Coverage is load-bearing for honesty: a high score with low coverage means
 * no evidence, not a clean record, so it gets its own component.
 */
export function CoverageNote({ coverage }) {
  if (!coverage) return null
  const pct = coverage.coverage_pct ?? 0
  const tone = pct >= 75 ? 'green' : pct >= 40 ? 'amber' : 'red'
  const checks = Object.entries(coverage.checks ?? {})
  return (
    <div className={`hr-card hr-rail hr-rail-${tone} p-3.5`}>
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="hr-num text-[15px] font-semibold" style={{ color: toneColor(tone) }}>
          {pct}%
        </span>
        <span className="hr-eyebrow">evidence coverage</span>
        <span className="text-[11.5px] text-[var(--ink-2)]">
          {coverage.checks_performed} of {coverage.checks_available} checks run
        </span>
      </div>
      {checks.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {checks.map(([name, done]) => (
            <Badge key={name} tone={done ? 'green' : 'grey'} dot>
              {name.replace(/_/g, ' ')}
            </Badge>
          ))}
        </div>
      )}
      <p className="hr-sub mt-2.5">{coverage.caveat}</p>
    </div>
  )
}
