import { useState, useMemo } from 'react'
import {
  BarChart3, Brain, Code2, FolderGit2, Lightbulb, Users2,
  HeartHandshake, TrendingUp, Target, RefreshCw,
  Shield, CheckCircle2, AlertCircle, Award,
  Sparkles, ArrowRight, Info, Download,
} from 'lucide-react'
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, Area, AreaChart, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts'

const DEFAULT_WEIGHTS = {
  coding_ability: 20, project_quality: 20, problem_solving: 15,
  technical_consistency: 15, innovation: 15, leadership: 10,
  community_participation: 5,
}

const DIMENSION_META = {
  coding_ability:         { label: 'Coding Ability',       icon: Code2,         color: '#6366f1' },
  project_quality:        { label: 'Project Quality',      icon: FolderGit2,    color: '#06b6d4' },
  problem_solving:        { label: 'Problem Solving',       icon: Brain,         color: '#8b5cf6' },
  technical_consistency:  { label: 'Tech Consistency',     icon: TrendingUp,    color: '#10b981' },
  innovation:             { label: 'Innovation',            icon: Lightbulb,     color: '#f59e0b' },
  leadership:             { label: 'Leadership',            icon: Users2,        color: '#ef4444' },
  community_participation:{ label: 'Community',            icon: HeartHandshake,color: '#ec4899' },
}

const SAMPLE_CANDIDATES = [
  {
    name: 'Rahul Sharma', role: 'Senior Full-Stack Engineer', github: 'rahulsharma-dev', confidence: 87,
    dimensions: { coding_ability:88, project_quality:85, problem_solving:82, technical_consistency:91, innovation:78, leadership:72, community_participation:65 },
    strengths: ['Strong technical consistency — 6-month unbroken streak.','Excellent coding across 8 languages.','Production-quality projects with clear architecture.'],
    improvements: ['Leadership — limited mentoring evidence.','Community — only 5 OSS contributions.'],
    summary: 'Rahul is a highly consistent full-stack engineer (91/100 consistency). Strong coding ability and solid project quality. Growth areas: leadership and community engagement.',
    scoreHistory: [{month:'Jan',score:72},{month:'Feb',score:74},{month:'Mar',score:77},{month:'Apr',score:79},{month:'May',score:82},{month:'Jun',score:85},{month:'Jul',score:86}],
  },
  {
    name: 'Priya Patel', role: 'AI/ML Engineer', github: 'priyapatel-ai', confidence: 82,
    dimensions: { coding_ability:79, project_quality:91, problem_solving:88, technical_consistency:74, innovation:93, leadership:68, community_participation:82 },
    strengths: ['Exceptional innovation — 93/100 with novel ML architectures.','Outstanding project quality — research-grade code.','Active community contributor — 12+ OSS PRs.'],
    improvements: ['Technical consistency could improve — sporadic pattern.','Leadership — no team lead evidence.'],
    summary: 'Priya is an innovative AI engineer with exceptional project quality (91) and problem-solving (88). Innovation 93 reflects novel ML work. Consistency and leadership are growth areas.',
    scoreHistory: [{month:'Jan',score:75},{month:'Feb',score:78},{month:'Mar',score:80},{month:'Apr',score:81},{month:'May',score:83},{month:'Jun',score:84},{month:'Jul',score:85}],
  },
  {
    name: 'Arjun Mehta', role: 'DevOps & Platform Engineer', github: 'arjunmehta', confidence: 90,
    dimensions: { coding_ability:72, project_quality:68, problem_solving:75, technical_consistency:88, innovation:55, leadership:85, community_participation:90 },
    strengths: ['Outstanding community — 90/100 with 25+ merged PRs.','Strong leadership — OSS maintainer and mentor.','Excellent consistency — 8-month streak.'],
    improvements: ['Innovation score low — mostly infrastructure work.','Coding ability (72) and project quality (68) below target.'],
    summary: 'Arjun is community-driven with exceptional participation (90) and leadership (85). Strong consistency. Innovation (55) and coding (72) are focus areas.',
    scoreHistory: [{month:'Jan',score:68},{month:'Feb',score:69},{month:'Mar',score:71},{month:'Apr',score:73},{month:'May',score:74},{month:'Jun',score:76},{month:'Jul',score:78}],
  },
]

export default function TalentScore() {
  const [selectedCandidate, setSelectedCandidate] = useState(0)
  const [weights, setWeights] = useState({ ...DEFAULT_WEIGHTS })
  const [showWeights, setShowWeights] = useState(false)
  const [activeTab, setActiveTab] = useState('radar')

  const candidate = SAMPLE_CANDIDATES[selectedCandidate]

  const overallScore = useMemo(() => {
    const dims = candidate.dimensions
    let total = 0, wTotal = 0
    for (const [k, w] of Object.entries(weights)) {
      if (dims[k] !== undefined) { total += dims[k] * w; wTotal += w }
    }
    return wTotal > 0 ? Math.round(total / wTotal) : 0
  }, [candidate, weights])

  const radarData = useMemo(() =>
    Object.entries(DIMENSION_META).map(([key, { label, color }]) => ({
      subject: label, score: candidate.dimensions[key] || 0, fullMark: 100, fill: color + '30', stroke: color,
    })), [candidate])

  const cScore = (s) => s >= 80 ? '#10b981' : s >= 60 ? '#f59e0b' : '#ef4444'
  const cBg = (s) => s >= 80 ? 'bg-emerald-500/10 border-emerald-500/20' : s >= 60 ? 'bg-amber-500/10 border-amber-500/20' : 'bg-red-500/10 border-red-500/20'

  return (
    <div className="view-enter min-h-screen bg-[#060b12] text-white">
      {/* Hero */}
      <section className="border-b border-white/[0.04] bg-[#0a0e17]">
        <div className="max-w-screen-xl mx-auto px-8 py-10">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#6366f1]/25 bg-[#6366f1]/8 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-[#6366f1] mb-4">
                <Sparkles className="h-3 w-3" /> AI Talent Score™
              </div>
              <h1 className="text-3xl font-black tracking-tight">{candidate.name} <span className="text-white/40 font-normal ml-3 text-lg">{candidate.role}</span></h1>
              <p className="text-sm text-white/35 mt-2">6-axis explainable evaluation · {candidate.confidence}% confidence</p>
            </div>
            <div className="flex items-center gap-6">
              <div className="relative h-28 w-28">
                <svg viewBox="0 0 120 120" className="transform -rotate-90">
                  <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
                  <circle cx="60" cy="60" r="52" fill="none" stroke={cScore(overallScore)} strokeWidth="8" strokeDasharray={`${overallScore * 3.267} 326.7`} strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-black">{overallScore}</span>
                  <span className="text-[10px] text-white/30">of 100</span>
                </div>
              </div>
              <div><div className="flex items-center gap-1.5"><Shield className="h-3.5 w-3.5 text-emerald-400" /><span className="text-[10px] font-bold text-emerald-400">{candidate.confidence}% Confidence</span></div></div>
            </div>
          </div>
          <div className="mt-8 flex gap-2">
            {SAMPLE_CANDIDATES.map((c, i) => (
              <button key={i} onClick={() => setSelectedCandidate(i)} className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${selectedCandidate === i ? 'bg-[#6366f1]/15 border border-[#6366f1]/30 text-[#6366f1]' : 'bg-white/[0.02] border border-white/[0.05] text-white/40 hover:text-white/60'}`}>{c.name.split(' ')[0]}</button>
            ))}
            <div className="flex-1" />
            <button onClick={() => setShowWeights(!showWeights)} className="rounded-xl bg-white/[0.02] border border-white/[0.06] px-3 py-2 text-[10px] font-bold text-white/40 hover:text-white/60 flex items-center gap-1.5"><Target className="h-3 w-3" /> Adjust Weights</button>
          </div>
        </div>
      </section>

      {/* Weights Panel */}
      {showWeights && (
        <div className="border-b border-white/[0.04] bg-[#0d1117] px-8 py-5">
          <div className="max-w-screen-xl mx-auto">
            <h3 className="text-[10px] font-black uppercase text-white/25 mb-4">Dimension Weights</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
              {Object.entries(weights).map(([key, w]) => {
                const meta = DIMENSION_META[key]
                return (
                  <div key={key} className="rounded-xl bg-white/[0.02] border border-white/[0.04] p-3">
                    <div className="flex items-center gap-1.5 mb-2"><meta.icon className="h-3 w-3 text-white/30" /><span className="text-[9px] font-bold text-white/40">{meta.label}</span></div>
                    <input type="range" min="0" max="40" value={w} onChange={e => setWeights(p => ({ ...p, [key]: Number(e.target.value) }))} className="w-full h-1 accent-[#6366f1]" />
                    <div className="text-sm font-black text-white mt-1">{w}%</div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-white/[0.04] bg-[#0a0e17]">
        <div className="max-w-screen-xl mx-auto px-8">
          <nav className="flex gap-0">
            {[['radar','6-Axis Radar',BarChart3],['dimensions','Scores',Target],['history','Trend',TrendingUp]].map(([id,label,Icon]) => (
              <button key={id} onClick={() => setActiveTab(id)} className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-all ${activeTab === id ? 'border-[#6366f1] text-[#6366f1]' : 'border-transparent text-white/30 hover:text-white/50'}`}><Icon className="h-3.5 w-3.5" /> {label}</button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-screen-xl mx-auto px-8 py-8">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            {activeTab === 'radar' && (
              <div className="rounded-2xl border border-white/[0.06] bg-white/[0.01] p-6">
                <h2 className="text-xs font-black uppercase text-white/30 mb-6 flex items-center gap-2"><BarChart3 className="h-4 w-4" /> 6-Axis AI Talent Radar</h2>
                <ResponsiveContainer width="100%" height={400}>
                  <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="75%">
                    <PolarGrid stroke="rgba(255,255,255,0.06)" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11, fontWeight: 600 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: 'rgba(255,255,255,0.2)', fontSize: 9 }} axisLine={false} />
                    <Radar name="Score" dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.15} strokeWidth={2} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            )}
            {activeTab === 'dimensions' && (
              <div className="space-y-4">
                {Object.entries(candidate.dimensions).map(([key, score]) => {
                  const meta = DIMENSION_META[key]
                  return (
                    <div key={key} className="rounded-2xl border border-white/[0.05] bg-white/[0.01] p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: meta.color+'15', border: `1px solid ${meta.color}30` }}><meta.icon className="h-5 w-5" style={{ color: meta.color }} /></div>
                          <div><div className="text-sm font-bold text-white">{meta.label}</div></div>
                        </div>
                        <div className={`rounded-xl ${cBg(score)} px-4 py-2 text-center`}><div className="text-2xl font-black" style={{ color: cScore(score) }}>{score}</div><div className="text-[9px] text-white/30">/100</div></div>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/[0.04] overflow-hidden"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${score}%`, background: `linear-gradient(90deg, ${meta.color}cc, ${meta.color})` }} /></div>
                    </div>
                  )
                })}
              </div>
            )}
            {activeTab === 'history' && (
              <div className="rounded-2xl border border-white/[0.06] bg-white/[0.01] p-6">
                <h2 className="text-xs font-black uppercase text-white/30 mb-6 flex items-center gap-2"><TrendingUp className="h-4 w-4" /> Score Trend — 7 Months</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={candidate.scoreHistory}>
                    <defs><linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} /><stop offset="95%" stopColor="#6366f1" stopOpacity={0} /></linearGradient></defs>
                    <CartesianGrid stroke="rgba(255,255,255,0.03)" strokeDasharray="3 3" />
                    <XAxis dataKey="month" stroke="rgba(255,255,255,0.2)" fontSize={11} />
                    <YAxis domain={[50, 100]} stroke="rgba(255,255,255,0.2)" fontSize={11} />
                    <Tooltip contentStyle={{ background: '#0d1117', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#fff' }} />
                    <Area type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={2} fill="url(#scoreGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Right: Explainability */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-[#6366f1]/10 bg-[#6366f1]/[0.02] p-5">
              <div className="flex items-center gap-2 mb-3"><Award className="h-4 w-4 text-[#6366f1]" /><h3 className="text-xs font-black uppercase text-[#6366f1]">AI Explainability</h3></div>
              <p className="text-xs text-white/60 leading-relaxed">{candidate.summary}</p>
            </div>
            <div className="rounded-2xl border border-emerald-500/10 bg-emerald-500/[0.02] p-5">
              <h3 className="text-xs font-black uppercase text-emerald-400 mb-3 flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> Key Strengths</h3>
              {candidate.strengths.map((s,i)=><div key={i} className="flex items-start gap-2 text-xs text-emerald-400/70 mb-2"><CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" /><span>{s}</span></div>)}
            </div>
            <div className="rounded-2xl border border-amber-500/10 bg-amber-500/[0.02] p-5">
              <h3 className="text-xs font-black uppercase text-amber-400 mb-3 flex items-center gap-2"><AlertCircle className="h-4 w-4" /> Growth Areas</h3>
              {candidate.improvements.map((s,i)=><div key={i} className="flex items-start gap-2 text-xs text-amber-400/70 mb-2"><ArrowRight className="h-3.5 w-3.5 shrink-0 mt-0.5" /><span>{s}</span></div>)}
            </div>
            <div className="flex gap-2">
              <button className="flex-1 rounded-xl bg-white/[0.03] border border-white/[0.06] py-2.5 text-[10px] font-bold text-white/40 hover:text-white/60 flex items-center justify-center gap-1.5"><Download className="h-3 w-3" /> Export</button>
              <button onClick={() => setSelectedCandidate((selectedCandidate+1)%SAMPLE_CANDIDATES.length)} className="rounded-xl bg-white/[0.03] border border-white/[0.06] py-2.5 px-4 text-[10px] font-bold text-white/40 hover:text-white/60 flex items-center gap-1.5"><RefreshCw className="h-3 w-3" /> Next</button>
            </div>
          </div>
        </div>
      </div>
      <div className="border-t border-white/[0.04] mt-12">
        <div className="max-w-screen-xl mx-auto px-8 py-4 flex items-center gap-2 text-[10px] text-white/15"><Info className="h-3 w-3" /> AI Talent Score™ is an assistant for recruiters, not an autonomous hiring decision.</div>
      </div>
    </div>
  )
}
