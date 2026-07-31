/**
 * Module 12 — Hiring Analytics Dashboard.
 * Wired to /api/v1/analytics. HackerRank-flavoured layout.
 */

import { useCallback, useEffect, useState } from 'react'
import {
  RefreshCw, Loader2, Sparkles, Users, TrendingUp, Layers, Plus, ChevronRight,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'
import {
  Badge, Card, Delta, EmptyState, ErrorBanner, Field, Note, PageHeader, Row,
  SectionLabel, Spinner, Stat, Table, Tabs, Toolbar,
} from './hr/UI'
import * as analytics from '../lib/analyticsApi'
import { RISK_TONE } from '../lib/trustApi'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'funnel', label: 'Funnel' },
  { id: 'quality', label: 'Quality of Hire' },
  { id: 'pipeline', label: 'Pipeline Board' },
]

const fmt = (n) => (n === null || n === undefined ? '—' : n)

/** Recharts needs literal colours, so mirror the CSS tokens per theme. */
function chartTheme(dark) {
  return dark
    ? { grid: '#232a31', axis: '#626f7b', label: '#93a1ae', accent: '#3ddc84', blue: '#4c9aff', tooltipBg: '#161b20', tooltipLine: '#2e3740', ink: '#e8edf2' }
    : { grid: '#e3e7ea', axis: '#8a97a3', label: '#556575', accent: '#17a558', blue: '#1667cc', tooltipBg: '#ffffff', tooltipLine: '#d3d9de', ink: '#16202b' }
}

export default function HiringAnalytics({ darkMode = true }) {
  const [tab, setTab] = useState('overview')
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setBusy(true)
    try {
      setData(await analytics.getDashboard())
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  return (
    <div className={`hr-scope ${darkMode ? 'hr-dark' : ''} view-enter`}>
      <PageHeader
        badge="Module 12 · Reporting"
        title="Hiring Analytics"
        subtitle="Process health — how hiring is actually going, as distinct from who fits a given job. Every number is a live aggregate over what the other modules already store."
        actions={
          <button onClick={load} disabled={busy} className="hr-btn hr-btn-ghost hr-btn-sm">
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />} Refresh
          </button>
        }
      />

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      <div className="mt-5">
        <Tabs tabs={TABS} active={tab} onChange={setTab} />
      </div>

      <div className="mt-5 space-y-5">
        {!data && busy && <Spinner label="Aggregating…" />}
        {data && tab === 'overview' && <OverviewTab data={data} onError={setError} />}
        {data && tab === 'funnel' && <FunnelTab funnel={data.funnel} />}
        {data && tab === 'quality' && (
          <QualityTab quality={data.quality} skills={data.skill_demand} darkMode={darkMode} />
        )}
        {tab === 'pipeline' && <PipelineTab onError={setError} onChanged={load} />}
      </div>
    </div>
  )
}

/* ───────────────────────────────────────────── Overview ── */

function OverviewTab({ data, onError }) {
  const { funnel, sources, trust } = data
  const [snapshot, setSnapshot] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    analytics.getLatestSnapshot().then(setSnapshot).catch(() => setSnapshot(null))
  }, [])

  const snap = async (withNarrative) => {
    setBusy(true)
    try {
      setSnapshot(await analytics.createSnapshot({ withNarrative }))
    } catch (err) {
      onError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Candidates tracked" value={funnel.total_entered} hint={`${funnel.terminal.in_progress} still in progress`} />
        <Stat label="Hired" value={funnel.terminal.hired} tone="green"
          hint={funnel.overall_hire_rate_pct !== null ? `${funnel.overall_hire_rate_pct}% hire rate` : undefined} />
        <Stat label="Median time to hire" value={fmt(funnel.time_to_hire.median_days)} unit=" d"
          hint={`${funnel.time_to_hire.hires_measured} hire(s) measured`} />
        <Stat label="Avg authenticity" value={fmt(trust.average_authenticity)} unit="/100"
          meter={trust.average_authenticity ?? 0}
          hint={`${trust.candidates_scored} candidate(s) scored`} />
      </div>

      <Card
        title="Weekly narrative"
        subtitle="Cached in analytics_snapshots — generated on demand rather than per page load."
        actions={
          <>
            <button onClick={() => snap(false)} disabled={busy} className="hr-btn hr-btn-ghost hr-btn-sm">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />} Snapshot
            </button>
            <button onClick={() => snap(true)} disabled={busy} className="hr-btn hr-btn-primary hr-btn-sm" title="Costs one Gemini call">
              <Sparkles className="h-3.5 w-3.5" /> AI narrative
            </button>
          </>
        }
      >
        {snapshot ? (
          <>
            <p className="text-[13px] leading-relaxed text-[var(--ink)]">{snapshot.narrative}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge tone={snapshot.narrative_source === 'gemini' ? 'blue' : 'grey'}>
                {snapshot.narrative_source}
              </Badge>
              <span className="text-[11px] text-[var(--ink-3)]">
                generated {new Date(snapshot.generated_at).toLocaleString()}
              </span>
            </div>
          </>
        ) : (
          <EmptyState icon={Sparkles} title="No snapshot yet" hint="Create one to cache the current numbers." />
        )}
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Channels" subtitle="Where candidates come from, and which channels convert." padded={false}>
          {sources.channels.length === 0 ? (
            <EmptyState icon={Layers} title="No candidates tracked yet" />
          ) : (
            <Table columns={['Source', 'Candidates', 'Hired', 'In progress', 'Hire rate']}>
              {sources.channels.map(ch => (
                <tr key={ch.source}>
                  <td className="font-medium capitalize">{ch.source}</td>
                  <td>{ch.candidates}</td>
                  <td className="font-semibold text-[var(--accent)]">{ch.hired}</td>
                  <td>{ch.in_progress}</td>
                  <td className="hr-mono">{fmt(ch.hire_rate_pct)}%</td>
                </tr>
              ))}
            </Table>
          )}
        </Card>

        <Card title="Trust overview" subtitle="Aggregated from Module 10. Advisory only.">
          <div className="flex flex-wrap gap-2">
            {Object.entries(trust.by_severity ?? {}).map(([sev, count]) => (
              <Badge key={sev} tone={RISK_TONE[sev] ?? 'grey'}>{sev}: {count}</Badge>
            ))}
            {Object.keys(trust.by_severity ?? {}).length === 0 && (
              <span className="hr-sub">No candidates scored yet.</span>
            )}
          </div>

          {Object.keys(trust.top_signal_types ?? {}).length > 0 && (
            <div className="mt-4 space-y-2">
              <div className="hr-eyebrow">Top signal types</div>
              {Object.entries(trust.top_signal_types).map(([type, count]) => {
                const max = Math.max(...Object.values(trust.top_signal_types))
                return (
                  <div key={type} className="flex items-center gap-3">
                    <span className="w-[190px] shrink-0 text-[12px]">{type.replace(/_/g, ' ')}</span>
                    <div className="hr-meter flex-1">
                      <span style={{ width: `${(count / max) * 100}%`, background: 'var(--amber)' }} />
                    </div>
                    <span className="hr-mono w-6 text-right text-[12px]">{count}</span>
                  </div>
                )
              })}
            </div>
          )}

          {trust.needs_review?.length > 0 && (
            <div className="mt-4 border-t border-[var(--line)] pt-3">
              <div className="hr-eyebrow mb-2">Needs review</div>
              {trust.needs_review.map(r => (
                <Row key={r.candidate_id} label={r.candidate_id}>
                  <Badge tone={RISK_TONE[r.severity] ?? 'grey'}>{r.score} · {r.severity}</Badge>
                </Row>
              ))}
            </div>
          )}
          <p className="hr-sub mt-3">{trust.caveat}</p>
        </Card>
      </div>
    </>
  )
}

/* ─────────────────────────────────────────────── Funnel ── */

function FunnelTab({ funnel }) {
  const max = Math.max(1, ...funnel.stages.map(s => s.reached))

  return (
    <>
      <Card
        title="Hiring funnel"
        subtitle="“Reached” counts candidates who ever hit the stage, from transition history — so someone who has moved on still counts toward stages they passed through."
      >
        {funnel.total_entered === 0 ? (
          <EmptyState icon={TrendingUp} title="Nobody in the pipeline yet"
            hint="Add candidates from the Pipeline Board tab." />
        ) : (
          <div>
            <div className="mb-3 flex items-center gap-4 border-b border-[var(--line)] pb-2">
              <span className="hr-eyebrow w-[150px] shrink-0">stage</span>
              <span className="hr-eyebrow flex-1">reached</span>
              <span className="hr-eyebrow w-[92px] shrink-0 text-right">step conv.</span>
              <span className="hr-eyebrow w-[80px] shrink-0 text-right">here now</span>
            </div>
            <div className="space-y-1.5">
              {funnel.stages.map((stage, i) => {
                const drop = stage.conversion_from_previous_pct
                const leaking = drop !== null && drop < 70
                return (
                  <div key={stage.stage} className="group flex items-center gap-4 py-1">
                    <span className="w-[150px] shrink-0 text-[12.5px] font-medium">
                      <span className="hr-num mr-2 text-[10.5px] text-[var(--ink-3)]">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      {analytics.STAGE_LABELS[stage.stage]}
                    </span>
                    <div className="flex flex-1 items-center gap-3">
                      <div
                        className="hr-funnel-bar"
                        style={{
                          width: `${(stage.reached / max) * 100}%`,
                          background: leaking ? 'var(--amber)' : 'var(--accent)',
                        }}
                      />
                      <span className="hr-num text-[13px] font-semibold">{stage.reached}</span>
                    </div>
                    <span className="w-[92px] shrink-0 text-right">
                      {drop !== null ? (
                        <span
                          className="hr-num text-[12px] font-semibold"
                          style={{ color: leaking ? 'var(--amber)' : 'var(--ink-2)' }}
                        >
                          {drop}%
                        </span>
                      ) : (
                        <span className="text-[var(--ink-3)]">—</span>
                      )}
                    </span>
                    <span className="hr-num w-[80px] shrink-0 text-right text-[11px] text-[var(--ink-3)]">
                      {stage.currently_here > 0 ? stage.currently_here : '·'}
                    </span>
                  </div>
                )
              })}
            </div>
            <p className="hr-sub mt-4 border-t border-[var(--line)] pt-3 text-[11.5px]">
              Steps below 70% conversion are highlighted amber — that is where the pipeline leaks.
            </p>
          </div>
        )}
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Hired" value={funnel.terminal.hired} tone="green" />
        <Stat label="Rejected" value={funnel.terminal.rejected} tone="red" />
        <Stat label="In progress" value={funnel.terminal.in_progress} />
        <Stat label="Offer → hire" value={fmt(funnel.offer_to_hire_pct)} unit="%" tone="green" />
      </div>

      <Card title="Time to hire" subtitle="Days from entering the pipeline to being marked hired.">
        {funnel.time_to_hire.hires_measured === 0 ? (
          <EmptyState icon={TrendingUp} title="No completed hires yet" hint={funnel.time_to_hire.note} />
        ) : (
          <div className="grid gap-x-10 sm:grid-cols-2">
            <Row label="Hires measured">{funnel.time_to_hire.hires_measured}</Row>
            <Row label="Median">{funnel.time_to_hire.median_days} days</Row>
            <Row label="Mean">{funnel.time_to_hire.mean_days} days</Row>
            <Row label="Fastest → slowest">
              {funnel.time_to_hire.fastest_days} → {funnel.time_to_hire.slowest_days} days
            </Row>
          </div>
        )}
      </Card>
    </>
  )
}

/* ────────────────────────────────────────────── Quality ── */

function QualityTab({ quality, skills, darkMode }) {
  const t = chartTheme(darkMode)
  const metrics = [
    ['project_score', 'ProjectScore', 'Module 11'],
    ['authenticity', 'Authenticity', 'Module 10'],
    ['pitch_score', 'Pitch score', 'Module 9'],
  ]

  const chartData = (skills.skills ?? []).slice(0, 10).map(s => ({
    skill: s.skill,
    submissions: s.submissions,
    hires: s.among_hires,
  }))

  return (
    <>
      <Card
        title="Quality of hire"
        subtitle="Do the people we hire actually score better? This is the platform grading its own signal."
      >
        <Table columns={['Metric', 'Source', 'Hired avg', 'Not-hired avg', 'Delta']}>
          {metrics.map(([key, label, source]) => {
            const m = quality[key]
            return (
              <tr key={key}>
                <td className="font-medium">{label}</td>
                <td className="text-[12px] text-[var(--ink-2)]">{source}</td>
                <td>
                  <span className="hr-num text-[13.5px] font-semibold">{fmt(m.hired_avg)}</span>
                  <span className="hr-num ml-1.5 text-[10.5px] text-[var(--ink-3)]">n={m.hired_n}</span>
                </td>
                <td>
                  <span className="hr-num text-[13.5px]">{fmt(m.not_hired_avg)}</span>
                  <span className="hr-num ml-1.5 text-[10.5px] text-[var(--ink-3)]">n={m.not_hired_n}</span>
                </td>
                <td><Delta value={m.delta} /></td>
              </tr>
            )
          })}
        </Table>
        <p className="hr-sub mt-3">{quality.caveat}</p>

        {quality.missing_sources.length > 0 && (
          <div className="mt-3 border-t border-[var(--line)] pt-3">
            <div className="hr-eyebrow mb-2">Not yet available</div>
            <div className="flex flex-wrap gap-2">
              {quality.missing_sources.map(m => (
                <Badge key={m.metric} tone="grey">
                  {m.metric.replace(/_/g, ' ')} — {m.module.replace('_', ' ')}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Card
        title="Skill demand"
        subtitle={skills.note}
        padded={chartData.length === 0}
      >
        {chartData.length === 0 ? (
          <EmptyState icon={Layers} title="No submissions to analyse"
            hint="Skill demand is derived from Module 11 submission tech stacks." />
        ) : (
          <>
            <ResponsiveContainer width="100%" height={Math.max(180, chartData.length * 32)}>
              <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid horizontal={false} stroke={t.grid} />
                <XAxis
                  type="number" allowDecimals={false} stroke={t.grid}
                  tick={{ fill: t.axis, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                />
                <YAxis
                  type="category" dataKey="skill" width={118} stroke={t.grid}
                  tick={{ fill: t.label, fontSize: 11.5 }}
                />
                <Tooltip
                  cursor={{ fill: t.grid, fillOpacity: 0.5 }}
                  contentStyle={{
                    background: t.tooltipBg, border: `1px solid ${t.tooltipLine}`,
                    borderRadius: 3, fontSize: 11.5, color: t.ink,
                  }}
                  formatter={(v, name) => [v, name === 'submissions' ? 'Submissions' : 'Among hires']}
                />
                <Bar dataKey="submissions" fill={t.accent} radius={[0, 2, 2, 0]} barSize={11} />
                <Bar dataKey="hires" fill={t.blue} radius={[0, 2, 2, 0]} barSize={11} />
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-3 flex gap-4 text-[11px] text-[var(--ink-2)]">
              <span className="flex items-center gap-1.5">
                <span className="hr-dot" style={{ color: 'var(--accent)' }} /> All submissions
              </span>
              <span className="flex items-center gap-1.5">
                <span className="hr-dot" style={{ color: 'var(--blue)' }} /> Among hires
              </span>
            </div>
          </>
        )}
      </Card>
    </>
  )
}

/* ───────────────────────────────────────── Pipeline board ── */

function PipelineTab({ onError, onChanged }) {
  const [rows, setRows] = useState(null)
  const [form, setForm] = useState({ candidateId: '', jobId: 'job-ml-eng', submissionKey: '' })
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      setRows(await analytics.listPipeline({ limit: 200 }))
    } catch (err) {
      onError(err)
    }
  }, [onError])

  useEffect(() => { load() }, [load])

  const add = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await analytics.addToPipeline(form)
      setForm({ ...form, candidateId: '', submissionKey: '' })
      await load()
      onChanged()
    } catch (err) {
      onError(err)
    } finally {
      setBusy(false)
    }
  }

  const move = async (row, stage) => {
    try {
      await analytics.moveStage(row.candidate_id, row.job_id, stage)
      await load()
      onChanged()
    } catch (err) {
      onError(err)
    }
  }

  const allStages = [...analytics.STAGES, ...analytics.TERMINAL_STAGES]

  return (
    <>
      <Card title="Add to pipeline" subtitle="Idempotent per candidate and job. Every stage change is logged for the funnel.">
        <form onSubmit={add} className="grid gap-3 sm:grid-cols-4">
          <Field label="Candidate ID *">
            <input className="hr-input" value={form.candidateId} onChange={e => setForm({ ...form, candidateId: e.target.value })} required placeholder="cand-aayush" />
          </Field>
          <Field label="Job ID *">
            <input className="hr-input" value={form.jobId} onChange={e => setForm({ ...form, jobId: e.target.value })} required />
          </Field>
          <Field label="Submission key" hint="Attributes them to the hackathon channel">
            <input className="hr-input hr-mono" value={form.submissionKey} onChange={e => setForm({ ...form, submissionKey: e.target.value })} placeholder="team-meditriage" />
          </Field>
          <div className="flex items-end">
            <button type="submit" disabled={busy || !form.candidateId.trim()} className="hr-btn hr-btn-primary">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add
            </button>
          </div>
        </form>
      </Card>

      <Card title="Pipeline board" subtitle="Change a stage to feed the funnel." padded={false}>
        {!rows ? <Spinner /> : rows.length === 0 ? (
          <EmptyState icon={Users} title="Pipeline is empty" hint="Add a candidate above." />
        ) : (
          <Table columns={['Candidate', 'Job', 'Source', 'Current stage', 'History', 'Move to']}>
            {rows.map(row => (
              <tr key={row.id}>
                <td className="hr-mono text-[12px]">{row.candidate_id}</td>
                <td className="text-[12px]">{row.job_id}</td>
                <td><Badge tone="grey">{row.source}</Badge></td>
                <td>
                  <Badge tone={analytics.STAGE_TONE[row.stage] ?? 'grey'}>
                    {analytics.STAGE_LABELS[row.stage] ?? row.stage}
                  </Badge>
                </td>
                <td className="text-[11px] text-[var(--ink-3)]">
                  {row.transitions.length} step{row.transitions.length === 1 ? '' : 's'}
                </td>
                <td>
                  <select
                    className="hr-select w-auto text-[12px]"
                    value={row.stage}
                    onChange={e => move(row, e.target.value)}
                  >
                    {allStages.map(s => (
                      <option key={s} value={s}>{analytics.STAGE_LABELS[s]}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  )
}
