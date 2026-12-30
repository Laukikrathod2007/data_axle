import { useState, useEffect, useRef } from 'react'
import {
  GitMerge, GitPullRequest, Users, AlertTriangle, TrendingUp,
  CheckCircle2, XCircle, AlertCircle, Star, Zap, Clock,
  Code2, Activity, Shield, ChevronDown, ChevronUp, Github,
  BarChart2, Loader2, RefreshCw, Eye, Award, Target
} from 'lucide-react'
import {
  AreaChart, Area, RadarChart, Radar, PolarGrid, PolarAngleAxis,
  PolarRadiusAxis, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, CartesianGrid, Legend
} from 'recharts'

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

const API_BASE = 'http://localhost:8000'

const MEMBER_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444']

const VERDICT_CONFIG = {
  CONSISTENT:       { color: 'emerald', icon: CheckCircle2,  label: 'Role Verified',       bg: '#ecfdf5', border: '#6ee7b7', text: '#059669' },
  PARTIAL_MISMATCH: { color: 'amber',   icon: AlertCircle,   label: 'Partial Mismatch',     bg: '#fffbeb', border: '#fcd34d', text: '#d97706' },
  FLAGGED:          { color: 'rose',    icon: XCircle,       label: 'Role Mismatch Flagged', bg: '#fff1f2', border: '#fca5a5', text: '#e11d48' },
}

const SCORE_RING_COLORS = (score) => {
  if (score >= 80) return '#10b981'
  if (score >= 60) return '#f59e0b'
  return '#ef4444'
}

// ─────────────────────────────────────────────────────────────────────────────
// SUB-COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────

/** Animated SVG score ring */
function ScoreRing({ score, size = 72, stroke = 6 }) {
  const r = (size - stroke * 2) / 2
  const circumference = 2 * Math.PI * r
  const offset = circumference - (score / 100) * circumference
  const color = SCORE_RING_COLORS(score)

  return (
    <svg width={size} height={size} className="rotate-[-90deg]">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke="rgba(148,163,184,0.15)" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={color} strokeWidth={stroke}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(.4,0,.2,1)' }}
      />
      <text x="50%" y="52%" dominantBaseline="middle" textAnchor="middle"
        fill={color} fontSize={size * 0.22} fontWeight="800"
        style={{ transform: 'rotate(90deg)', transformOrigin: 'center' }}>
        {score}
      </text>
    </svg>
  )
}

/** Verdict badge for role consistency */
function VerdictBadge({ verdict }) {
  const cfg = VERDICT_CONFIG[verdict] || VERDICT_CONFIG.CONSISTENT
  const Icon = cfg.icon
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold border"
      style={{ background: cfg.bg, borderColor: cfg.border, color: cfg.text }}>
      <Icon className="h-3 w-3" />
      {cfg.label}
    </span>
  )
}

/** Animated number counter */
function AnimatedNumber({ value, suffix = '' }) {
  const [display, setDisplay] = useState(0)
  useEffect(() => {
    let start = 0
    const end = parseInt(value) || 0
    if (end === 0) { setDisplay(0); return }
    const step = Math.ceil(end / 40)
    const timer = setInterval(() => {
      start = Math.min(start + step, end)
      setDisplay(start)
      if (start >= end) clearInterval(timer)
    }, 16)
    return () => clearInterval(timer)
  }, [value])
  return <span>{display.toLocaleString()}{suffix}</span>
}

/** Skeleton loading card */
function SkeletonCard({ darkMode }) {
  const G = darkMode
  return (
    <div className={`rounded-2xl border p-5 animate-pulse ${G ? 'bg-white/5 border-white/10' : 'bg-white border-slate-200'}`}>
      <div className="flex items-center gap-4">
        <div className={`h-16 w-16 rounded-full ${G ? 'bg-white/10' : 'bg-slate-200'}`} />
        <div className="flex-1 space-y-2">
          <div className={`h-4 w-32 rounded ${G ? 'bg-white/10' : 'bg-slate-200'}`} />
          <div className={`h-3 w-20 rounded ${G ? 'bg-white/10' : 'bg-slate-100'}`} />
        </div>
      </div>
    </div>
  )
}

/** Custom recharts tooltip */
function CustomTooltip({ active, payload, label, darkMode }) {
  if (!active || !payload?.length) return null
  const G = darkMode
  return (
    <div className={`rounded-xl border p-3 shadow-xl text-xs ${G ? 'bg-[#0f172a] border-white/15 text-white' : 'bg-white border-slate-200 text-slate-800'}`}>
      <p className="font-bold mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="font-semibold">{p.name}: {p.value}</p>
      ))}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

export default function TeamContribAnalysis({ darkMode }) {
  const G = darkMode

  // State
  const [data,           setData]           = useState(null)
  const [loading,        setLoading]        = useState(false)
  const [error,          setError]          = useState(null)
  const [repoUrl,        setRepoUrl]        = useState('')
  const [membersInput,   setMembersInput]   = useState('')
  const [rolesInput,     setRolesInput]     = useState('')   // "user1:Backend,user2:Frontend"
  const [hackathonName,  setHackathonName]  = useState('Logic Loop Hackathon 2026')
  const [selectedMember, setSelectedMember] = useState(0)
  const [expandedFlag,   setExpandedFlag]   = useState(null)
  const [showInput,      setShowInput]      = useState(true)
  const [activeTab,      setActiveTab]      = useState('overview') // overview | timeline | radar | flags | prs

  // ── Fetch helpers ──────────────────────────────────────────────────────────

  const loadDemo = async () => {
    setLoading(true); setError(null); setShowInput(false)
    try {
      const res = await fetch(`${API_BASE}/api/team-contrib/sample`)
      if (!res.ok) throw new Error('Backend not reachable')
      const json = await res.json()
      setData(json)
      setSelectedMember(0)
    } catch (e) {
      setError('Could not reach backend. Make sure the FastAPI server is running on port 8000.')
    } finally {
      setLoading(false)
    }
  }

  const analyzeRepo = async () => {
    if (!repoUrl.trim()) { setError('Please enter a GitHub repository URL.'); return }
    setLoading(true); setError(null); setShowInput(false)

    const members = membersInput.split(',').map(s => s.trim()).filter(Boolean)
    const claimed_roles = {}
    rolesInput.split(',').forEach(pair => {
      const [u, r] = pair.split(':').map(s => s.trim())
      if (u && r) claimed_roles[u] = r
    })

    try {
      const res = await fetch(`${API_BASE}/api/team-contrib/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repo_url: repoUrl,
          team_members: members,
          claimed_roles,
          hackathon_name: hackathonName
        })
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const json = await res.json()
      setData(json)
      setSelectedMember(0)
    } catch (e) {
      setError('Analysis failed. Ensure the backend is running and the GitHub token is set in .env for live mode.')
    } finally {
      setLoading(false)
    }
  }

  // ── Derived data ───────────────────────────────────────────────────────────
  const member = data?.members?.[selectedMember]

  // Merge all timelines for multi-member area chart
  const mergedTimeline = (() => {
    if (!data?.members) return []
    const dateMap = {}
    data.members.forEach((m, idx) => {
      ;(m.commit_timeline || []).forEach(pt => {
        if (!dateMap[pt.date]) dateMap[pt.date] = { date: pt.date }
        dateMap[pt.date][m.display_name] = pt.commits
        dateMap[pt.date][`${m.display_name}_lines`] = pt.lines_changed
      })
    })
    return Object.values(dateMap).sort((a, b) => a.date.localeCompare(b.date))
  })()

  // PR leadership table data
  const prTableData = data?.members?.map(m => ({
    name: m.display_name,
    prs_opened: m.prs_opened,
    prs_merged: m.prs_merged,
    reviews: m.pr_reviews_given,
    merge_rate: Math.round(m.pr_merge_rate * 100),
    size: m.avg_pr_size,
    leadership: m.leadership_signal,
    score: m.weighted_contribution_score,
  })) || []

  // ── Status badge helper ───────────────────────────────────────────────────
  const statusColors = {
    good:     { bg: '#ecfdf5', text: '#059669', border: '#6ee7b7' },
    warning:  { bg: '#fffbeb', text: '#d97706', border: '#fcd34d' },
    critical: { bg: '#fff1f2', text: '#e11d48', border: '#fca5a5' },
  }

  // ── Tab config ─────────────────────────────────────────────────────────────
  const TABS = [
    { id: 'overview',  label: 'Overview',   icon: BarChart2   },
    { id: 'timeline',  label: 'Timeline',   icon: Activity    },
    { id: 'radar',     label: 'Deep Dive',  icon: Target      },
    { id: 'flags',     label: 'Role Flags', icon: AlertTriangle },
    { id: 'prs',       label: 'PR Board',   icon: GitPullRequest },
  ]

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="view-enter space-y-6">

      {/* ── HEADER ─────────────────────────────────────────────────────────── */}
      <div className={`relative overflow-hidden rounded-2xl border p-6 ${
        G ? 'bg-[#0d1424] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-md'
      }`}>
        {/* Gradient blob */}
        <div className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full opacity-20"
          style={{ background: 'radial-gradient(circle, #6366f1 0%, #7c3aed 60%, transparent 80%)' }} />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative">
          <div>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border mb-2 ${
              G ? 'bg-purple-500/15 border-purple-500/30 text-purple-300' : 'bg-purple-50 border-purple-200 text-purple-700'
            }`}>
              <GitMerge className="h-3.5 w-3.5" />
              Recruiter Studio
            </span>
            <h1 className="text-2xl font-black">Team DNA Analyzer™</h1>
            <p className={`text-xs mt-1 font-medium ${G ? 'text-slate-400' : 'text-slate-500'}`}>
              Weighted commit analysis · Role consistency flagging · PR leadership signals · Submission timeline
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {data && (
              <button onClick={() => { setShowInput(true); setData(null) }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                  G ? 'border-white/15 text-slate-300 hover:bg-white/8' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}>
                <RefreshCw className="h-3.5 w-3.5" /> New Analysis
              </button>
            )}
            <button onClick={loadDemo}
              className="btn-indigo px-5 py-2.5 text-xs font-extrabold flex items-center gap-2 shadow-lg">
              <Zap className="h-4 w-4" />
              Load Demo Team
            </button>
          </div>
        </div>

        {/* Team health score ribbon (only when data loaded) */}
        {data && (
          <div className={`mt-5 flex flex-wrap gap-3 pt-5 border-t ${G ? 'border-white/10' : 'border-slate-100'}`}>
            {(data.team_insights || []).map((insight, i) => {
              const sc = statusColors[insight.status] || statusColors.good
              return (
                <div key={i} className="flex items-center gap-2 rounded-xl px-3 py-2 border text-xs font-semibold"
                  style={{ background: G ? 'rgba(255,255,255,0.04)' : sc.bg, borderColor: G ? 'rgba(255,255,255,0.1)' : sc.border, color: G ? '#cbd5e1' : sc.text }}>
                  <span className="font-bold">{insight.label}:</span>
                  <span>{insight.value}</span>
                </div>
              )
            })}
            {data.demo_mode && (
              <span className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold border bg-amber-50 border-amber-200 text-amber-700">
                <Eye className="h-3.5 w-3.5" /> Demo Mode — Add GitHub token for live data
              </span>
            )}
          </div>
        )}
      </div>

      {/* ── INPUT PANEL ───────────────────────────────────────────────────── */}
      {showInput && !loading && (
        <div className={`rounded-2xl border p-6 space-y-5 ${
          G ? 'bg-[#0d1424] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-md'
        }`}>
          <div className="flex items-center gap-2">
            <Github className={`h-5 w-5 ${G ? 'text-indigo-400' : 'text-indigo-600'}`} />
            <h2 className="text-base font-black">Analyze a GitHub Repository</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={`block text-xs font-bold mb-1.5 ${G ? 'text-slate-400' : 'text-slate-500'}`}>
                GitHub Repo URL *
              </label>
              <input id="repo-url-input"
                className={G ? 'input-dark' : 'input-light'}
                placeholder="https://github.com/owner/repo"
                value={repoUrl}
                onChange={e => setRepoUrl(e.target.value)}
              />
            </div>

            <div>
              <label className={`block text-xs font-bold mb-1.5 ${G ? 'text-slate-400' : 'text-slate-500'}`}>
                Hackathon / Project Name
              </label>
              <input id="hackathon-name-input"
                className={G ? 'input-dark' : 'input-light'}
                placeholder="Logic Loop Hackathon 2026"
                value={hackathonName}
                onChange={e => setHackathonName(e.target.value)}
              />
            </div>

            <div>
              <label className={`block text-xs font-bold mb-1.5 ${G ? 'text-slate-400' : 'text-slate-500'}`}>
                Team GitHub Usernames (comma-separated)
              </label>
              <input id="members-input"
                className={G ? 'input-dark' : 'input-light'}
                placeholder="alice, bob, carol, dave"
                value={membersInput}
                onChange={e => setMembersInput(e.target.value)}
              />
            </div>

            <div>
              <label className={`block text-xs font-bold mb-1.5 ${G ? 'text-slate-400' : 'text-slate-500'}`}>
                Claimed Roles (optional) — <span className="text-indigo-400">user:role, user:role</span>
              </label>
              <input id="roles-input"
                className={G ? 'input-dark' : 'input-light'}
                placeholder="alice:Backend, bob:Frontend, carol:ML"
                value={rolesInput}
                onChange={e => setRolesInput(e.target.value)}
              />
            </div>
          </div>

          {error && (
            <p className="text-xs font-semibold text-rose-500 flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4" /> {error}
            </p>
          )}

          <div className="flex gap-3 pt-1">
            <button id="analyze-repo-btn" onClick={analyzeRepo}
              className="btn-indigo px-6 py-3 text-xs font-extrabold flex items-center gap-2">
              <Github className="h-4 w-4" /> Analyze Repository
            </button>
            <button id="load-demo-btn" onClick={loadDemo}
              className={`px-6 py-3 text-xs font-extrabold rounded-xl border transition-all flex items-center gap-2 ${
                G ? 'border-white/15 text-slate-300 hover:bg-white/8' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}>
              <Zap className="h-4 w-4 text-indigo-400" /> Load Demo Data
            </button>
          </div>


        </div>
      )}

      {/* ── LOADING STATE ─────────────────────────────────────────────────── */}
      {loading && (
        <div className={`rounded-2xl border p-10 flex flex-col items-center gap-4 ${
          G ? 'bg-[#0d1424] border-white/10' : 'bg-white border-slate-200 shadow-md'
        }`}>
          <div className="relative">
            <div className="h-14 w-14 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin" />
            <Github className="absolute inset-0 m-auto h-5 w-5 text-indigo-400" />
          </div>
          <div className="text-center">
            <p className="font-black text-base">Scanning GitHub Repository...</p>
            <p className={`text-xs mt-1 ${G ? 'text-slate-400' : 'text-slate-500'}`}>
              Pulling commits · PRs · Issues · Running LLM role-consistency check
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 w-full max-w-sm mt-2">
            {[0,1,2,3].map(i => <SkeletonCard key={i} darkMode={G} />)}
          </div>
        </div>
      )}

      {/* ── MAIN DASHBOARD ────────────────────────────────────────────────── */}
      {data && !loading && (
        <>
          {/* AI Team Verdict Banner */}
          <div className={`rounded-2xl border p-5 ${G ? 'bg-indigo-950/40 border-indigo-500/25' : 'bg-indigo-50 border-indigo-200'}`}>
            <div className="flex items-start gap-3">
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${G ? 'bg-indigo-500/20' : 'bg-indigo-100'}`}>
                <Zap className={`h-4.5 w-4.5 ${G ? 'text-indigo-400' : 'text-indigo-600'}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-xs font-extrabold uppercase tracking-wide ${G ? 'text-indigo-400' : 'text-indigo-700'}`}>
                    AI Team Verdict — {data.hackathon_name}
                  </span>
                  {data.last_minute_risk_flag && (
                    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold bg-amber-100 border border-amber-300 text-amber-700">
                      <Clock className="h-3 w-3" /> Last-Minute Risk
                    </span>
                  )}
                </div>
                <p className={`text-sm font-medium leading-relaxed ${G ? 'text-slate-300' : 'text-slate-700'}`}>
                  {data.ai_team_verdict}
                </p>
                <div className="mt-2 flex flex-wrap gap-4 text-xs">
                  <span className={`font-semibold ${G ? 'text-slate-400' : 'text-slate-500'}`}>
                    ⭐ Standout: <span className={`font-extrabold ${G ? 'text-emerald-400' : 'text-emerald-600'}`}>{data.ai_standout_contributor}</span>
                  </span>
                  <span className={`font-semibold ${G ? 'text-slate-400' : 'text-slate-500'}`}>
                    ⚠ Risk: <span className="font-medium">{data.ai_risk_summary}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className={`flex overflow-x-auto gap-1 rounded-xl p-1 border ${
            G ? 'bg-white/5 border-white/10' : 'bg-slate-100 border-slate-200'
          }`}>
            {TABS.map(tab => {
              const Icon = tab.icon
              const active = activeTab === tab.id
              return (
                <button key={tab.id} id={`tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                    active
                      ? G ? 'bg-indigo-600 text-white shadow-lg' : 'bg-white text-indigo-700 shadow-md border border-indigo-100'
                      : G ? 'text-slate-400 hover:text-slate-200 hover:bg-white/5' : 'text-slate-500 hover:text-slate-700 hover:bg-white/60'
                  }`}>
                  <Icon className="h-3.5 w-3.5" />{tab.label}
                </button>
              )
            })}
          </div>

          {/* ── TAB: OVERVIEW ─────────────────────────────────────────────── */}
          {activeTab === 'overview' && (
            <div className="space-y-4">
              {/* Member Cards Grid */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {data.members.map((m, idx) => {
                  const verdictCfg = VERDICT_CONFIG[m.role_consistency?.verdict] || VERDICT_CONFIG.CONSISTENT
                  const color = MEMBER_COLORS[idx % MEMBER_COLORS.length]
                  return (
                    <div key={m.username} id={`member-card-${m.username}`}
                      onClick={() => { setSelectedMember(idx); setActiveTab('radar') }}
                      className={`group relative overflow-hidden rounded-2xl border p-5 cursor-pointer transition-all hover:shadow-xl hover:-translate-y-1 ${
                        G ? 'bg-[#0d1424] border-white/10 text-white hover:border-indigo-500/40'
                          : 'bg-white border-slate-200 text-slate-900 hover:border-indigo-300 shadow-sm'
                      }`}>

                      {/* Color accent bar */}
                      <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
                        style={{ background: color }} />

                      {/* Last-minute warning pulse */}
                      {m.is_last_minute && (
                        <div className="absolute top-3 right-3">
                          <span className="relative flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500" />
                          </span>
                        </div>
                      )}

                      <div className="flex items-start gap-3 mt-2">
                        <img src={m.avatar_url} alt={m.display_name}
                          className="h-12 w-12 rounded-full border-2"
                          style={{ borderColor: color }}
                          onError={e => { e.target.src = `https://api.dicebear.com/8.x/initials/svg?seed=${m.display_name}` }}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-extrabold text-sm truncate">{m.display_name}</p>
                          <p className={`text-[11px] font-semibold truncate ${G ? 'text-slate-400' : 'text-slate-500'}`}>
                            {m.claimed_role}
                          </p>
                          <div className="mt-1">
                            <VerdictBadge verdict={m.role_consistency?.verdict} />
                          </div>
                        </div>
                        <ScoreRing score={m.weighted_contribution_score} size={56} stroke={5} />
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                        {[
                          { label: 'Commits', value: m.total_commits },
                          { label: 'PRs',     value: m.prs_merged   },
                          { label: 'Reviews', value: m.pr_reviews_given },
                        ].map(stat => (
                          <div key={stat.label} className={`rounded-xl py-2 px-1 ${G ? 'bg-white/5' : 'bg-slate-50'}`}>
                            <p className="text-base font-black" style={{ color }}>
                              <AnimatedNumber value={stat.value} />
                            </p>
                            <p className={`text-[10px] font-bold ${G ? 'text-slate-500' : 'text-slate-400'}`}>{stat.label}</p>
                          </div>
                        ))}
                      </div>

                      {m.leadership_signal === 'High' && (
                        <div className="mt-3 flex items-center gap-1.5 text-[10px] font-bold text-amber-500">
                          <Award className="h-3 w-3" /> Team Leader Signal
                        </div>
                      )}

                      <p className={`mt-2 text-[10px] leading-relaxed line-clamp-2 ${G ? 'text-slate-500' : 'text-slate-400'}`}>
                        {m.ai_qualitative_verdict}
                      </p>

                      <div className={`mt-3 text-[10px] font-semibold ${G ? 'text-indigo-400' : 'text-indigo-600'} group-hover:opacity-100 opacity-60 transition-opacity`}>
                        Click for deep dive →
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Contribution Volume Bar Chart */}
              <div className={`rounded-2xl border p-6 ${G ? 'bg-[#0d1424] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-md'}`}>
                <h3 className="text-sm font-black mb-1 flex items-center gap-2">
                  <BarChart2 className="h-4 w-4 text-indigo-400" />
                  Contribution Volume Comparison
                </h3>
                <p className={`text-[11px] mb-4 ${G ? 'text-slate-500' : 'text-slate-400'}`}>
                  Weighted score accounts for commit quality, LOC, files touched — not just raw count
                </p>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={data.members.map((m, i) => ({
                    name: m.display_name.split(' ')[0],
                    'Weighted Score': m.weighted_contribution_score,
                    'Commits': m.total_commits,
                    'PR Reviews': m.pr_reviews_given,
                    color: MEMBER_COLORS[i]
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke={G ? 'rgba(255,255,255,0.06)' : '#f1f5f9'} />
                    <XAxis dataKey="name" tick={{ fill: G ? '#94a3b8' : '#64748b', fontSize: 11 }} />
                    <YAxis tick={{ fill: G ? '#64748b' : '#94a3b8', fontSize: 11 }} />
                    <Tooltip content={<CustomTooltip darkMode={G} />} />
                    <Legend wrapperStyle={{ fontSize: 11, color: G ? '#94a3b8' : '#64748b' }} />
                    <Bar dataKey="Weighted Score" fill="#6366f1" radius={[6,6,0,0]} />
                    <Bar dataKey="Commits"        fill="#10b981" radius={[6,6,0,0]} />
                    <Bar dataKey="PR Reviews"     fill="#f59e0b" radius={[6,6,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* ── TAB: TIMELINE ─────────────────────────────────────────────── */}
          {activeTab === 'timeline' && (
            <div className={`rounded-2xl border p-6 space-y-4 ${G ? 'bg-[#0d1424] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-md'}`}>
              <div>
                <h3 className="text-sm font-black flex items-center gap-2">
                  <Activity className="h-4 w-4 text-indigo-400" />
                  Submission History Timeline
                </h3>
                <p className={`text-[11px] mt-0.5 ${G ? 'text-slate-500' : 'text-slate-400'}`}>
                  Steady contribution vs. last-minute crunch — the red zone reveals deadline panic
                </p>
              </div>

              {data.last_minute_risk_flag && (
                <div className="flex items-start gap-2 rounded-xl px-4 py-3 border bg-amber-50 border-amber-200 text-amber-700 text-xs font-semibold">
                  <Clock className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>⚠ Last-Minute Risk Detected: {data.last_minute_risk_reason}</span>
                </div>
              )}

              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={mergedTimeline} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <defs>
                    {data.members.map((m, i) => (
                      <linearGradient key={m.username} id={`grad-${m.username}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor={MEMBER_COLORS[i]} stopOpacity={0.35} />
                        <stop offset="95%" stopColor={MEMBER_COLORS[i]} stopOpacity={0.03} />
                      </linearGradient>
                    ))}
                    {/* Red zone for last date */}
                    <linearGradient id="crunch-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%"  stopColor="#ef4444" stopOpacity={0.18} />
                      <stop offset="100%" stopColor="#ef4444" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={G ? 'rgba(255,255,255,0.06)' : '#f1f5f9'} />
                  <XAxis dataKey="date" tick={{ fill: G ? '#94a3b8' : '#64748b', fontSize: 10 }} />
                  <YAxis tick={{ fill: G ? '#64748b' : '#94a3b8', fontSize: 10 }} />
                  <Tooltip content={<CustomTooltip darkMode={G} />} />
                  <Legend wrapperStyle={{ fontSize: 11, color: G ? '#94a3b8' : '#64748b' }} />
                  {data.members.map((m, i) => (
                    <Area key={m.username}
                      type="monotone"
                      dataKey={m.display_name}
                      stroke={MEMBER_COLORS[i]}
                      strokeWidth={2}
                      fill={`url(#grad-${m.username})`}
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 2 }}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>

              {/* Per-member crunch indicator */}
              <div className="grid gap-3 sm:grid-cols-2">
                {data.members.map((m, i) => (
                  <div key={m.username} className={`flex items-center gap-3 rounded-xl px-4 py-3 border ${
                    G ? 'bg-white/4 border-white/10' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div className="h-3 w-3 rounded-full shrink-0" style={{ background: MEMBER_COLORS[i] }} />
                    <span className="text-xs font-bold flex-1">{m.display_name}</span>
                    {m.is_last_minute
                      ? <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold bg-amber-100 border border-amber-300 text-amber-700"><Clock className="h-3 w-3" /> Crunch Risk</span>
                      : <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold bg-emerald-100 border border-emerald-300 text-emerald-700"><CheckCircle2 className="h-3 w-3" /> Steady</span>
                    }
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── TAB: RADAR / DEEP DIVE ────────────────────────────────────── */}
          {activeTab === 'radar' && (
            <div className="space-y-4">
              {/* Member selector */}
              <div className="flex gap-2 overflow-x-auto pb-1">
                {data.members.map((m, i) => (
                  <button key={m.username} id={`radar-member-${m.username}`}
                    onClick={() => setSelectedMember(i)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all whitespace-nowrap ${
                      selectedMember === i
                        ? 'text-white border-transparent shadow-lg'
                        : G ? 'border-white/15 text-slate-400 hover:bg-white/5' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                    style={selectedMember === i ? { background: MEMBER_COLORS[i], boxShadow: `0 4px 16px ${MEMBER_COLORS[i]}50` } : {}}>
                    <img src={m.avatar_url} alt="" className="h-5 w-5 rounded-full"
                      onError={e => { e.target.src = `https://api.dicebear.com/8.x/initials/svg?seed=${m.display_name}` }} />
                    {m.display_name}
                  </button>
                ))}
              </div>

              {member && (
                <div className="grid gap-4 lg:grid-cols-2">
                  {/* Radar Chart */}
                  <div className={`rounded-2xl border p-6 ${G ? 'bg-[#0d1424] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-md'}`}>
                    <h3 className="text-sm font-black mb-4 flex items-center gap-2">
                      <Target className="h-4 w-4 text-indigo-400" />
                      {member.display_name} — Contribution Profile
                    </h3>
                    <ResponsiveContainer width="100%" height={260}>
                      <RadarChart data={member.radar_data}>
                        <PolarGrid stroke={G ? 'rgba(255,255,255,0.1)' : '#e2e8f0'} />
                        <PolarAngleAxis dataKey="subject" tick={{ fill: G ? '#94a3b8' : '#64748b', fontSize: 11, fontWeight: 600 }} />
                        <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
                        <Radar
                          name={member.display_name}
                          dataKey="score"
                          stroke={MEMBER_COLORS[selectedMember]}
                          fill={MEMBER_COLORS[selectedMember]}
                          fillOpacity={0.25}
                          strokeWidth={2}
                          dot={{ r: 3, fill: MEMBER_COLORS[selectedMember] }}
                        />
                        <Tooltip content={<CustomTooltip darkMode={G} />} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Stats detail */}
                  <div className={`rounded-2xl border p-6 space-y-4 ${G ? 'bg-[#0d1424] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-md'}`}>
                    <div className="flex items-center gap-3">
                      <img src={member.avatar_url} alt={member.display_name}
                        className="h-12 w-12 rounded-full border-2"
                        style={{ borderColor: MEMBER_COLORS[selectedMember] }}
                        onError={e => { e.target.src = `https://api.dicebear.com/8.x/initials/svg?seed=${member.display_name}` }} />
                      <div>
                        <p className="font-extrabold">{member.display_name}</p>
                        <p className={`text-xs ${G ? 'text-slate-400' : 'text-slate-500'}`}>{member.claimed_role}</p>
                        <VerdictBadge verdict={member.role_consistency?.verdict} />
                      </div>
                      <div className="ml-auto">
                        <ScoreRing score={member.weighted_contribution_score} size={60} stroke={5} />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { label: 'Total Commits',    value: member.total_commits },
                        { label: 'Lines Added',      value: `+${member.lines_added?.toLocaleString()}` },
                        { label: 'Lines Deleted',    value: `-${member.lines_deleted?.toLocaleString()}` },
                        { label: 'Files Changed',    value: member.files_changed },
                        { label: 'PRs Opened',       value: member.prs_opened },
                        { label: 'PRs Merged',       value: `${member.prs_merged} (${Math.round(member.pr_merge_rate * 100)}%)` },
                        { label: 'PR Reviews Given', value: member.pr_reviews_given },
                        { label: 'Issues Closed',    value: `${member.issues_closed}/${member.issues_assigned}` },
                      ].map(stat => (
                        <div key={stat.label} className={`rounded-xl px-3 py-2.5 ${G ? 'bg-white/5' : 'bg-slate-50'}`}>
                          <p className={`text-[10px] font-bold uppercase ${G ? 'text-slate-500' : 'text-slate-400'}`}>{stat.label}</p>
                          <p className="text-sm font-black mt-0.5">{stat.value}</p>
                        </div>
                      ))}
                    </div>

                    <div className={`rounded-xl p-3 border-l-4 text-xs leading-relaxed ${
                      G ? 'bg-white/5 border-indigo-500 text-slate-300' : 'bg-indigo-50 border-indigo-500 text-slate-700'
                    }`}>
                      <p className="font-bold mb-1 text-indigo-400">AI Verdict</p>
                      {member.ai_qualitative_verdict}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── TAB: ROLE FLAGS ───────────────────────────────────────────── */}
          {activeTab === 'flags' && (
            <div className="space-y-4">
              <div className={`rounded-2xl border p-6 ${G ? 'bg-[#0d1424] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-md'}`}>
                <h3 className="text-sm font-black mb-1 flex items-center gap-2">
                  <Shield className="h-4 w-4 text-indigo-400" />
                  Role Consistency Intelligence™
                </h3>
                <p className={`text-[11px] mb-5 ${G ? 'text-slate-500' : 'text-slate-400'}`}>
                  Cross-checking each member's <strong>claimed role</strong> against their <strong>actual Git evidence</strong> — file types touched, commit topics, PR patterns. This is the same consistency-checker pattern used in FraudGuard and Skill Verify.
                </p>

                <div className="space-y-3">
                  {data.members.map((m, i) => {
                    const rc = m.role_consistency || {}
                    const verdictCfg = VERDICT_CONFIG[rc.verdict] || VERDICT_CONFIG.CONSISTENT
                    const Icon = verdictCfg.icon
                    const expanded = expandedFlag === m.username

                    return (
                      <div key={m.username} id={`flag-card-${m.username}`}
                        className={`rounded-2xl border overflow-hidden transition-all ${
                          G ? 'bg-white/4 border-white/10' : 'bg-white border-slate-200'
                        }`}
                        style={{ borderLeftWidth: 4, borderLeftColor: verdictCfg.text }}>

                        <button className="w-full flex items-center gap-4 p-4 text-left"
                          onClick={() => setExpandedFlag(expanded ? null : m.username)}>
                          <img src={m.avatar_url} alt={m.display_name}
                            className="h-10 w-10 rounded-full border-2"
                            style={{ borderColor: MEMBER_COLORS[i] }}
                            onError={e => { e.target.src = `https://api.dicebear.com/8.x/initials/svg?seed=${m.display_name}` }} />

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-extrabold text-sm">{m.display_name}</span>
                              <span className={`text-xs px-2 py-0.5 rounded-full border font-semibold ${
                                G ? 'border-white/15 text-slate-400 bg-white/5' : 'border-slate-200 text-slate-500 bg-slate-50'
                              }`}>
                                Claimed: {rc.claimed_role || 'Unknown'}
                              </span>
                              <VerdictBadge verdict={rc.verdict} />
                            </div>
                            <p className={`text-xs mt-1 truncate ${G ? 'text-slate-400' : 'text-slate-500'}`}>
                              {rc.actual_evidence}
                            </p>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <div className="text-right">
                              <p className="text-[10px] font-bold text-slate-400">Confidence</p>
                              <p className="text-sm font-black" style={{ color: verdictCfg.text }}>{rc.confidence}%</p>
                            </div>
                            {expanded ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                          </div>
                        </button>

                        {expanded && (
                          <div className={`px-4 pb-4 space-y-3 border-t ${G ? 'border-white/10' : 'border-slate-100'}`}>
                            <div className={`mt-3 rounded-xl p-4 border text-xs leading-relaxed space-y-2 ${
                              rc.verdict === 'CONSISTENT'
                                ? G ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : rc.verdict === 'FLAGGED'
                                  ? G ? 'bg-rose-500/10 border-rose-500/25 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-800'
                                  : G ? 'bg-amber-500/10 border-amber-500/25 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-800'
                            }`}>
                              <p className="font-extrabold flex items-center gap-1.5">
                                <Icon className="h-3.5 w-3.5" />
                                {verdictCfg.label} — {rc.confidence}% Confidence
                              </p>
                              <p>{rc.actual_evidence}</p>
                              {rc.flag_reason && (
                                <p className="font-semibold border-t border-current/20 pt-2 mt-2">
                                  ⚑ Flag Reason: {rc.flag_reason}
                                </p>
                              )}
                            </div>

                            {rc.top_file_types?.length > 0 && (
                              <div>
                                <p className={`text-[11px] font-bold mb-2 ${G ? 'text-slate-400' : 'text-slate-500'}`}>Top File Types Touched:</p>
                                <div className="flex flex-wrap gap-2">
                                  {rc.top_file_types.map(ft => (
                                    <span key={ft} className={`rounded-lg px-2 py-1 text-[10px] font-mono font-bold border ${
                                      G ? 'bg-white/8 border-white/15 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'
                                    }`}>{ft}</span>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div className={`rounded-xl p-3 border-l-4 text-xs leading-relaxed ${
                              G ? 'bg-white/5 border-indigo-500 text-slate-300' : 'bg-indigo-50 border-indigo-500 text-slate-700'
                            }`}>
                              <p className="font-bold mb-1 text-indigo-400">Recruiter Verdict</p>
                              {m.ai_qualitative_verdict}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ── TAB: PR LEADERSHIP BOARD ──────────────────────────────────── */}
          {activeTab === 'prs' && (
            <div className={`rounded-2xl border p-6 ${G ? 'bg-[#0d1424] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-md'}`}>
              <div className="mb-5">
                <h3 className="text-sm font-black flex items-center gap-2">
                  <GitPullRequest className="h-4 w-4 text-indigo-400" />
                  PR Review Leadership Board
                </h3>
                <p className={`text-[11px] mt-0.5 ${G ? 'text-slate-500' : 'text-slate-400'}`}>
                  Reviewing teammates' PRs is a leadership signal — feeds directly into the Talent Score Leadership sub-dimension.
                  Small, focused PRs = healthy shipping cadence. One giant PR = integration risk.
                </p>
              </div>

              {/* Table */}
              <div className="overflow-x-auto rounded-xl border" style={{ borderColor: G ? 'rgba(255,255,255,0.1)' : '#e2e8f0' }}>
                <table className="w-full text-xs">
                  <thead>
                    <tr className={G ? 'bg-white/5 text-slate-400' : 'bg-slate-50 text-slate-500'}>
                      {['Member', 'PRs Opened', 'PRs Merged', 'Merge Rate', 'PR Size', 'Reviews Given', 'Leadership', 'Score'].map(h => (
                        <th key={h} className="px-4 py-3 text-left font-bold">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {prTableData.map((row, i) => (
                      <tr key={row.name}
                        className={`border-t transition-colors ${
                          G ? 'border-white/8 hover:bg-white/5' : 'border-slate-100 hover:bg-slate-50'
                        }`}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-2.5 w-2.5 rounded-full" style={{ background: MEMBER_COLORS[i] }} />
                            <span className="font-extrabold">{row.name}</span>
                            {row.leadership === 'High' && <span className="text-amber-500">🏆</span>}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-semibold">{row.prs_opened}</td>
                        <td className="px-4 py-3 font-semibold">{row.prs_merged}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-16 rounded-full bg-slate-200 overflow-hidden">
                              <div className="h-full rounded-full bg-emerald-500"
                                style={{ width: `${row.merge_rate}%` }} />
                            </div>
                            <span className="font-bold text-emerald-500">{row.merge_rate}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2 py-0.5 font-bold border text-[10px] ${
                            row.size === 'small'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : row.size === 'medium'
                                ? 'bg-amber-50 border-amber-200 text-amber-700'
                                : 'bg-rose-50 border-rose-200 text-rose-700'
                          }`}>
                            {row.size}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-extrabold text-indigo-400">{row.reviews}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2 py-0.5 font-bold border text-[10px] ${
                            row.leadership === 'High'
                              ? 'bg-amber-50 border-amber-300 text-amber-700'
                              : row.leadership === 'Medium'
                                ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                                : 'bg-slate-100 border-slate-200 text-slate-600'
                          }`}>
                            {row.leadership}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-16 rounded-full bg-slate-200 overflow-hidden">
                              <div className="h-full rounded-full"
                                style={{ width: `${row.score}%`, background: MEMBER_COLORS[i] }} />
                            </div>
                            <span className="font-extrabold" style={{ color: MEMBER_COLORS[i] }}>{row.score}</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* PR size legend */}
              <div className={`mt-4 flex flex-wrap gap-4 text-[11px] font-semibold ${G ? 'text-slate-400' : 'text-slate-500'}`}>
                <span>📏 <strong>PR Size Guide:</strong></span>
                <span className="text-emerald-600">Small (&lt;100 LOC) = ✅ Focused, reviewable, healthy</span>
                <span className="text-amber-600">Medium (100–500 LOC) = ⚠ Acceptable</span>
                <span className="text-rose-600">Large (&gt;500 LOC) = 🚨 Review risk, integration complexity</span>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
