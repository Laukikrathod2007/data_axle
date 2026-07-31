/**
 * Module 11 — Hackathon-to-Hiring Pipeline.
 * Wired to /api/v1/hackathon. HackerRank-flavoured layout.
 */

import { useCallback, useEffect, useState } from 'react'
import {
  Trophy, Users, Mail, RefreshCw, Loader2, ShieldCheck, Send, Check, X, Lock,
} from 'lucide-react'
import {
  Badge, Card, EmptyState, ErrorBanner, Field, PageHeader, Row, ScoreRing,
  SectionLabel, Segments, Spinner, Table, Tabs, Toolbar,
} from './hr/UI'
import * as hack from '../lib/hackathonApi'
import { RISK_TONE } from '../lib/trustApi'

const TABS = [
  { id: 'leaderboard', label: 'Leaderboard' },
  { id: 'performers', label: 'Top Performers' },
  { id: 'offers', label: 'Offer Drafts' },
  { id: 'setup', label: 'Event Setup' },
]

const fmt = (n) => (n === null || n === undefined ? '—' : n)

export default function HackathonPipeline({ darkMode = true }) {
  const [tab, setTab] = useState('leaderboard')
  const [events, setEvents] = useState([])
  const [eventRef, setEventRef] = useState('')
  const [caps, setCaps] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadEvents = useCallback(async () => {
    try {
      const list = await hack.listEvents()
      setEvents(list)
      setEventRef(prev => prev || (list[0]?.slug ?? ''))
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    hack.getCapabilities().then(setCaps).catch(() => {})
    loadEvents()
  }, [loadEvents])

  return (
    <div className={`hr-scope ${darkMode ? 'hr-dark' : ''} view-enter`}>
      <PageHeader
        badge="Module 11 · Pipeline"
        title="Hackathon-to-Hiring"
        subtitle="Turns competition results into recruiter shortlists. ProjectScore aggregates pitch quality, technical execution and verified skills, renormalising weights over whatever data exists."
        actions={
          events.length > 0 && (
            <select className="hr-select w-auto" value={eventRef} onChange={e => setEventRef(e.target.value)}>
              {events.map(ev => <option key={ev.id} value={ev.slug}>{ev.name}</option>)}
            </select>
          )
        }
      />

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      {caps && (
        <div className="mt-4">
          <Toolbar>
            <span className="hr-eyebrow">ProjectScore</span>
            <span className="hr-mono text-[var(--ink-3)]">
              pitch·0.5 + technical·0.3 + skills·0.2
            </span>
            <span className="h-3.5 w-px bg-[var(--line-strong)]" />
            {Object.entries(caps.components).map(([key, comp]) => (
              <Badge key={key} tone={comp.available ? 'green' : 'grey'} dot>
                {hack.COMPONENT_LABELS[key] ?? key}
              </Badge>
            ))}
            <span className="ml-auto text-[11px] text-[var(--ink-3)]">
              weights renormalise over available inputs
            </span>
          </Toolbar>
        </div>
      )}

      <div className="mt-5">
        <Tabs tabs={TABS} active={tab} onChange={setTab} />
      </div>

      <div className="mt-5 space-y-5">
        {loading && <Spinner />}
        {!loading && events.length === 0 && tab !== 'setup' && (
          <Card>
            <EmptyState
              icon={Trophy}
              title="No hackathon events yet"
              hint="Create an event and add submissions to get started."
              action={<button onClick={() => setTab('setup')} className="hr-btn hr-btn-primary hr-btn-sm">Go to Event Setup</button>}
            />
          </Card>
        )}
        {!loading && eventRef && tab === 'leaderboard' && (
          <LeaderboardTab eventRef={eventRef} onError={setError} />
        )}
        {!loading && eventRef && tab === 'performers' && (
          <PerformersTab eventRef={eventRef} onError={setError} />
        )}
        {tab === 'offers' && <OffersTab onError={setError} />}
        {tab === 'setup' && <SetupTab eventRef={eventRef} onError={setError} onEventsChanged={loadEvents} />}
      </div>
    </div>
  )
}

/* ───────────────────────────────────────── Leaderboard ── */

function LeaderboardTab({ eventRef, onError }) {
  const [board, setBoard] = useState(null)
  const [recruiterView, setRecruiterView] = useState(true)
  const [busy, setBusy] = useState(false)
  const [expanded, setExpanded] = useState(null)

  const load = useCallback(async () => {
    try {
      setBoard(await hack.getLeaderboard(eventRef, { recruiterView }))
    } catch (err) {
      onError(err)
    }
  }, [eventRef, recruiterView, onError])

  useEffect(() => { load() }, [load])

  const rank = async () => {
    setBusy(true)
    try {
      await hack.rankEvent(eventRef)
      await load()
    } catch (err) {
      onError(err)
    } finally {
      setBusy(false)
    }
  }

  if (!board) return <Spinner />

  return (
    <>
      <Card
        title="Team rankings"
        subtitle={board.ranked ? board.note : 'Rank the event to compute ProjectScore and innovation.'}
        actions={
          <>
            <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[var(--ink-2)]">
              <input type="checkbox" checked={recruiterView} onChange={e => setRecruiterView(e.target.checked)} />
              Recruiter view
            </label>
            <button onClick={rank} disabled={busy} className="hr-btn hr-btn-primary hr-btn-sm">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              {busy ? 'Ranking…' : 'Recompute ranking'}
            </button>
          </>
        }
        padded={!board.ranked}
      >
        {!board.ranked ? (
          <EmptyState icon={Trophy} title="Not ranked yet" hint={board.message} />
        ) : (
          <Table columns={['#', 'Team', 'Project', 'ProjectScore', 'Innovation', 'Coverage', 'Members', '']}>
            {board.entries.map(entry => (
              <tr key={entry.submission_id}>
                <td className="font-semibold">{entry.rank}</td>
                <td className="font-medium">{entry.team_name}</td>
                <td className="text-[12px] text-[var(--ink-2)]">{entry.project_title || '—'}</td>
                <td>
                  {entry.project_score === null
                    ? <Badge tone="grey">no data</Badge>
                    : <span className="font-semibold">{entry.project_score}</span>}
                </td>
                <td>{fmt(entry.innovation_score)}</td>
                <td className="hr-mono text-[12px]">{fmt(entry.score_coverage_pct)}%</td>
                <td className="text-[12px]">
                  {entry.members.length}
                  {entry.members_withheld > 0 && (
                    <span className="ml-1.5 inline-flex items-center gap-1 text-[var(--ink-3)]">
                      <Lock className="h-3 w-3" />{entry.members_withheld} withheld
                    </span>
                  )}
                </td>
                <td>
                  <button
                    onClick={() => setExpanded(expanded === entry.submission_id ? null : entry.submission_id)}
                    className="hr-btn hr-btn-ghost hr-btn-sm"
                  >
                    {expanded === entry.submission_id ? 'Hide' : 'Details'}
                  </button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      {board.ranked && expanded && (
        <EntryDetail entry={board.entries.find(e => e.submission_id === expanded)} onError={onError} />
      )}
    </>
  )
}

function EntryDetail({ entry, onError }) {
  const [busy, setBusy] = useState(false)
  const [refreshed, setRefreshed] = useState(null)

  if (!entry) return null

  const refresh = async () => {
    setBusy(true)
    try {
      setRefreshed(await hack.refreshAuthenticity(entry.submission_key))
    } catch (err) {
      onError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card
      title={`${entry.team_name} — score breakdown`}
      subtitle={`Submission key ${entry.submission_key}`}
      actions={
        <button onClick={refresh} disabled={busy} className="hr-btn hr-btn-ghost hr-btn-sm">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
          Refresh authenticity
        </button>
      }
    >
      <div className="flex flex-col gap-6 lg:flex-row">
        <ScoreRing value={entry.project_score} label="Project" />

        <div className="min-w-0 flex-1">
          <SectionLabel right={<span className="hr-mono text-[10.5px] text-[var(--ink-3)]">value × weight</span>}>
            score components
          </SectionLabel>
          <div className="space-y-2.5">
            {Object.entries(entry.components ?? {}).map(([key, comp]) => (
              <div key={key} className="flex items-center gap-3">
                <span className="w-[132px] shrink-0 text-[12px] font-medium">
                  {hack.COMPONENT_LABELS[key] ?? key}
                </span>
                {comp.available ? (
                  <>
                    <div className="w-[150px] shrink-0">
                      <Segments value={comp.value} segments={12} />
                    </div>
                    <span className="hr-num w-9 text-[12.5px] font-semibold">{comp.value}</span>
                    <span className="hr-num text-[10.5px] text-[var(--ink-3)]">
                      ×{entry.effective_weights?.[key] ?? '—'}
                    </span>
                  </>
                ) : (
                  <span className="flex items-center gap-2">
                    <span className="hr-num text-[11px] text-[var(--ink-3)]">no data</span>
                    <Badge tone="grey">weight redistributed</Badge>
                  </span>
                )}
              </div>
            ))}
          </div>
          <p className="hr-sub mt-3">
            {Object.values(entry.components ?? {}).find(c => !c.available)?.detail}
          </p>
        </div>

        <div className="w-full space-y-1 lg:w-[280px]">
          <div className="hr-eyebrow mb-1">Innovation vs event</div>
          <Row label="Innovation score">{fmt(entry.innovation_score)}</Row>
          <Row label="Peers compared">{entry.similarity?.peer_count ?? 0}</Row>
          {(entry.similarity?.nearest ?? []).slice(0, 2).map(n => (
            <Row key={n.submission_id} label={`vs ${n.team_name}`}>
              <span className={n.similarity_pct >= 55 ? 'text-[var(--red)]' : ''}>
                {n.similarity_pct}%
              </span>
            </Row>
          ))}
        </div>
      </div>

      <div className="mt-5 border-t border-[var(--line)] pt-4">
        <div className="hr-eyebrow mb-2">Members — authenticity shown beside fit</div>
        {entry.members.length === 0 ? (
          <p className="hr-sub">No members visible. In recruiter view only candidates who opted in appear.</p>
        ) : (
          <Table columns={['Candidate', 'Name', 'Role', 'Consent', 'Authenticity', 'Coverage']}>
            {entry.members.map(m => (
              <tr key={m.candidate_id}>
                <td className="hr-mono text-[12px]">{m.candidate_id}</td>
                <td className="font-medium">{m.display_name || '—'}</td>
                <td className="text-[12px]">{m.claimed_role || '—'}</td>
                <td>
                  <Badge tone={m.consent_to_share ? 'green' : 'grey'}>
                    {m.consent_to_share ? 'opted in' : 'not shared'}
                  </Badge>
                </td>
                <td>
                  {m.authenticity
                    ? <Badge tone={RISK_TONE[m.authenticity.severity] ?? 'grey'}>
                        {m.authenticity.score} · {m.authenticity.severity}
                      </Badge>
                    : <span className="text-[12px] text-[var(--ink-3)]">not scored</span>}
                </td>
                <td className="hr-mono text-[12px]">
                  {m.authenticity?.coverage_pct !== undefined ? `${m.authenticity.coverage_pct}%` : '—'}
                </td>
              </tr>
            ))}
          </Table>
        )}
        {refreshed && (
          <p className="hr-sub mt-2">
            Recomputed {refreshed.members.length} member score(s):{' '}
            {refreshed.members.map(m => `${m.candidate_id} → ${m.score}`).join(', ')}
          </p>
        )}
      </div>
    </Card>
  )
}

/* ────────────────────────────────────────── Performers ── */

function PerformersTab({ eventRef, onError }) {
  const [data, setData] = useState(null)
  const [target, setTarget] = useState(null)

  useEffect(() => {
    hack.getTopPerformers(eventRef, { limit: 20 }).then(setData).catch(onError)
  }, [eventRef, onError])

  if (!data) return <Spinner />

  return (
    <>
      <Card
        title="Top performers"
        subtitle={data.consent_note}
        padded={data.performers.length === 0}
      >
        {data.performers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No consenting candidates"
            hint="Candidates must opt in to recruiter visibility before they appear here. Rank the event first if you haven't."
          />
        ) : (
          <Table columns={['#', 'Candidate', 'Team', 'Project', 'ProjectScore', 'Innovation', 'Authenticity', '']}>
            {data.performers.map(p => (
              <tr key={`${p.submission_id}-${p.candidate_id}`}>
                <td className="font-semibold">{p.rank}</td>
                <td>
                  <div className="font-medium">{p.display_name || p.candidate_id}</div>
                  <div className="hr-mono text-[11px] text-[var(--ink-3)]">{p.candidate_id}</div>
                </td>
                <td className="text-[12px]">{p.team_name}</td>
                <td className="text-[12px] text-[var(--ink-2)]">{p.project_title || '—'}</td>
                <td className="font-semibold">{fmt(p.project_score)}</td>
                <td>{fmt(p.innovation_score)}</td>
                <td>
                  {p.authenticity
                    ? <Badge tone={RISK_TONE[p.authenticity.severity] ?? 'grey'}>
                        {p.authenticity.score} · {p.authenticity.severity}
                      </Badge>
                    : <span className="text-[12px] text-[var(--ink-3)]">not scored</span>}
                </td>
                <td>
                  <button onClick={() => setTarget(p)} className="hr-btn hr-btn-primary hr-btn-sm">
                    <Mail className="h-3.5 w-3.5" /> Draft offer
                  </button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      {target && <OfferComposer performer={target} onClose={() => setTarget(null)} onError={onError} />}
    </>
  )
}

function OfferComposer({ performer, onClose, onError }) {
  const [form, setForm] = useState({ roleTitle: '', company: 'Data Axle', recruiterNotes: '' })
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState(null)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      setDraft(await hack.draftOffer(performer.submission_key, {
        candidateId: performer.candidate_id,
        roleTitle: form.roleTitle,
        company: form.company,
        recruiterNotes: form.recruiterNotes,
      }))
    } catch (err) {
      onError(err)
    } finally {
      setBusy(false)
    }
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  return (
    <Card
      title={`1-click offer — ${performer.display_name || performer.candidate_id}`}
      subtitle="Grounded only in verified project facts. Never states salary, equity or start date, and never auto-sends."
      actions={<button onClick={onClose} className="hr-btn hr-btn-ghost hr-btn-sm"><X className="h-3.5 w-3.5" /> Close</button>}
    >
      {!draft ? (
        <form onSubmit={submit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Role title *">
              <input className="hr-input" value={form.roleTitle} onChange={set('roleTitle')} required placeholder="ML Engineer, Health AI" />
            </Field>
            <Field label="Company *">
              <input className="hr-input" value={form.company} onChange={set('company')} required />
            </Field>
          </div>
          <Field label="Recruiter notes (optional)" hint="Folded into the draft, e.g. remote policy">
            <textarea className="hr-textarea" rows={2} value={form.recruiterNotes} onChange={set('recruiterNotes')} />
          </Field>
          <button type="submit" disabled={busy || !form.roleTitle.trim()} className="hr-btn hr-btn-primary">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
            {busy ? 'Drafting…' : 'Generate draft'}
          </button>
        </form>
      ) : (
        <OfferCard offer={draft} onError={onError} onUpdated={setDraft} />
      )}
    </Card>
  )
}

/* ────────────────────────────────────────────── Offers ── */

function OffersTab({ onError }) {
  const [offers, setOffers] = useState(null)

  const load = useCallback(async () => {
    try {
      setOffers(await hack.listOffers({ limit: 50 }))
    } catch (err) {
      onError(err)
    }
  }, [onError])

  useEffect(() => { load() }, [load])

  if (!offers) return <Spinner />

  if (offers.length === 0) {
    return (
      <Card>
        <EmptyState icon={Mail} title="No offer drafts yet"
          hint="Generate one from the Top Performers tab. Only consenting candidates are eligible." />
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {offers.map(offer => (
        <Card
          key={offer.id}
          title={`${offer.role_title} — ${offer.candidate_id}`}
          subtitle={`${offer.company} · drafted ${new Date(offer.created_at).toLocaleString()} · model ${offer.model_used}`}
          actions={<Badge tone={hack.OFFER_STATUS_TONE[offer.status] ?? 'grey'}>{offer.status}</Badge>}
        >
          <OfferCard offer={offer} onError={onError} onUpdated={load} />
        </Card>
      ))}
    </div>
  )
}

function OfferCard({ offer, onError, onUpdated }) {
  const [busy, setBusy] = useState(false)

  const setStatus = async (status) => {
    setBusy(true)
    try {
      // Callers either replace the single draft (composer) or reload the list.
      onUpdated(await hack.updateOfferStatus(offer.id, status))
    } catch (err) {
      onError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Badge tone={hack.OFFER_STATUS_TONE[offer.status] ?? 'grey'}>{offer.status}</Badge>
        {offer.grounding?.rank && <Badge tone="blue">ranked #{offer.grounding.rank}</Badge>}
        {offer.grounding?.project_score && <Badge tone="grey">ProjectScore {offer.grounding.project_score}</Badge>}
      </div>

      <div className="hr-card hr-rail hr-rail-accent bg-[var(--surface-2)] p-4">
        <p className="text-[13px] font-semibold text-[var(--ink)]">{offer.subject}</p>
        <p className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--ink)]">{offer.body}</p>
      </div>

      {(offer.grounding?.referenced_facts ?? []).length > 0 && (
        <div className="mt-3">
          <div className="hr-eyebrow mb-1.5">Facts cited ({offer.grounding.referenced_facts.length})</div>
          <div className="flex flex-wrap gap-1.5">
            {offer.grounding.referenced_facts.map((f, i) => (
              <Badge key={i} tone="grey">{f}</Badge>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--line)] pt-3">
        <button
          onClick={() => setStatus('approved')}
          disabled={busy || offer.status !== 'draft'}
          className="hr-btn hr-btn-primary hr-btn-sm"
        >
          <Check className="h-3.5 w-3.5" /> Approve
        </button>
        <button
          onClick={() => setStatus('sent')}
          disabled={busy || offer.status !== 'approved'}
          className="hr-btn hr-btn-ghost hr-btn-sm"
          title="Approval is required first"
        >
          <Send className="h-3.5 w-3.5" /> Mark sent
        </button>
        <button
          onClick={() => setStatus('discarded')}
          disabled={busy || offer.status === 'discarded'}
          className="hr-btn hr-btn-ghost hr-btn-sm"
        >
          <X className="h-3.5 w-3.5" /> Discard
        </button>
        <span className="self-center text-[11px] text-[var(--ink-3)]">
          Sending is blocked until a human approves the draft.
        </span>
      </div>
    </>
  )
}

/* ─────────────────────────────────────────────── Setup ── */

function SetupTab({ eventRef, onError, onEventsChanged }) {
  const [event, setEvent] = useState({ slug: '', name: '', organizer: '' })
  const [sub, setSub] = useState({
    submissionKey: '', teamName: '', projectTitle: '', problemStatement: '',
    solutionSummary: '', techStack: '', repoUrl: '',
  })
  const [member, setMember] = useState({ submissionRef: '', candidateId: '', displayName: '', claimedRole: '', consent: true })
  const [submissions, setSubmissions] = useState([])
  const [busy, setBusy] = useState('')

  const loadSubs = useCallback(async () => {
    if (!eventRef) return
    try {
      setSubmissions(await hack.listSubmissions(eventRef))
    } catch { /* supplementary */ }
  }, [eventRef])

  useEffect(() => { loadSubs() }, [loadSubs])

  const run = async (key, fn) => {
    setBusy(key)
    try {
      await fn()
    } catch (err) {
      onError(err)
    } finally {
      setBusy('')
    }
  }

  return (
    <>
      <Card title="Create event">
        <form
          className="grid gap-3 sm:grid-cols-3"
          onSubmit={e => {
            e.preventDefault()
            run('event', async () => {
              await hack.createEvent(event)
              setEvent({ slug: '', name: '', organizer: '' })
              onEventsChanged()
            })
          }}
        >
          <Field label="Slug *" hint="lowercase-with-hyphens">
            <input className="hr-input" value={event.slug} onChange={e => setEvent({ ...event, slug: e.target.value })} required placeholder="logic-loop-2026" />
          </Field>
          <Field label="Name *">
            <input className="hr-input" value={event.name} onChange={e => setEvent({ ...event, name: e.target.value })} required placeholder="Logic Loop Hackathon 2026" />
          </Field>
          <Field label="Organizer">
            <input className="hr-input" value={event.organizer} onChange={e => setEvent({ ...event, organizer: e.target.value })} placeholder="Data Axle" />
          </Field>
          <div className="sm:col-span-3">
            <button type="submit" disabled={busy === 'event'} className="hr-btn hr-btn-primary">
              {busy === 'event' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trophy className="h-4 w-4" />} Create event
            </button>
          </div>
        </form>
      </Card>

      <Card
        title="Add submission"
        subtitle={eventRef ? `Adding to "${eventRef}". The submission key is what Modules 9 and 10 use to attach evidence.` : 'Create an event first.'}
      >
        <form
          className="space-y-3"
          onSubmit={e => {
            e.preventDefault()
            run('sub', async () => {
              await hack.createSubmission(eventRef, sub)
              setSub({ submissionKey: '', teamName: '', projectTitle: '', problemStatement: '', solutionSummary: '', techStack: '', repoUrl: '' })
              loadSubs()
            })
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Submission key *" hint="Shared with Modules 9 & 10">
              <input className="hr-input hr-mono" value={sub.submissionKey} onChange={e => setSub({ ...sub, submissionKey: e.target.value })} required placeholder="team-meditriage" />
            </Field>
            <Field label="Team name *">
              <input className="hr-input" value={sub.teamName} onChange={e => setSub({ ...sub, teamName: e.target.value })} required placeholder="Midnight Ciphers" />
            </Field>
            <Field label="Project title">
              <input className="hr-input" value={sub.projectTitle} onChange={e => setSub({ ...sub, projectTitle: e.target.value })} placeholder="MediTriage AI" />
            </Field>
            <Field label="Repo URL" hint="Enables Git-Forensics">
              <input className="hr-input" value={sub.repoUrl} onChange={e => setSub({ ...sub, repoUrl: e.target.value })} placeholder="owner/repo" />
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Problem statement" hint="Used for innovation comparison">
              <textarea className="hr-textarea" rows={2} value={sub.problemStatement} onChange={e => setSub({ ...sub, problemStatement: e.target.value })} />
            </Field>
            <Field label="Solution summary">
              <textarea className="hr-textarea" rows={2} value={sub.solutionSummary} onChange={e => setSub({ ...sub, solutionSummary: e.target.value })} />
            </Field>
          </div>
          <Field label="Tech stack" hint="Comma separated — feeds Module 12 skill demand">
            <input className="hr-input" value={sub.techStack} onChange={e => setSub({ ...sub, techStack: e.target.value })} placeholder="Python, FastAPI, Postgres" />
          </Field>
          <button type="submit" disabled={busy === 'sub' || !eventRef} className="hr-btn hr-btn-primary">
            {busy === 'sub' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trophy className="h-4 w-4" />} Add submission
          </button>
        </form>
      </Card>

      <Card title="Add team member" subtitle="Consent defaults to opt-in here, but candidates can revoke it at any time.">
        <form
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
          onSubmit={e => {
            e.preventDefault()
            run('member', async () => {
              await hack.addMember(member.submissionRef, member)
              setMember({ ...member, candidateId: '', displayName: '', claimedRole: '' })
            })
          }}
        >
          <Field label="Submission *">
            <select className="hr-select" value={member.submissionRef} onChange={e => setMember({ ...member, submissionRef: e.target.value })} required>
              <option value="">Select…</option>
              {submissions.map(s => <option key={s.id} value={s.submission_key}>{s.team_name} ({s.submission_key})</option>)}
            </select>
          </Field>
          <Field label="Candidate ID *">
            <input className="hr-input" value={member.candidateId} onChange={e => setMember({ ...member, candidateId: e.target.value })} required placeholder="cand-aayush" />
          </Field>
          <Field label="Display name">
            <input className="hr-input" value={member.displayName} onChange={e => setMember({ ...member, displayName: e.target.value })} />
          </Field>
          <Field label="Claimed role">
            <input className="hr-input" value={member.claimedRole} onChange={e => setMember({ ...member, claimedRole: e.target.value })} placeholder="ML engineer" />
          </Field>
          <div className="flex items-end gap-2">
            <label className="flex items-center gap-2 pb-2 text-[12px]">
              <input type="checkbox" checked={member.consent} onChange={e => setMember({ ...member, consent: e.target.checked })} />
              Consent
            </label>
          </div>
          <div className="sm:col-span-2 lg:col-span-5">
            <button type="submit" disabled={busy === 'member' || !member.submissionRef} className="hr-btn hr-btn-primary">
              {busy === 'member' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Users className="h-4 w-4" />} Add member
            </button>
          </div>
        </form>
      </Card>

      {submissions.length > 0 && (
        <Card title={`Submissions in "${eventRef}"`} padded={false}>
          <Table columns={['Key', 'Team', 'Project', 'Tech stack', 'Repo', 'Members']}>
            {submissions.map(s => (
              <tr key={s.id}>
                <td className="hr-mono text-[12px]">{s.submission_key}</td>
                <td className="font-medium">{s.team_name}</td>
                <td className="text-[12px]">{s.project_title || '—'}</td>
                <td className="text-[12px] text-[var(--ink-2)]">{s.tech_stack || '—'}</td>
                <td className="hr-mono text-[11px]">{s.repo_url || '—'}</td>
                <td className="text-[12px]">
                  {s.members.length}
                  {s.members.some(m => m.consent_to_share) && (
                    <Badge tone="green" className="ml-1.5">{s.members.filter(m => m.consent_to_share).length} opted in</Badge>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        </Card>
      )}
    </>
  )
}
