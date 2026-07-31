/**
 * Module 10 — Data Axle Trust & Git-Forensics Fraud Guard.
 * Wired to /api/v1/trust. HackerRank-flavoured layout.
 */

import { useCallback, useEffect, useState } from 'react'
import {
  GitCommit, Hash, Users, ShieldAlert, RefreshCw, Search, Upload, Info, FileCheck2, Loader2,
} from 'lucide-react'
import {
  Badge, Card, CoverageNote, EmptyState, ErrorBanner, Field, Note, PageHeader, Row,
  ScoreRing, SectionLabel, Segments, Spinner, Stat, Table, Tabs, Toolbar, scoreTone, toneColor,
} from './hr/UI'
import * as trust from '../lib/trustApi'

const TABS = [
  { id: 'authenticity', label: 'Authenticity' },
  { id: 'forensics', label: 'Git-Forensics' },
  { id: 'certificates', label: 'Certificates' },
  { id: 'duplicates', label: 'Duplicate Profiles' },
]

const fmt = (n) => (n === null || n === undefined ? '—' : n)

function SignalPill({ label, value }) {
  return (
    <span className="flex items-baseline gap-1.5">
      <span className="hr-num text-[14px] font-semibold text-[var(--ink)]">{value}</span>
      <span className="hr-eyebrow">{label}</span>
    </span>
  )
}

function Divider() {
  return <span className="h-3.5 w-px bg-[var(--line-strong)]" />
}

export default function FraudGuard({ darkMode = true }) {
  const [tab, setTab] = useState('authenticity')
  const [caps, setCaps] = useState(null)
  const [overview, setOverview] = useState(null)
  const [error, setError] = useState(null)

  const refreshOverview = useCallback(async () => {
    try {
      setOverview(await trust.getOverview({ limit: 20 }))
    } catch (err) {
      setError(err)
    }
  }, [])

  useEffect(() => {
    trust.getCapabilities().then(setCaps).catch(setError)
    refreshOverview()
  }, [refreshOverview])

  return (
    <div className={`hr-scope ${darkMode ? 'hr-dark' : ''} view-enter`}>
      <PageHeader
        badge="Module 10 · Trust Engine"
        title="Fraud Guard & Git-Forensics"
        subtitle="Aggregates integrity signals from every module, then adds commit-velocity forensics and cryptographic certificate checks. Every output is an advisory risk signal — never an automatic rejection."
        actions={
          <button onClick={refreshOverview} className="hr-btn hr-btn-ghost hr-btn-sm">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        }
        meta={
          overview && (
            <Toolbar>
              <SignalPill label="Scored" value={overview.candidates_scored} />
              <Divider />
              <SignalPill label="Signals" value={overview.total_signals} />
              <Divider />
              {['clear', 'low', 'medium', 'high'].map(sev => (
                <Badge key={sev} tone={trust.RISK_TONE[sev]} dot>
                  {sev} {overview.by_severity?.[sev] ?? 0}
                </Badge>
              ))}
              <span className="ml-auto flex items-center gap-1.5 text-[11px] text-[var(--ink-3)]">
                <span className="hr-dot" style={{ color: caps?.git_forensics.github_token_configured ? 'var(--accent)' : 'var(--amber)' }} />
                GitHub {caps?.git_forensics.rate_limit_per_hour ?? '—'}/hr
              </span>
            </Toolbar>
          )
        }
      />

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      {caps && !caps.git_forensics.github_token_configured && (
        <div className="mt-4">
          <Note tone="amber" icon={Info} title="No GITHUB_TOKEN configured.">
            GitHub allows {caps.git_forensics.rate_limit_per_hour} requests/hour unauthenticated and
            forensics spends one per commit — roughly two runs an hour before a rate limit.
          </Note>
        </div>
      )}

      <div className="mt-5">
        <Tabs tabs={TABS} active={tab} onChange={setTab} />
      </div>

      <div className="mt-5 space-y-5">
        {tab === 'authenticity' && <AuthenticityTab overview={overview} onError={setError} onChanged={refreshOverview} />}
        {tab === 'forensics' && <ForensicsTab onError={setError} onChanged={refreshOverview} />}
        {tab === 'certificates' && <CertificatesTab caps={caps} onError={setError} onChanged={refreshOverview} />}
        {tab === 'duplicates' && <DuplicatesTab onError={setError} onChanged={refreshOverview} />}
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────── Authenticity ── */

function AuthenticityTab({ overview, onError, onChanged }) {
  const [candidateId, setCandidateId] = useState('')
  const [record, setRecord] = useState(null)
  const [signals, setSignals] = useState([])
  const [busy, setBusy] = useState(false)

  const load = async (id, { recompute = false, withSummary = false } = {}) => {
    const target = (id || '').trim()
    if (!target) return
    setBusy(true)
    try {
      const result = recompute
        ? await trust.recomputeAuthenticity(target, { withSummary })
        : await trust.getAuthenticity(target)
      setRecord(result)
      setSignals(await trust.listCandidateSignals(target))
      onChanged()
    } catch (err) {
      onError(err)
      setRecord(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Card title="Candidate Authenticity Score" subtitle="Weighted aggregation of every signal recorded for a candidate.">
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => { e.preventDefault(); load(candidateId) }}
        >
          <div className="min-w-[240px] flex-1">
            <Field label="Candidate ID">
              <input
                className="hr-input"
                value={candidateId}
                onChange={e => setCandidateId(e.target.value)}
                placeholder="e.g. cand-aayush"
              />
            </Field>
          </div>
          <button type="submit" disabled={busy || !candidateId.trim()} className="hr-btn hr-btn-primary">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Look up
          </button>
          <button
            type="button"
            disabled={busy || !candidateId.trim()}
            onClick={() => load(candidateId, { recompute: true })}
            className="hr-btn hr-btn-ghost"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Recompute
          </button>
          <button
            type="button"
            disabled={busy || !candidateId.trim()}
            onClick={() => load(candidateId, { recompute: true, withSummary: true })}
            className="hr-btn hr-btn-ghost"
            title="Costs one Gemini call"
          >
            AI summary
          </button>
        </form>

        {record && (
          <div className="mt-5 border-t border-[var(--line)] pt-5">
            <div className="flex flex-col gap-7 sm:flex-row sm:items-center">
              <ScoreRing
                value={record.score}
                label="Authentic"
                tone={trust.RISK_TONE[record.severity]}
                caption={`${record.signals_considered} signal${record.signals_considered === 1 ? '' : 's'}`}
              />
              <div className="min-w-0 flex-1 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={trust.RISK_TONE[record.severity] ?? 'grey'} dot>{record.severity} risk</Badge>
                  <Badge tone="grey">{record.recommendation.replace(/_/g, ' ')}</Badge>
                  <Badge tone={record.summary_source === 'gemini' ? 'blue' : 'grey'}>
                    {record.summary_source}
                  </Badge>
                </div>
                <p className="hr-sub">{record.summary}</p>
                <div>
                  <SectionLabel>risk level</SectionLabel>
                  <Segments value={record.score} tone={trust.RISK_TONE[record.severity]} segments={20} />
                </div>
              </div>
            </div>

            <div className="mt-4">
              <CoverageNote coverage={record.coverage} />
            </div>

            {record.deductions.length > 0 && (
              <div className="mt-4">
                <div className="hr-eyebrow mb-2">Score deductions</div>
                <Table columns={['Signal', 'Severity', 'Occurrences', 'Points', 'Example']}>
                  {record.deductions.map(d => (
                    <tr key={d.signal_type}>
                      <td className="font-medium">{d.signal_type.replace(/_/g, ' ')}</td>
                      <td><Badge tone={trust.SEVERITY_TONE[d.worst_severity] ?? 'grey'}>{d.worst_severity}</Badge></td>
                      <td className="hr-num">{d.occurrences}</td>
                      <td className="hr-num text-[13px] font-semibold" style={{ color: 'var(--red)' }}>
                        −{d.points}
                      </td>
                      <td className="max-w-[420px] text-[12px] text-[var(--ink-2)]">{d.example}</td>
                    </tr>
                  ))}
                </Table>
              </div>
            )}

            {signals.length > 0 && (
              <div className="mt-5">
                <div className="hr-eyebrow mb-2">Raw signals ({signals.length})</div>
                <Table columns={['Module', 'Type', 'Severity', 'Source', 'Detail']}>
                  {signals.map(s => (
                    <tr key={s.id}>
                      <td className="hr-mono text-[11px]">{s.module}</td>
                      <td className="font-medium">{s.signal_type.replace(/_/g, ' ')}</td>
                      <td><Badge tone={trust.SEVERITY_TONE[s.severity] ?? 'grey'}>{s.severity}</Badge></td>
                      <td><Badge tone={s.source === 'ai' ? 'blue' : 'grey'}>{s.source === 'ai' ? 'AI' : 'computed'}</Badge></td>
                      <td className="max-w-[420px] text-[12px] text-[var(--ink-2)]">{s.detail}</td>
                    </tr>
                  ))}
                </Table>
              </div>
            )}
          </div>
        )}
      </Card>

      {overview && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Candidates scored" value={overview.candidates_scored} tone="grey" />
            <Stat label="Signals aggregated" value={overview.total_signals} tone="grey" />
            <Stat label="Clear" value={overview.by_severity?.clear ?? 0} tone="green" />
            <Stat
              label="Needs review"
              value={(overview.by_severity?.medium ?? 0) + (overview.by_severity?.high ?? 0)}
              tone="amber"
            />
          </div>

          <Card
            title="Lowest authenticity"
            subtitle="Ranked ascending. These are candidates to look at, not candidates to reject."
            padded={overview.needs_review.length === 0}
          >
            {overview.needs_review.length === 0 ? (
              <EmptyState icon={ShieldAlert} title="No candidates scored yet"
                hint="Run a check on the other tabs, then recompute a candidate's score." />
            ) : (
              <Table columns={['Candidate', 'Score', 'Risk', 'Level', 'Recommendation', 'Signals', 'Coverage']}>
                {overview.needs_review.map(row => (
                  <tr key={row.candidate_id}>
                    <td className="hr-mono">{row.candidate_id}</td>
                    <td className="hr-num text-[14px] font-semibold"
                        style={{ color: toneColor(trust.RISK_TONE[row.severity]) }}>
                      {row.score}
                    </td>
                    <td><Badge tone={trust.RISK_TONE[row.severity] ?? 'grey'} dot>{row.severity}</Badge></td>
                    <td className="w-[110px]"><Segments value={row.score} segments={10}
                        tone={trust.RISK_TONE[row.severity]} /></td>
                    <td className="text-[12px]">{row.recommendation.replace(/_/g, ' ')}</td>
                    <td className="hr-num">{row.signals_considered}</td>
                    <td className="hr-num">{fmt(row.coverage_pct)}%</td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>

          {Object.keys(overview.signals_by_type ?? {}).length > 0 && (
            <Card title="Signals by type">
              <div className="space-y-2.5">
                {Object.entries(overview.signals_by_type).map(([type, count]) => {
                  const max = Math.max(...Object.values(overview.signals_by_type))
                  return (
                    <div key={type} className="flex items-center gap-3">
                      <span className="w-[230px] shrink-0 text-[12px] text-[var(--ink)]">
                        {type.replace(/_/g, ' ')}
                      </span>
                      <div className="hr-meter flex-1">
                        <span style={{ width: `${(count / max) * 100}%`, background: 'var(--blue)' }} />
                      </div>
                      <span className="hr-mono w-8 text-right text-[12px]">{count}</span>
                    </div>
                  )
                })}
              </div>
            </Card>
          )}
        </>
      )}
    </>
  )
}

/* ───────────────────────────────────────────── Forensics ── */

function ForensicsTab({ onError, onChanged }) {
  const [form, setForm] = useState({ repo: '', candidateId: '', submissionId: '', maxCommits: 20 })
  const [result, setResult] = useState(null)
  const [runs, setRuns] = useState([])
  const [busy, setBusy] = useState(false)

  const loadRuns = useCallback(async () => {
    try {
      setRuns(await trust.listGitForensics({ limit: 10 }))
    } catch { /* supplementary */ }
  }, [])

  useEffect(() => { loadRuns() }, [loadRuns])

  const run = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const data = await trust.runGitForensics({
        repo: form.repo,
        candidateId: form.candidateId,
        submissionId: form.submissionId,
        maxCommits: Number(form.maxCommits) || undefined,
      })
      setResult(data)
      loadRuns()
      onChanged()
    } catch (err) {
      onError(err)
    } finally {
      setBusy(false)
    }
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  return (
    <>
      <Card
        title="Commit velocity analysis"
        subtitle="Δt = t[i+1] − t[i] against hand-written lines added. Vendored files, merges and the initial commit are handled separately to avoid false positives."
      >
        <form onSubmit={run} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Repository" hint="GitHub URL or owner/repo">
            <input className="hr-input" value={form.repo} onChange={set('repo')} placeholder="octocat/Spoon-Knife" required />
          </Field>
          <Field label="Candidate ID (optional)">
            <input className="hr-input" value={form.candidateId} onChange={set('candidateId')} placeholder="cand-aayush" />
          </Field>
          <Field label="Submission key (optional)" hint="Links the result to Module 11">
            <input className="hr-input" value={form.submissionId} onChange={set('submissionId')} placeholder="team-meditriage" />
          </Field>
          <Field label="Max commits" hint="One API call each">
            <input className="hr-input" type="number" min="5" max="100" value={form.maxCommits} onChange={set('maxCommits')} />
          </Field>
          <div className="sm:col-span-2 lg:col-span-4">
            <button type="submit" disabled={busy || !form.repo.trim()} className="hr-btn hr-btn-primary">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <GitCommit className="h-4 w-4" />}
              {busy ? 'Analysing commits…' : 'Run forensics'}
            </button>
          </div>
        </form>
      </Card>

      {result && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              label="Organic score"
              value={fmt(result.organic_score)}
              unit={result.organic_score !== null ? '/100' : ''}
              meter={result.organic_score ?? 0}
              tone={result.organic_score === null ? undefined : result.organic_score >= 75 ? 'green' : result.organic_score >= 45 ? 'amber' : 'red'}
              hint={result.organic_score === null ? 'Empty repository — no commits to judge' : undefined}
            />
            <Stat label="Commits analysed" value={result.commits_analyzed} hint={`${result.contributors} contributor(s)`} />
            <Stat label="Code dumps" value={result.dump_commits} tone={result.dump_commits > 0 ? 'red' : 'green'} />
            <Stat
              label="Signatures verified"
              value={`${result.verified_signatures}/${result.commits_analyzed}`}
              hint={`${result.signature.verified_pct}% — unsigned commits are normal`}
            />
          </div>

          <Card title={`Findings — ${result.repo_full_name}`} subtitle={`Branch ${result.default_branch} · history spans ${result.history_span_hours}h`}>
            {result.findings.length === 0 ? (
              <EmptyState icon={FileCheck2} title="No integrity findings"
                hint="Commit pattern looks consistent with organic development." />
            ) : (
              <Table columns={['Severity', 'Type', 'Detail']}>
                {result.findings.map((f, i) => (
                  <tr key={i}>
                    <td><Badge tone={trust.SEVERITY_TONE[f.severity] ?? 'grey'}>{f.severity}</Badge></td>
                    <td className="font-medium">{f.type.replace(/_/g, ' ')}</td>
                    <td className="text-[12px] text-[var(--ink-2)]">{f.detail}</td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>

          <Card title="Commit timeline" subtitle="Oldest first. Δt is the gap from the previous commit." padded={false}>
            <Table columns={['SHA', 'Author', 'Δt', 'Source lines', 'Files', 'Verdict', 'Message']}>
              {result.velocity.map(row => (
                <tr key={row.sha}>
                  <td className="hr-mono">{row.sha}</td>
                  <td className="text-[12px]">{row.author || '—'}</td>
                  <td className="hr-mono text-[11px]">
                    {row.delta_seconds === null ? 'initial' : `${formatDelta(row.delta_seconds)}`}
                  </td>
                  <td className="hr-mono">+{row.source_additions}</td>
                  <td className="hr-mono">{row.files_changed}</td>
                  <td>
                    {row.severity === 'ok'
                      ? <Badge tone="green">ok</Badge>
                      : <Badge tone={trust.SEVERITY_TONE[row.severity] ?? 'grey'}>{row.severity}</Badge>}
                  </td>
                  <td className="max-w-[280px] truncate text-[12px] text-[var(--ink-2)]">{row.message}</td>
                </tr>
              ))}
            </Table>
          </Card>
        </>
      )}

      {runs.length > 0 && (
        <Card title="Recent runs" padded={false}>
          <Table columns={['Repository', 'Candidate', 'Commits', 'Organic', 'Dumps', 'Analysed']}>
            {runs.map(r => (
              <tr key={r.id} className="cursor-pointer" onClick={() => setResult(r)}>
                <td className="hr-mono">{r.repo_full_name}</td>
                <td className="text-[12px]">{r.candidate_id || '—'}</td>
                <td>{r.commits_analyzed}</td>
                <td className="font-semibold">{fmt(r.organic_score)}</td>
                <td>{r.dump_commits}</td>
                <td className="text-[12px] text-[var(--ink-3)]">{new Date(r.analyzed_at).toLocaleString()}</td>
              </tr>
            ))}
          </Table>
        </Card>
      )}
    </>
  )
}

function formatDelta(seconds) {
  if (seconds < 90) return `${Math.round(seconds)}s`
  if (seconds < 5400) return `${(seconds / 60).toFixed(1)}m`
  if (seconds < 172800) return `${(seconds / 3600).toFixed(1)}h`
  return `${(seconds / 86400).toFixed(1)}d`
}

/* ────────────────────────────────────────── Certificates ── */

function CertificatesTab({ caps, onError, onChanged }) {
  const [file, setFile] = useState(null)
  const [form, setForm] = useState({ candidateId: '', issuer: '', credentialId: '', holder: '' })
  const [result, setResult] = useState(null)
  const [issuers, setIssuers] = useState(null)
  const [list, setList] = useState([])
  const [busy, setBusy] = useState(false)

  const reload = useCallback(async () => {
    try {
      setList(await trust.listCertificates({ limit: 20 }))
    } catch { /* supplementary */ }
  }, [])

  useEffect(() => {
    trust.listIssuers().then(setIssuers).catch(() => {})
    reload()
  }, [reload])

  const submit = async (e) => {
    e.preventDefault()
    if (!file) return
    setBusy(true)
    try {
      const data = await trust.verifyCertificate(file, form)
      setResult(data)
      reload()
      onChanged()
    } catch (err) {
      onError(err)
    } finally {
      setBusy(false)
    }
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  return (
    <>
      <Note tone="blue" icon={Info} title="Measured limitation.">
        Coursera returns HTTP 200 and echoes a fabricated ID back in the page body; Credly returns an
        empty JS shell. An HTTP probe can prove a credential <em>absent</em> (a real 404) but cannot
        prove one valid, so nothing is auto-marked verified. The actionable outcomes are
        “not found at issuer” and “same file as another candidate”.
      </Note>

      <Card title="Verify a certificate" subtitle="SHA-256 fingerprint plus an issuer-verifier probe where one exists.">
        <form onSubmit={submit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Certificate file" hint="PDF, PNG, JPG or WEBP · max 10MB">
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                onChange={e => setFile(e.target.files?.[0] ?? null)}
                className="hr-input"
              />
            </Field>
            <Field label="Candidate ID">
              <input className="hr-input" value={form.candidateId} onChange={set('candidateId')} placeholder="cand-aayush" />
            </Field>
            <Field label="Issuer">
              <select className="hr-select" value={form.issuer} onChange={set('issuer')}>
                <option value="">Auto-detect</option>
                {(issuers?.issuers ?? []).map(i => (
                  <option key={i.key} value={i.key}>
                    {i.name}{i.has_public_verifier ? '' : ' (manual review)'}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Credential ID">
              <input className="hr-input hr-mono" value={form.credentialId} onChange={set('credentialId')} placeholder="ABC123XYZ" />
            </Field>
          </div>
          <button type="submit" disabled={busy || !file} className="hr-btn hr-btn-primary">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {busy ? 'Verifying…' : 'Hash & verify'}
          </button>
        </form>

        {result && (
          <div className="mt-5 border-t border-[var(--line)] pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={trust.CERT_STATUS_TONE[result.status] ?? 'grey'}>
                {trust.CERT_STATUS_LABEL[result.status] ?? result.status}
              </Badge>
              {result.requires_manual_review && <Badge tone="amber">Manual review required</Badge>}
              <Badge tone="grey">{result.issuer}</Badge>
            </div>
            <div className="mt-3 grid gap-x-8 sm:grid-cols-2">
              <Row label="SHA-256"><span className="hr-mono text-[11px]">{result.file_sha256.slice(0, 32)}…</span></Row>
              <Row label="Credential ID"><span className="hr-mono">{result.credential_id || '—'}</span></Row>
              <Row label="Public verifier">{result.has_public_verifier ? 'yes' : 'no'}</Row>
              <Row label="File size">{(result.file_size_bytes / 1024).toFixed(1)} KB</Row>
            </div>
            {result.evidence?.conclusion && (
              <p className="hr-sub mt-2">{result.evidence.conclusion}</p>
            )}
          </div>
        )}
      </Card>

      <Card title="Submitted certificates" padded={false}>
        {list.length === 0 ? (
          <EmptyState icon={Hash} title="No certificates submitted yet" />
        ) : (
          <Table columns={['File', 'Candidate', 'Issuer', 'Credential', 'Status', 'SHA-256']}>
            {list.map(c => (
              <tr key={c.id}>
                <td className="max-w-[200px] truncate font-medium">{c.filename}</td>
                <td className="hr-mono text-[12px]">{c.candidate_id || '—'}</td>
                <td className="text-[12px]">{c.issuer}</td>
                <td className="hr-mono text-[11px]">{c.credential_id || '—'}</td>
                <td>
                  <Badge tone={trust.CERT_STATUS_TONE[c.status] ?? 'grey'}>
                    {trust.CERT_STATUS_LABEL[c.status] ?? c.status}
                  </Badge>
                </td>
                <td className="hr-mono text-[11px] text-[var(--ink-3)]">{c.file_sha256.slice(0, 16)}…</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      {caps && (
        <Card title="Issuers with a public verifier">
          <div className="flex flex-wrap gap-2">
            {caps.certificates.issuers_with_public_verifier.map(name => (
              <Badge key={name} tone="green">{name}</Badge>
            ))}
          </div>
          <p className="hr-sub mt-3">{caps.certificates.note}</p>
        </Card>
      )}
    </>
  )
}

/* ─────────────────────────────────────────── Duplicates ── */

function DuplicatesTab({ onError, onChanged }) {
  const [form, setForm] = useState({
    candidateId: '', fullName: '', email: '', phone: '', githubUsername: '', resumeText: '',
  })
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      setResult(await trust.scanDuplicates(form))
      onChanged()
    } catch (err) {
      onError(err)
    } finally {
      setBusy(false)
    }
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  return (
    <>
      <Card
        title="Duplicate profile scan"
        subtitle="Exact matching on normalised email (Gmail dots and +tags folded), phone (last 10 digits) and GitHub handle, plus fuzzy name and resume overlap."
      >
        <form onSubmit={submit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Candidate ID *">
              <input className="hr-input" value={form.candidateId} onChange={set('candidateId')} required placeholder="cand-a" />
            </Field>
            <Field label="Full name">
              <input className="hr-input" value={form.fullName} onChange={set('fullName')} placeholder="Priya Sharma" />
            </Field>
            <Field label="Email">
              <input className="hr-input" value={form.email} onChange={set('email')} placeholder="priya.sharma@gmail.com" />
            </Field>
            <Field label="Phone">
              <input className="hr-input" value={form.phone} onChange={set('phone')} placeholder="+91 98765 43210" />
            </Field>
            <Field label="GitHub username">
              <input className="hr-input" value={form.githubUsername} onChange={set('githubUsername')} placeholder="priyasharma" />
            </Field>
          </div>
          <Field label="Resume text (optional)" hint="Used for shingle overlap against other candidates">
            <textarea className="hr-textarea" rows={3} value={form.resumeText} onChange={set('resumeText')} />
          </Field>
          <button type="submit" disabled={busy || !form.candidateId.trim()} className="hr-btn hr-btn-primary">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Users className="h-4 w-4" />}
            {busy ? 'Scanning…' : 'Record & scan'}
          </button>
        </form>
      </Card>

      {result && (
        <Card
          title={`${result.duplicate_count} possible duplicate${result.duplicate_count === 1 ? '' : 's'}`}
          subtitle={`Compared against ${result.compared_against} other identit${result.compared_against === 1 ? 'y' : 'ies'} · ${result.similarity_method}`}
          padded={result.duplicate_count === 0}
        >
          {result.duplicate_count === 0 ? (
            <EmptyState icon={Users} title="No duplicates found" hint={result.note} />
          ) : (
            <Table columns={['Candidate', 'Confidence', 'Name match', 'Resume match', 'Reasons']}>
              {result.matches.map(m => (
                <tr key={m.candidate_id}>
                  <td className="hr-mono">{m.candidate_id}</td>
                  <td>
                    <Badge tone={m.confidence === 'exact' ? 'red' : m.confidence === 'strong' ? 'amber' : 'blue'}>
                      {m.confidence}
                    </Badge>
                  </td>
                  <td className="hr-mono">{m.name_similarity_pct}%</td>
                  <td className="hr-mono">{m.resume_similarity_pct}%</td>
                  <td className="text-[12px] text-[var(--ink-2)]">
                    <ul className="space-y-0.5">
                      {m.reasons.map((r, i) => <li key={i}>· {r}</li>)}
                    </ul>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      )}
    </>
  )
}
