import { useState } from 'react'
import {
  BarChart2, TrendingUp, BookOpen, Award, Map, Target, Zap,
  Loader2, AlertCircle, Brain, ChevronRight, DollarSign,
  Clock, CheckCircle2, ArrowUp, ExternalLink
} from 'lucide-react'

const API = '/api'
const glass = 'rounded-2xl border border-white/40 bg-white/55 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,23,42,0.08)]'
const card  = 'rounded-xl border border-white/50 bg-white/60 p-5'
const pill  = 'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[9px] font-black uppercase tracking-tight'

export default function CareerGuidance() {
  const [profile, setProfile] = useState(null)
  const [targetRole, setTargetRole] = useState('Senior Software Engineer')
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const loadProfileAndGuidance = async () => {
    setLoading(true); setError(null)
    try {
      // Load fused profile from Module 1
      const pr = await fetch(`${API}/profile/fuse`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sources: [
            { type: 'resume', data: { name: 'Rahul Sharma', current_role: 'Full-Stack Developer', years_of_experience: 3, location: 'Bangalore', skills: ['React', 'TypeScript', 'Python', 'Docker', 'PostgreSQL'] } },
          ]
        }),
      })
      const pd = await pr.json()
      const fp = pd.fused_profile
      setProfile(fp)

      // Generate career guidance
      const cr = await fetch(`${API}/career/guidance`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fused_profile: fp, target_role: targetRole }),
      })
      const cd = await cr.json()
      setReport(cd)
    } catch (e) {
      setError(e.message)
    } finally { setLoading(false) }
  }

  if (!report) {
    return (
      <div className="view-enter space-y-6">
        <div className={`${glass} p-8`}>
          <div className="flex items-center gap-2 mb-2">
            <BarChart2 className="h-5 w-5 text-emerald-500"/>
            <span className="text-xs font-bold uppercase tracking-widest text-slate-500">Module 04 · Career AI</span>
          </div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tight">Career Guidance System</h1>
          <p className="mt-2 text-sm text-slate-600 max-w-xl">
            Skill gap analysis, salary predictions, certifications, and career roadmap — all grounded in seeded reference data, not AI hallucinations.
          </p>

          <div className="mt-8 max-w-md">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Target Role</label>
            <select value={targetRole} onChange={e => setTargetRole(e.target.value)} className="mt-1 w-full rounded-xl border border-white/60 bg-white/70 px-4 py-3 text-sm text-slate-800 outline-none focus:border-emerald-400">
              {['Senior Software Engineer','Software Engineer','Full-Stack Developer','Data Scientist','ML Engineer','DevOps Engineer'].map(r=><option key={r}>{r}</option>)}
            </select>
            <button onClick={loadProfileAndGuidance} disabled={loading} className="mt-4 w-full rounded-xl bg-emerald-600 px-8 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-200 hover:bg-emerald-700 disabled:opacity-50 flex items-center justify-center gap-2">
              {loading?<Loader2 className="h-4 w-4 animate-spin"/>:<Zap className="h-4 w-4"/>}
              Generate Career Report
            </button>
          </div>
        </div>
      </div>
    )
  }

  const g = report.skill_gap_analysis || {}
  const s = report.salary_prediction || {}
  const certs = report.recommended_certifications || []
  const learning = report.learning_recommendations || []
  const roadmap = report.career_roadmap?.timeline || []

  return (
    <div className="view-enter space-y-6 pb-10">
      {/* Header */}
      <div className={`${glass} p-8`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className={`${pill} bg-emerald-500/10 text-emerald-700 border-emerald-400/30`}>Career Report</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase">vs {report.target_role}</span>
            </div>
            <h1 className="text-2xl font-black text-slate-800">{report.candidate?.name||'Candidate'}</h1>
            <p className="text-xs text-slate-500">{report.candidate?.current_role} · {report.candidate?.years_of_experience}y exp · {report.candidate?.location}</p>
          </div>
          <span className="text-3xl font-black text-emerald-600">{g.readiness_pct}%<span className="text-xs text-slate-400"> ready</span></span>
        </div>

        {/* Stats row */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            [Target,'Gap Score',`${g.gap_score}%`],
            [CheckCircle2,'Matched',g.matched_skills?.length||0],
            [AlertCircle,'Missing',g.missing_skills?.length||0],
            [BarChart2,'Total Req',g.total_required||0],
          ].map(([Icon,l,v])=><div key={l} className="rounded-xl border border-white/50 bg-white/60 p-4 text-center"><Icon className="h-4 w-4 text-slate-400 mx-auto mb-1"/><div className="text-xl font-black text-slate-800">{v}</div><div className="text-[9px] font-bold text-slate-400 uppercase">{l}</div></div>)}
        </div>
      </div>

      {/* Skill Gaps */}
      <div className={`${glass} p-6`}>
        <h2 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2"><Target className="h-5 w-5 text-emerald-500"/>Skill Gap Analysis</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <h3 className="text-[10px] font-black uppercase text-slate-400 mb-2">Matched ({g.matched_skills?.length||0})</h3>
            <div className="space-y-1.5">
              {g.matched_skills?.map(s=><div key={s.skill} className="flex items-center justify-between rounded-lg bg-emerald-50/60 border border-emerald-200 px-3 py-1.5"><span className="text-xs font-bold text-emerald-800">{s.skill}</span><span className="text-[9px] text-emerald-600 capitalize">{s.importance}</span></div>)}
            </div>
          </div>
          <div>
            <h3 className="text-[10px] font-black uppercase text-slate-400 mb-2">Missing ({g.missing_skills?.length||0})</h3>
            <div className="space-y-1.5">
              {g.missing_skills?.map(s=><div key={s.name} className="flex items-center justify-between rounded-lg bg-amber-50/60 border border-amber-200 px-3 py-1.5"><span className="text-xs font-bold text-amber-800">{s.name}</span><span className="text-[9px] text-amber-600 capitalize">{s.importance}</span></div>)}
            </div>
          </div>
        </div>
      </div>

      {/* Salary */}
      <div className={`${glass} p-6`}>
        <h2 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2"><DollarSign className="h-5 w-5 text-blue-500"/>Salary Projection</h2>
        <div className="flex flex-wrap items-center gap-6">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-5 text-center flex-1 min-w-[140px]">
            <div className="text-[10px] font-black uppercase text-slate-400 mb-1">Current</div>
            <div className="text-2xl font-black text-slate-700">₹{s.current_band?.median_inr_lakhs}L</div>
            <div className="text-[10px] text-slate-400">{s.current_band?.bucket}y bucket · {report.candidate?.current_role}</div>
          </div>
          <ArrowUp className="h-6 w-6 text-emerald-500 shrink-0"/>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 text-center flex-1 min-w-[140px]">
            <div className="text-[10px] font-black uppercase text-slate-400 mb-1">Target</div>
            <div className="text-2xl font-black text-emerald-700">₹{s.target_band?.median_inr_lakhs}L</div>
            <div className="text-[10px] text-slate-400">{report.target_role}</div>
          </div>
          <div className="text-center">
            <div className="text-xl font-black text-emerald-600">+{s.target_band && s.current_band ? Math.round((s.target_band.median_inr_lakhs/s.current_band.median_inr_lakhs-1)*100) : 0}%</div>
            <div className="text-[9px] text-slate-400 uppercase">Growth</div>
          </div>
        </div>
        <p className="text-[10px] text-slate-400 mt-3">{s.confidence}</p>
      </div>

      {/* Certifications + Learning */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className={`${glass} p-6`}>
          <h2 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2"><Award className="h-5 w-5 text-amber-500"/>Certifications</h2>
          <div className="space-y-3">
            {certs.map(c=><div key={c.name} className="rounded-xl border border-amber-200/60 bg-amber-50/40 p-4">
              <div className="flex items-center justify-between mb-1"><span className="text-sm font-bold text-slate-800">{c.name}</span><span className="text-[10px] font-bold text-amber-700">${c.cost}</span></div>
              <div className="text-[11px] text-slate-500">{c.provider} · {c.weeks} weeks · <span className="text-emerald-600 font-bold">{c.roi}</span></div>
              <a href={c.url} target="_blank" rel="noreferrer" className="text-[10px] text-slate-400 hover:text-indigo-500 inline-flex items-center gap-1 mt-1"><ExternalLink className="h-3 w-3"/>View</a>
            </div>)}
          </div>
        </div>

        <div className={`${glass} p-6`}>
          <h2 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2"><BookOpen className="h-5 w-5 text-blue-500"/>Learning Path</h2>
          <div className="space-y-3">
            {learning.map((l,i)=><div key={i} className="rounded-xl border border-blue-200/60 bg-blue-50/40 p-4">
              <div className="flex items-center justify-between mb-1"><span className="text-sm font-bold text-slate-800">{l.topic}</span><span className="text-[10px] font-bold text-blue-600">{l.priority}</span></div>
              <div className="text-[11px] text-slate-500">{l.hours}h · {l.resources?.length||0} resources</div>
            </div>)}
          </div>
        </div>
      </div>

      {/* Roadmap Timeline */}
      <div className={`${glass} p-6`}>
        <h2 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-2"><Map className="h-5 w-5 text-indigo-500"/>Career Roadmap — {report.career_roadmap?.total_duration_months||8} Months</h2>
        <div className="relative">
          <div className="absolute left-[19px] top-6 bottom-6 w-0.5 bg-slate-200"/>
          <div className="space-y-8">
            {roadmap.map((phase, i) => (
              <div key={i} className="flex gap-5">
                <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white text-xs font-black">{i+1}</div>
                <div className="flex-1 rounded-xl border border-white/50 bg-white/60 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-black text-slate-800">{phase.phase}</h3>
                    <span className="text-[10px] text-slate-400">{phase.target_skills_gained?.join(', ')}</span>
                  </div>
                  <ul className="space-y-1">
                    {phase.milestones?.map((m,j)=><li key={j} className="text-xs text-slate-600 flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5"/>{m}</li>)}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-6 flex items-center gap-4 text-xs text-slate-500">
          <span><Clock className="h-3.5 w-3.5 inline mr-1"/>{report.career_roadmap?.weekly_hours_required} hrs/week</span>
          <span><Brain className="h-3.5 w-3.5 inline mr-1"/>via {report.career_roadmap?._method||'AI'}</span>
        </div>
      </div>
    </div>
  )
}
