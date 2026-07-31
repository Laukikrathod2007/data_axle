import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Search, Sparkles, Zap, Shield, ShieldCheck, ShieldAlert,
  ChevronDown, ChevronUp, GitBranch, Star, Users, FileText,
  BarChart3, Brain, Target, TrendingUp, Award, MapPin,
  Clock, CheckCircle2, ArrowRight, RefreshCw, Database,
  Code2, Globe, Trophy, Cpu, Layers, Activity, Filter
} from 'lucide-react'

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const KANBAN_COLS = ['Discovered', 'AI Shortlisted', 'TruGen Interviewed', 'Hired']

const CONF_META = {
  green:  { icon: '🟢', label: 'GitHub Verified',  color: 'text-emerald-400' },
  yellow: { icon: '🟡', label: 'Inferred',          color: 'text-amber-400'   },
  grey:   { icon: '⚪', label: 'Self-reported',     color: 'text-slate-400'   },
}

const TRUST_META = {
  verified: { icon: ShieldCheck, label: 'GitHub Verified',     color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30' },
  partial:  { icon: ShieldAlert, label: 'Partially Verified',  color: 'text-amber-400',   bg: 'bg-amber-500/10 border-amber-500/30'     },
  unverified:{ icon: Shield,     label: 'Unverified',          color: 'text-slate-400',   bg: 'bg-slate-500/10 border-slate-500/30'     },
}

// ─────────────────────────────────────────────────────────────────────────────
// PERFECTLY CENTERED CIRCULAR PROGRESS
// ─────────────────────────────────────────────────────────────────────────────
function CircleProgress({ value, size = 68, strokeWidth = 6, color = '#6366f1', label, sublabel, G }) {
  const r = (size - strokeWidth * 2) / 2
  const circ = 2 * Math.PI * r
  const dash = (value / 100) * circ
  const cx = size / 2
  const cy = size / 2

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="rotate-[-90deg]">
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            strokeWidth={strokeWidth}
            stroke={G ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}
          />
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            strokeWidth={strokeWidth}
            stroke={color}
            strokeDasharray={`${dash} ${circ}`}
            strokeLinecap="round"
            style={{ transition: 'stroke-dasharray 0.9s cubic-bezier(.4,0,.2,1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="text-xs font-black tracking-tight" style={{ color }}>
            {value}%
          </span>
        </div>
      </div>
      <div className={`text-xs font-extrabold text-center mt-2 ${G ? 'text-slate-200' : 'text-slate-700'}`}>
        {label}
      </div>
      {sublabel && (
        <div className={`text-[11px] text-center ${G ? 'text-slate-400' : 'text-slate-500'}`}>
          {sublabel}
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// MATCH FORMULA BAR
// ─────────────────────────────────────────────────────────────────────────────
function MatchFormulaBar({ metrics, G }) {
  const components = [
    { label: 'Skill Similarity', key: 'skill_sim', weight: '×0.40', color: '#6366f1', bg: 'bg-indigo-500' },
    { label: 'Project Relevance', key: 'proj_rel', weight: '×0.30', color: '#a855f7', bg: 'bg-purple-500' },
    { label: 'Talent Alignment', key: 'talent_align', weight: '×0.20', color: '#f59e0b', bg: 'bg-amber-500' },
    { label: 'Experience Fit', key: 'exp_fit', weight: '×0.10', color: '#10b981', bg: 'bg-emerald-500' },
  ]

  return (
    <div className={`rounded-xl p-4 space-y-3 ${G ? 'bg-white/5 border border-white/10' : 'bg-slate-50 border border-slate-200'}`}>
      <div className="flex items-center gap-2 mb-1">
        <BarChart3 className="h-4 w-4 text-indigo-400" />
        <span className={`text-xs font-extrabold uppercase tracking-wider ${G ? 'text-slate-200' : 'text-slate-700'}`}>
          Match Formula Breakdown
        </span>
      </div>
      {components.map(c => (
        <div key={c.key} className="space-y-1">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className={G ? 'text-slate-300' : 'text-slate-700'}>
              {c.label} <span className="opacity-60 text-[11px] font-normal">{c.weight}</span>
            </span>
            <span className="font-black text-sm" style={{ color: c.color }}>
              {metrics[c.key] ?? '—'}%
            </span>
          </div>
          <div className={`h-2 rounded-full ${G ? 'bg-white/10' : 'bg-slate-200'}`}>
            <div
              className={`h-full rounded-full ${c.bg} transition-all duration-700`}
              style={{ width: `${metrics[c.key] ?? 0}%` }}
            />
          </div>
        </div>
      ))}
      <div className={`pt-3 mt-2 border-t flex items-center justify-between ${G ? 'border-white/10' : 'border-slate-200'}`}>
        <span className={`text-xs font-extrabold ${G ? 'text-slate-300' : 'text-slate-600'}`}>
          = Weighted Match Score
        </span>
        <span className="text-base font-black text-emerald-400">{metrics.match_pct}%</span>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// SKILL CHIP
// ─────────────────────────────────────────────────────────────────────────────
function SkillChip({ skill, G }) {
  const meta = CONF_META[skill.confidence] || CONF_META.grey
  return (
    <span
      title={`${meta.label} — Source: ${skill.source}`}
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold border cursor-help transition-all hover:scale-105 ${
        G
          ? 'bg-indigo-500/10 border-indigo-500/25 text-indigo-300'
          : 'bg-indigo-50 border-indigo-200 text-indigo-800'
      }`}
    >
      <span className="text-xs">{meta.icon}</span>
      {skill.name}
    </span>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// TRUST BADGE
// ─────────────────────────────────────────────────────────────────────────────
function TrustBadge({ level }) {
  const meta = TRUST_META[level] || TRUST_META.unverified
  const Icon = meta.icon
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border ${meta.bg} ${meta.color}`}>
      <Icon className="h-3.5 w-3.5" />
      {meta.label}
    </span>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// PROMINENT & HIGH-CONTRAST PARSED INTENT CHIPS
// ─────────────────────────────────────────────────────────────────────────────
function ParsedIntentChips({ intent, G }) {
  if (!intent) return null
  const chips = []

  if (intent.role) chips.push({ label: 'Role', value: intent.role, color: 'indigo' })
  if (intent.skills?.length) chips.push({ label: 'Skills', value: intent.skills.join(', '), color: 'purple' })
  if (intent.location) chips.push({ label: 'Location', value: intent.location, color: 'cyan' })
  if (intent.experience_years) chips.push({ label: 'Min Exp', value: `${intent.experience_years}+ yrs`, color: 'amber' })
  if (intent.special_signals?.length) {
    intent.special_signals.forEach(sig => {
      chips.push({ label: sig === 'hackathon' ? '🏆 Hackathon' : sig === 'open_source' ? '🌐 Open Source' : sig, value: 'Required', color: 'emerald' })
    })
  }

  if (!chips.length) return null

  // High-contrast color themes for Light and Dark modes
  const getChipStyle = (color) => {
    if (G) {
      // Dark Mode
      const darkMap = {
        indigo:  { bg: 'bg-indigo-950/80 border-indigo-500/50', label: 'text-indigo-300', val: 'text-white' },
        purple:  { bg: 'bg-purple-950/80 border-purple-500/50', label: 'text-purple-300', val: 'text-white' },
        cyan:    { bg: 'bg-cyan-950/80 border-cyan-500/50',     label: 'text-cyan-300',   val: 'text-white' },
        amber:   { bg: 'bg-amber-950/80 border-amber-500/50',   label: 'text-amber-300',  val: 'text-white' },
        emerald: { bg: 'bg-emerald-950/80 border-emerald-500/50',label: 'text-emerald-300',val: 'text-white' },
      }
      return darkMap[color] || darkMap.indigo
    } else {
      // Light Mode — Crisp high-contrast colors!
      const lightMap = {
        indigo:  { bg: 'bg-indigo-50 border-indigo-300 shadow-sm', label: 'text-indigo-900', val: 'text-indigo-700' },
        purple:  { bg: 'bg-purple-50 border-purple-300 shadow-sm', label: 'text-purple-900', val: 'text-purple-700' },
        cyan:    { bg: 'bg-cyan-50 border-cyan-300 shadow-sm',     label: 'text-cyan-900',   val: 'text-cyan-700' },
        amber:   { bg: 'bg-amber-50 border-amber-300 shadow-sm',   label: 'text-amber-900',  val: 'text-amber-800' },
        emerald: { bg: 'bg-emerald-50 border-emerald-300 shadow-sm',label: 'text-emerald-900',val: 'text-emerald-700' },
      }
      return lightMap[color] || lightMap.indigo
    }
  }

  return (
    <div className={`p-4 rounded-2xl border-2 transition-all ${
      G ? 'bg-[#0f1b2e] border-indigo-500/30 shadow-lg' : 'bg-slate-50 border-indigo-200/80 shadow-md'
    }`}>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-indigo-600 text-white shadow-sm uppercase tracking-wider">
            <Filter className="h-3.5 w-3.5" /> Parsed Intent →
          </span>
        </div>
        <div className="flex flex-wrap gap-2.5 items-center">
          {chips.map((chip, i) => {
            const style = getChipStyle(chip.color)
            return (
              <div
                key={i}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 border ${style.bg}`}
              >
                <span className={`text-xs font-black uppercase tracking-wide ${style.label}`}>
                  {chip.label}:
                </span>
                <span className={`text-xs font-extrabold ${style.val}`}>
                  {chip.value}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// CANDIDATE MATCH CARD
// ─────────────────────────────────────────────────────────────────────────────
function CandidateMatchCard({ cand, rank, G, onMoveToKanban }) {
  const [expanded, setExpanded] = useState(false)
  const m = cand.metrics

  const avatarColors = ['bg-indigo-600', 'bg-purple-600', 'bg-emerald-600', 'bg-pink-600', 'bg-amber-600', 'bg-cyan-600']
  const avatarColor = avatarColors[rank % avatarColors.length]

  const matchGrade = m.match_pct >= 90 ? 'text-emerald-400' : m.match_pct >= 75 ? 'text-amber-400' : 'text-slate-400'
  const matchBg    = m.match_pct >= 90 ? 'bg-emerald-500/15 border-emerald-500/30' : m.match_pct >= 75 ? 'bg-amber-500/15 border-amber-500/30' : 'bg-slate-500/15 border-slate-500/30'

  return (
    <div
      className={`rounded-2xl border flex flex-col transition-all duration-300 hover:-translate-y-1 ${
        G
          ? 'bg-[#0d1526] border-white/10 shadow-xl hover:border-indigo-500/40 hover:shadow-indigo-500/10'
          : 'bg-white border-slate-200 shadow-md hover:border-indigo-300 hover:shadow-indigo-100'
      }`}
    >
      {/* ── Card Header ── */}
      <div className="p-6 space-y-4">
        {/* Rank + Avatar + Match Badge */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="relative">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${avatarColor} text-white font-black text-base shadow-lg`}>
                {cand.initials}
              </div>
              {rank === 0 && (
                <div className="absolute -top-1 -right-1 w-5 h-5 bg-amber-400 rounded-full flex items-center justify-center border-2 border-[#0d1526]">
                  <Star className="h-3 w-3 text-white" />
                </div>
              )}
            </div>
            <div>
              <h4 className={`font-black text-base leading-tight ${G ? 'text-white' : 'text-slate-900'}`}>{cand.name}</h4>
              <p className="text-indigo-400 text-xs font-bold mt-0.5">{cand.role}</p>
              <div className="flex items-center gap-1 mt-1">
                <MapPin className="h-3 w-3 text-slate-400" />
                <p className={`text-xs font-semibold ${G ? 'text-slate-400' : 'text-slate-500'}`}>{cand.location}</p>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className={`rounded-full border px-3 py-1 text-sm font-black ${matchBg} ${matchGrade}`}>
              ⚡ {m.match_pct}%
            </span>
            <TrustBadge level={cand.trust_level} />
          </div>
        </div>

        {/* Quick signal badges */}
        <div className="flex flex-wrap gap-2">
          {cand.hackathon_winner && (
            <span className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold bg-amber-500/10 border border-amber-500/25 text-amber-400">
              <Trophy className="h-3.5 w-3.5" /> Hackathon Winner
            </span>
          )}
          {cand.open_source_contributor && (
            <span className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold bg-cyan-500/10 border border-cyan-500/25 text-cyan-400">
              <Globe className="h-3.5 w-3.5" /> Open Source
            </span>
          )}
          <span className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${G ? 'bg-white/5 border border-white/10 text-slate-300' : 'bg-slate-100 border border-slate-200 text-slate-700'}`}>
            <Clock className="h-3.5 w-3.5" /> {cand.experience_years}yr exp
          </span>
          <span className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${G ? 'bg-purple-500/10 border border-purple-500/25 text-purple-400' : 'bg-purple-50 border border-purple-200 text-purple-700'}`}>
            <Activity className="h-3.5 w-3.5" /> Talent {cand.talent_score}
          </span>
        </div>

        {/* Metric circles — perfectly aligned */}
        <div className={`grid grid-cols-4 gap-2 pt-4 pb-1 border-t border-b ${G ? 'border-white/10' : 'border-slate-100'}`}>
          <CircleProgress value={m.skill_sim} size={64} strokeWidth={6} color="#6366f1" label="Skill Sim" G={G} />
          <CircleProgress value={m.cult_fit}  size={64} strokeWidth={6} color="#10b981" label="Cult Fit" G={G} />
          <CircleProgress value={m.proj_rel}  size={64} strokeWidth={6} color="#a855f7" label="Proj Rel" G={G} />
          <CircleProgress value={m.talent_align} size={64} strokeWidth={6} color="#f59e0b" label="Talent" G={G} />
        </div>

        {/* Skill chips (confidence-tagged) */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {(cand.skills || []).slice(0, 8).map((s, i) => (
            <SkillChip key={i} skill={typeof s === 'string' ? { name: s, confidence: 'grey', source: 'resume' } : s} G={G} />
          ))}
        </div>

        {/* Expand toggle */}
        <button
          onClick={() => setExpanded(v => !v)}
          className={`w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-black uppercase tracking-wider transition-all ${
            G
              ? 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
          }`}
        >
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          {expanded ? 'Hide Analysis' : 'Why this match? ▸'}
        </button>
      </div>

      {/* ── Expanded Panel ── */}
      {expanded && (
        <div className={`px-6 pb-6 space-y-4 border-t ${G ? 'border-white/10' : 'border-slate-100'}`}>
          {/* Match Formula */}
          <div className="pt-4">
            <MatchFormulaBar metrics={m} G={G} />
          </div>

          {/* Cultural Fit Evidence */}
          {cand.cultural_fit_notes?.length > 0 && (
            <div className={`rounded-xl p-4 space-y-2 ${G ? 'bg-emerald-500/5 border border-emerald-500/20' : 'bg-emerald-50 border border-emerald-200'}`}>
              <div className="flex items-center gap-2 mb-1">
                <Users className="h-4 w-4 text-emerald-400" />
                <span className="text-xs font-extrabold text-emerald-400 uppercase tracking-wider">Cultural Fit Evidence</span>
              </div>
              <ul className="space-y-2">
                {cand.cultural_fit_notes.map((note, i) => (
                  <li key={i} className={`text-xs flex items-start gap-2.5 font-medium leading-relaxed ${G ? 'text-slate-200' : 'text-slate-700'}`}>
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                    {note}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Project Evidence */}
          {cand.project_evidence?.length > 0 && (
            <div className={`rounded-xl p-4 space-y-2 ${G ? 'bg-purple-500/5 border border-purple-500/20' : 'bg-purple-50 border border-purple-200'}`}>
              <div className="flex items-center gap-2 mb-1">
                <Code2 className="h-4 w-4 text-purple-400" />
                <span className="text-xs font-extrabold text-purple-400 uppercase tracking-wider">Project → Requirement Evidence</span>
              </div>
              <div className="space-y-2.5">
                {cand.project_evidence.slice(0, 2).map((ev, i) => (
                  <div key={i} className={`rounded-lg p-3 ${G ? 'bg-white/5 border border-white/8' : 'bg-white border border-purple-100'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <GitBranch className="h-3.5 w-3.5 text-purple-400" />
                      <span className="text-xs font-extrabold text-purple-400">{ev.project_name}</span>
                      <ArrowRight className="h-3 w-3 text-slate-400" />
                      <span className={`text-xs font-bold ${G ? 'text-slate-200' : 'text-slate-800'}`}>{ev.requirement}</span>
                    </div>
                    <p className={`text-xs leading-relaxed font-normal ${G ? 'text-slate-300' : 'text-slate-600'}`}>{ev.evidence}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* GitHub Activity */}
          {cand.github_activity && (
            <div className={`rounded-xl p-4 ${G ? 'bg-white/5 border border-white/10' : 'bg-slate-50 border border-slate-200'}`}>
              <div className="flex items-center gap-2 mb-2">
                <GitBranch className="h-4 w-4 text-indigo-400" />
                <span className="text-xs font-extrabold text-indigo-400 uppercase tracking-wider">GitHub Activity</span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'PR Reviews', value: cand.github_activity.pr_reviews },
                  { label: 'Collab Repos', value: cand.github_activity.collaboration_repos },
                  { label: 'OSS Contribs', value: cand.github_activity.open_source_contribs },
                ].map(stat => (
                  <div key={stat.label} className="text-center">
                    <div className={`text-lg font-black ${G ? 'text-white' : 'text-slate-900'}`}>{stat.value}</div>
                    <div className={`text-xs font-semibold ${G ? 'text-slate-400' : 'text-slate-500'}`}>{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Move to pipeline */}
          <div className="space-y-2">
            <p className={`text-xs font-extrabold uppercase tracking-wider ${G ? 'text-slate-400' : 'text-slate-500'}`}>MOVE TO PIPELINE →</p>
            <div className="flex flex-wrap gap-2">
              {KANBAN_COLS.map(col => (
                <button
                  key={col}
                  onClick={() => onMoveToKanban(cand.id, col)}
                  className="rounded-lg px-3 py-1.5 text-xs font-bold bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/25 transition-all"
                >
                  {col}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// SKELETON CARD LOADER
// ─────────────────────────────────────────────────────────────────────────────
function SkeletonCard({ G }) {
  return (
    <div className={`rounded-2xl border p-6 space-y-4 animate-pulse ${G ? 'bg-[#0d1526] border-white/10' : 'bg-white border-slate-200'}`}>
      <div className="flex items-center gap-3">
        <div className={`h-12 w-12 rounded-2xl ${G ? 'bg-white/10' : 'bg-slate-200'}`} />
        <div className="space-y-2 flex-1">
          <div className={`h-4 w-36 rounded ${G ? 'bg-white/10' : 'bg-slate-200'}`} />
          <div className={`h-3 w-24 rounded ${G ? 'bg-white/6' : 'bg-slate-100'}`} />
        </div>
        <div className={`h-8 w-20 rounded-full ${G ? 'bg-emerald-500/20' : 'bg-emerald-100'}`} />
      </div>
      <div className="grid grid-cols-4 gap-2 pt-2">
        {[0,1,2,3].map(i => (
          <div key={i} className={`h-16 w-16 mx-auto rounded-full ${G ? 'bg-white/6' : 'bg-slate-100'}`} />
        ))}
      </div>
      <div className="flex gap-2">
        {[0,1,2,3].map(i => (
          <div key={i} className={`h-6 w-16 rounded-lg ${G ? 'bg-white/6' : 'bg-slate-100'}`} />
        ))}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// KANBAN BOARD
// ─────────────────────────────────────────────────────────────────────────────
function KanbanBoard({ candidates, onMove, G }) {
  const colColors = {
    'Discovered':       'border-slate-400/40',
    'AI Shortlisted':   'border-indigo-500/40',
    'TruGen Interviewed':'border-purple-500/40',
    'Hired':            'border-emerald-500/40',
  }
  const colHeaderColors = {
    'Discovered':       'text-slate-400',
    'AI Shortlisted':   'text-indigo-400',
    'TruGen Interviewed':'text-purple-400',
    'Hired':            'text-emerald-400',
  }
  const dotColors = {
    'Discovered':       'bg-slate-400',
    'AI Shortlisted':   'bg-indigo-400',
    'TruGen Interviewed':'bg-purple-400',
    'Hired':            'bg-emerald-400',
  }

  return (
    <div className={`p-6 rounded-2xl border ${G ? 'bg-[#08111e] border-white/10' : 'bg-white border-slate-200 shadow-md'}`}>
      <div className="flex items-center gap-3 mb-5">
        <Layers className="h-5 w-5 text-indigo-400" />
        <h3 className={`text-lg font-black ${G ? 'text-white' : 'text-slate-900'}`}>Hiring Pipeline</h3>
        <span className={`text-xs font-semibold ${G ? 'text-slate-400' : 'text-slate-500'}`}>Kanban Board</span>
        <span className="ml-auto text-xs bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 px-3 py-1 rounded-full font-bold">
          {candidates.length} candidates tracked
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {KANBAN_COLS.map(col => {
          const colCands = candidates.filter(c => c.column === col)
          return (
            <div
              key={col}
              className={`rounded-xl border p-4 space-y-3 min-h-[200px] ${G ? `border-white/10 bg-white/3 ${colColors[col]}` : 'border-slate-200 bg-slate-50'}`}
              style={{ borderTopWidth: '3px', borderTopColor: colColors[col]?.replace('border-', '').replace('/40', '') }}
            >
              <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <div className={`h-2.5 w-2.5 rounded-full ${dotColors[col]}`} />
                  <span className={`text-xs font-black uppercase tracking-wider ${colHeaderColors[col]}`}>{col}</span>
                </div>
                <span className={`rounded-full w-6 h-6 flex items-center justify-center text-xs font-black ${
                  colCands.length > 0 ? 'bg-indigo-600 text-white' : G ? 'bg-white/10 text-slate-400' : 'bg-slate-200 text-slate-500'
                }`}>{colCands.length}</span>
              </div>
              <div className="space-y-2.5">
                {colCands.map(cand => (
                  <div
                    key={cand.id}
                    className={`p-3.5 rounded-xl border text-xs space-y-2.5 transition-all hover:scale-[1.01] ${
                      G ? 'bg-[#0d1526] border-white/10 text-white hover:border-indigo-500/40' : 'bg-white border-slate-200 text-slate-900 shadow-sm'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className={`font-bold text-sm ${G ? 'text-white' : 'text-slate-900'}`}>{cand.name}</div>
                        <div className={`text-xs font-medium ${G ? 'text-slate-400' : 'text-slate-500'}`}>{cand.role}</div>
                      </div>
                      {cand.metrics?.match_pct && (
                        <span className="text-xs font-black text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-500/25 shrink-0">
                          {cand.metrics.match_pct}%
                        </span>
                      )}
                    </div>
                    <div className="flex gap-1.5 flex-wrap pt-1">
                      {KANBAN_COLS.filter(c => c !== col).map(nextCol => (
                        <button
                          key={nextCol}
                          onClick={() => onMove(cand.id, nextCol)}
                          className="rounded-md bg-indigo-500/15 text-indigo-400 px-2 py-1 text-[11px] font-bold hover:bg-indigo-500/25 border border-indigo-500/20 transition-all"
                        >
                          → {nextCol.split(' ')[0]}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {colCands.length === 0 && (
                  <div className={`text-center py-8 text-xs font-semibold ${G ? 'text-slate-500' : 'text-slate-400'}`}>
                    <div className="text-xl mb-1">○</div>
                    Drop candidates here
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
export default function RecruiterStudio({ darkMode }) {
  const G = darkMode

  const [searchQuery, setSearchQuery] = useState('Seeking Senior GenAI Engineer with Python, FastAPI, CUDA & distributed LLM experience')
  const [isSearching, setIsSearching] = useState(false)
  const [parsedIntent, setParsedIntent] = useState(null)
  const [matchedSkillsBanner, setMatchedSkillsBanner] = useState([])
  const [searchResults, setSearchResults] = useState([])
  const [kanbanCandidates, setKanbanCandidates] = useState([])
  const [errorMsg, setErrorMsg] = useState('')
  const [hasSearched, setHasSearched] = useState(false)
  const [searchMeta, setSearchMeta] = useState(null)
  const [showLegend, setShowLegend] = useState(false)

  const inputRef = useRef(null)

  // Initial search on mount
  useEffect(() => {
    runSearch(searchQuery)
  }, [])

  const runSearch = useCallback(async (query) => {
    if (!query?.trim()) return
    setIsSearching(true)
    setErrorMsg('')
    setHasSearched(true)

    try {
      const res = await fetch(`${API_BASE}/api/match/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query.trim(), top_k: 6 })
      })

      if (!res.ok) throw new Error(`API error ${res.status}`)
      const data = await res.json()

      setParsedIntent(data.intent || null)
      setMatchedSkillsBanner(data.matched_skills_banner || [])
      setSearchMeta({ total: data.total_searched, index: data.index_type })

      const results = (data.results || []).map(c => ({
        ...c,
        column: c.column || 'Discovered'
      }))
      setSearchResults(results)

      // Sync to kanban — preserve existing columns for known candidates
      setKanbanCandidates(prev => {
        const prevMap = Object.fromEntries(prev.map(p => [p.id, p.column]))
        return results.map(c => ({ ...c, column: prevMap[c.id] || c.column }))
      })

    } catch (err) {
      console.error('Search error:', err)
      setErrorMsg('Backend not reachable — showing cached sample results.')
      // Use fallback sample data
      const fallback = getFallbackData(query)
      setSearchResults(fallback.results)
      setParsedIntent(fallback.intent)
      setMatchedSkillsBanner(fallback.matched_skills_banner)
      setKanbanCandidates(fallback.results)
    } finally {
      setIsSearching(false)
    }
  }, [])

  const handleRunSearch = () => runSearch(searchQuery)

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') runSearch(searchQuery)
  }

  const moveKanban = useCallback((candId, nextCol) => {
    setKanbanCandidates(prev => prev.map(c => c.id === candId ? { ...c, column: nextCol } : c))
    setSearchResults(prev => prev.map(c => c.id === candId ? { ...c, column: nextCol } : c))
  }, [])

  const addToKanban = useCallback((candId, col) => {
    const cand = searchResults.find(c => c.id === candId)
    if (!cand) return
    setKanbanCandidates(prev => {
      if (prev.find(c => c.id === candId)) {
        return prev.map(c => c.id === candId ? { ...c, column: col } : c)
      }
      return [...prev, { ...cand, column: col }]
    })
  }, [searchResults])

  return (
    <div className="view-enter space-y-7">

      {/* ── ORGANIZED RECRUITER AI COPILOT HERO SEARCH CARD ── */}
      <div className={`rounded-3xl border transition-all overflow-hidden ${
        G
          ? 'bg-gradient-to-b from-[#0c1629] to-[#08101d] border-indigo-500/20 shadow-2xl'
          : 'bg-gradient-to-b from-white to-slate-50 border-slate-200 shadow-xl'
      }`}>
        {/* Top Gradient Ribbon */}
        <div className="h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-400" />

        <div className="p-7 space-y-6">
          {/* Header Row: Title & Badges */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 shadow-inner">
                <Brain className="h-7 w-7 text-indigo-400" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 px-3 py-1 text-xs font-extrabold text-indigo-400">
                    <Sparkles className="h-3.5 w-3.5" /> HNSW Cosine Vector Search Engine
                  </span>
                  <span className={`text-xs rounded-full px-2.5 py-1 font-extrabold ${G ? 'bg-white/5 text-slate-300 border border-white/10' : 'bg-slate-200 text-slate-700 border border-slate-300'}`}>
                    {searchMeta ? `${searchMeta.total} candidates indexed` : '10 candidates indexed'}
                  </span>
                </div>
                <h1 className={`text-2xl sm:text-3xl font-black ${G ? 'text-white' : 'text-slate-900'}`}>
                  Recruiter AI Copilot <span className="text-indigo-400">Talent Search</span>
                </h1>
              </div>
            </div>

            {/* Matched skills banner */}
            {matchedSkillsBanner.length > 0 && (
              <div className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border ${
                G ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
              }`}>
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="text-xs font-black uppercase tracking-wider">Matches Core Stack:</span>
                <div className="flex flex-wrap gap-1">
                  {matchedSkillsBanner.slice(0, 4).map(s => (
                    <span key={s} className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-xs font-extrabold">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Search Input Bar */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className={`relative flex-1 flex items-center rounded-2xl border px-4 py-3.5 transition-all ${
              G
                ? 'border-white/20 bg-white/5 text-white focus-within:border-indigo-500 focus-within:bg-white/10 focus-within:ring-4 focus-within:ring-indigo-500/20'
                : 'border-slate-300 bg-white text-slate-900 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-100 shadow-sm'
            }`}>
              <Search className="h-5 w-5 text-indigo-400 mr-3 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type natural language query (e.g. Find GenAI lead with PyTorch & Triton)..."
                className="w-full bg-transparent text-sm sm:text-base font-bold outline-none placeholder:font-normal placeholder:text-slate-400"
              />
            </div>
            <button
              onClick={handleRunSearch}
              disabled={isSearching}
              className="btn-indigo px-8 py-3.5 text-sm font-black flex items-center justify-center gap-2.5 shrink-0 rounded-2xl disabled:opacity-60 shadow-lg"
            >
              {isSearching
                ? <><RefreshCw className="h-5 w-5 animate-spin" /> Executing Vector Search…</>
                : <><Zap className="h-5 w-5 fill-current" /> Run Vector Search ✦</>
              }
            </button>
          </div>

          {/* Prominent & High-Contrast Parsed Intent Output */}
          {parsedIntent && !isSearching && <ParsedIntentChips intent={parsedIntent} G={G} />}
        </div>
      </div>

      {/* ── ERROR BANNER ── */}
      {errorMsg && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 text-amber-400 text-sm font-bold flex items-center gap-3 shadow-md">
          <ShieldAlert className="h-5 w-5 shrink-0" />
          {errorMsg}
        </div>
      )}

      {/* ── RESULTS SECTION ── */}
      <div className="space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <h2 className={`text-xl font-black ${G ? 'text-white' : 'text-slate-900'}`}>
              Top Matched Candidates
            </h2>
            <span className={`text-xs font-extrabold rounded-full px-3 py-1 ${G ? 'bg-white/5 text-indigo-300 border border-white/10' : 'bg-indigo-50 text-indigo-700 border border-indigo-200'}`}>
              Cosine Vector Similarity
            </span>
            {searchResults.length > 0 && !isSearching && (
              <span className="text-xs font-extrabold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                {searchResults.length} results
              </span>
            )}
          </div>

          {/* Confidence legend toggle */}
          <button
            onClick={() => setShowLegend(v => !v)}
            className={`text-xs font-extrabold px-3.5 py-2 rounded-xl border transition-all ${
              G ? 'bg-white/5 border-white/10 text-slate-300 hover:text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            🟢🟡⚪ Skill Legend
          </button>
        </div>

        {/* Skill confidence legend */}
        {showLegend && (
          <div className={`rounded-2xl border p-5 flex flex-wrap gap-6 ${G ? 'bg-[#0c1629] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
            {Object.entries(CONF_META).map(([key, meta]) => (
              <div key={key} className="flex items-center gap-3">
                <span className="text-lg">{meta.icon}</span>
                <div>
                  <p className={`text-xs font-black ${G ? 'text-white' : 'text-slate-900'}`}>{meta.label}</p>
                  <p className={`text-xs ${G ? 'text-slate-400' : 'text-slate-500'}`}>
                    {key === 'green' ? 'Confirmed via GitHub commits/repos' : key === 'yellow' ? 'Inferred from project tech stacks' : 'Self-declared on resume only'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Results grid */}
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {isSearching
            ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} G={G} />)
            : searchResults.map((cand, idx) => (
                <CandidateMatchCard
                  key={cand.id}
                  cand={cand}
                  rank={idx}
                  G={G}
                  onMoveToKanban={addToKanban}
                />
              ))
          }
        </div>

        {!isSearching && hasSearched && searchResults.length === 0 && (
          <div className={`text-center py-20 rounded-3xl border ${G ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
            <Target className="h-14 w-14 mx-auto mb-4 opacity-30 text-indigo-400" />
            <p className="text-lg font-black">No candidates matched this query.</p>
            <p className="text-sm mt-1">Try broadening your natural language search terms.</p>
          </div>
        )}
      </div>

      {/* ── KANBAN BOARD ── */}
      <KanbanBoard
        candidates={kanbanCandidates}
        onMove={moveKanban}
        G={G}
      />
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// FALLBACK DATA (used when backend is offline)
// ─────────────────────────────────────────────────────────────────────────────
function getFallbackData(query) {
  const q = query.toLowerCase()
  const isDelhi = q.includes('delhi')
  const isReact = q.includes('react')
  const isHackathon = q.includes('hackathon')
  const isGenAI = q.includes('genai') || q.includes('gen ai') || q.includes('generative')
  const isOpenSource = q.includes('open source') || q.includes('opensource')

  const skills = []
  if (isGenAI) skills.push('GenAI', 'Python', 'LLM')
  if (isReact) skills.push('React', 'TypeScript')
  if (isOpenSource) skills.push('Open Source')
  if (skills.length === 0) skills.push('Python', 'FastAPI', 'CUDA')

  const intent = {
    skills,
    role: isReact ? 'React Developer' : isGenAI ? 'GenAI Engineer' : 'Software Engineer',
    location: isDelhi ? 'Delhi' : null,
    experience_years: null,
    special_signals: [...(isHackathon ? ['hackathon'] : []), ...(isOpenSource ? ['open_source'] : [])],
    required_talent_min: 70,
    summary: `Looking for ${isGenAI ? 'GenAI engineers' : isReact ? 'React developers' : 'skilled engineers'}${isDelhi ? ' from Delhi' : ''}${isHackathon ? ' with hackathon experience' : ''}`
  }

  const allCandidates = [
    {
      id: 'cand-1', name: 'Rohan Sharma', initials: 'RS', role: 'Lead GenAI Engineer',
      location: 'Delhi, India', experience_years: 6, talent_score: 94, trust_level: 'verified',
      skills: [
        { name: 'Python', confidence: 'green', source: 'github' },
        { name: 'PyTorch', confidence: 'green', source: 'github' },
        { name: 'FastAPI', confidence: 'green', source: 'github' },
        { name: 'CUDA', confidence: 'yellow', source: 'inferred' },
        { name: 'LangChain', confidence: 'green', source: 'github' },
        { name: 'LLM', confidence: 'green', source: 'github' },
      ],
      projects: [{
        name: 'LLM Serving Gateway', tech: ['Python', 'FastAPI', 'Ray', 'CUDA'],
        description: 'Multi-model inference gateway serving 10K RPS with dynamic batching.', real_vs_tutorial: 'real', stars: 312
      }],
      summary: '6-year GenAI engineer with LLM inference expertise.', hackathon_winner: true, open_source_contributor: true,
      github_activity: { pr_reviews: 142, collaboration_repos: 18, solo_repos: 7, doc_commits: 63, open_source_contribs: 4 },
      metrics: { match_pct: 96.4, skill_sim: 98, cult_fit: 94, proj_rel: 96, talent_align: 91, exp_fit: 88 },
      cultural_fit_notes: ['142 PR reviews — strong team code-review culture', '18 collaboration repos vs 7 solo — team-first developer', '4 open-source contributions — community engagement'],
      project_evidence: [{ project_name: 'LLM Serving Gateway', requirement: 'Python', evidence: 'Core language of the entire inference gateway stack.' }],
      column: 'AI Shortlisted'
    },
    {
      id: 'cand-2', name: 'Priya Patel', initials: 'PP', role: 'Senior Full Stack AI Developer',
      location: 'Bangalore, India', experience_years: 5, talent_score: 88, trust_level: 'verified',
      skills: [
        { name: 'React', confidence: 'green', source: 'github' },
        { name: 'TypeScript', confidence: 'green', source: 'github' },
        { name: 'Node.js', confidence: 'green', source: 'github' },
        { name: 'Kafka', confidence: 'green', source: 'github' },
        { name: 'Python', confidence: 'yellow', source: 'inferred' },
      ],
      projects: [{
        name: 'Real-time Analytics Dashboard', tech: ['React', 'TypeScript', 'Kafka'],
        description: 'Event-driven analytics platform processing 500K events/day.', real_vs_tutorial: 'real', stars: 67
      }],
      summary: 'Full-stack developer specializing in real-time systems.', hackathon_winner: false, open_source_contributor: true,
      github_activity: { pr_reviews: 89, collaboration_repos: 22, solo_repos: 11, doc_commits: 41, open_source_contribs: 2 },
      metrics: { match_pct: 94.2, skill_sim: 95, cult_fit: 92, proj_rel: 94, talent_align: 84, exp_fit: 82 },
      cultural_fit_notes: ['89 PR reviews — actively participates in team reviews', '22 collaboration repos — highly collaborative developer'],
      project_evidence: [{ project_name: 'Real-time Analytics Dashboard', requirement: 'React', evidence: 'Core frontend framework for dashboard implementation.' }],
      column: 'AI Shortlisted'
    },
    {
      id: 'cand-3', name: 'Arjun Mehta', initials: 'AM', role: 'Distributed Systems & MLOps Lead',
      location: 'Pune, India', experience_years: 8, talent_score: 91, trust_level: 'verified',
      skills: [
        { name: 'Kubernetes', confidence: 'green', source: 'github' },
        { name: 'Kafka', confidence: 'green', source: 'github' },
        { name: 'Python', confidence: 'green', source: 'github' },
        { name: 'MLflow', confidence: 'green', source: 'github' },
        { name: 'Triton', confidence: 'green', source: 'github' },
      ],
      projects: [{
        name: 'ML Platform Infrastructure', tech: ['Kubernetes', 'Kafka', 'MLflow'],
        description: 'Built company-wide ML serving platform handling 200 model deployments.', real_vs_tutorial: 'real', stars: 89
      }],
      summary: '8-year MLOps expert. Apache Flink contributor.', hackathon_winner: false, open_source_contributor: true,
      github_activity: { pr_reviews: 198, collaboration_repos: 31, solo_repos: 4, doc_commits: 102, open_source_contribs: 7 },
      metrics: { match_pct: 92.8, skill_sim: 92, cult_fit: 96, proj_rel: 91, talent_align: 88, exp_fit: 90 },
      cultural_fit_notes: ['198 PR reviews — exceptional team collaboration signal', '102 documentation commits — strong knowledge sharing', '7 open-source contributions — community leader'],
      project_evidence: [{ project_name: 'ML Platform Infrastructure', requirement: 'Kubernetes', evidence: 'Orchestration backbone of the entire ML serving platform.' }],
      column: 'TruGen Interviewed'
    },
    {
      id: 'cand-5', name: 'Vikram Nair', initials: 'VN', role: 'GenAI & Open Source Advocate',
      location: 'Kochi, India', experience_years: 5, talent_score: 89, trust_level: 'verified',
      skills: [
        { name: 'Python', confidence: 'green', source: 'github' },
        { name: 'GenAI', confidence: 'green', source: 'github' },
        { name: 'LangChain', confidence: 'green', source: 'github' },
        { name: 'Open Source', confidence: 'green', source: 'github' },
        { name: 'FastAPI', confidence: 'green', source: 'github' },
      ],
      projects: [{
        name: 'LlamaIndex Plugin Suite', tech: ['Python', 'LlamaIndex', 'FastAPI'],
        description: '10 production plugins for LlamaIndex with 1.2K GitHub stars. Core contributor.', real_vs_tutorial: 'real', stars: 1200
      }],
      summary: 'GenAI engineer and prolific open-source contributor. LlamaIndex core contributor.', hackathon_winner: false, open_source_contributor: true,
      github_activity: { pr_reviews: 267, collaboration_repos: 44, solo_repos: 9, doc_commits: 189, open_source_contribs: 12 },
      metrics: { match_pct: 91.5, skill_sim: 94, cult_fit: 95, proj_rel: 93, talent_align: 86, exp_fit: 80 },
      cultural_fit_notes: ['267 PR reviews — highest team engagement in pool', '12 open-source contributions — major community contributor', '189 documentation commits — exceptional knowledge documentation'],
      project_evidence: [{ project_name: 'LlamaIndex Plugin Suite', requirement: 'GenAI', evidence: '1.2K star GenAI plugin suite proves production-grade GenAI expertise.' }],
      column: 'Discovered'
    },
    {
      id: 'cand-10', name: 'Divya Nandakumar', initials: 'DN', role: 'ML Platform & GenAI Engineer',
      location: 'Delhi, India', experience_years: 5, talent_score: 90, trust_level: 'verified',
      skills: [
        { name: 'Python', confidence: 'green', source: 'github' },
        { name: 'GenAI', confidence: 'green', source: 'github' },
        { name: 'FastAPI', confidence: 'green', source: 'github' },
        { name: 'MLflow', confidence: 'green', source: 'github' },
        { name: 'LLM', confidence: 'green', source: 'github' },
        { name: 'Open Source', confidence: 'green', source: 'github' },
      ],
      projects: [{
        name: 'Unified GenAI Platform', tech: ['Python', 'FastAPI', 'LLM'],
        description: 'Internal GenAI platform serving 500 engineers with 12 LLM providers.', real_vs_tutorial: 'real', stars: 289
      }],
      summary: '5-year ML platform engineer deep in GenAI tooling. Active open-source maintainer.', hackathon_winner: false, open_source_contributor: true,
      github_activity: { pr_reviews: 134, collaboration_repos: 26, solo_repos: 6, doc_commits: 88, open_source_contribs: 5 },
      metrics: { match_pct: 90.1, skill_sim: 91, cult_fit: 93, proj_rel: 90, talent_align: 87, exp_fit: 85 },
      cultural_fit_notes: ['134 PR reviews — strong collaborative reviewer', '5 open-source contributions — active contributor', '26 collaboration repos — team-oriented workflow'],
      project_evidence: [{ project_name: 'Unified GenAI Platform', requirement: 'FastAPI', evidence: 'FastAPI powers the API layer serving 500+ internal engineers.' }],
      column: 'Discovered'
    },
    {
      id: 'cand-4', name: 'Ananya Deshmukh', initials: 'AD', role: 'Computer Vision AI Researcher',
      location: 'Hyderabad, India', experience_years: 4, talent_score: 85, trust_level: 'partial',
      skills: [
        { name: 'Python', confidence: 'green', source: 'github' },
        { name: 'PyTorch', confidence: 'green', source: 'github' },
        { name: 'OpenCV', confidence: 'green', source: 'github' },
        { name: 'CUDA', confidence: 'grey', source: 'resume' },
        { name: 'ONNX', confidence: 'yellow', source: 'inferred' },
      ],
      projects: [{
        name: 'Real-time Object Detection', tech: ['Python', 'PyTorch', 'ONNX', 'TensorRT'],
        description: 'Edge-optimized detection pipeline achieving 45 FPS on Jetson Nano. CVPR workshop.', real_vs_tutorial: 'real', stars: 201
      }],
      summary: 'CV researcher with production edge AI deployment experience.', hackathon_winner: true, open_source_contributor: false,
      github_activity: { pr_reviews: 34, collaboration_repos: 8, solo_repos: 19, doc_commits: 22, open_source_contribs: 1 },
      metrics: { match_pct: 87.2, skill_sim: 88, cult_fit: 72, proj_rel: 89, talent_align: 81, exp_fit: 78 },
      cultural_fit_notes: ['Primarily solo repos — independent researcher profile', '34 PR reviews — limited but present team collaboration', 'CVPR publication — strong technical credibility'],
      project_evidence: [{ project_name: 'Real-time Object Detection', requirement: 'CUDA', evidence: 'TensorRT + CUDA used for edge deployment optimization.' }],
      column: 'Discovered'
    },
  ]

  return {
    intent,
    matched_skills_banner: skills.slice(0, 4),
    results: allCandidates,
  }
}
