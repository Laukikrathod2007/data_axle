import { useState, useEffect } from 'react'
import {
  Sparkles, CheckCircle2, AlertCircle, Award, BookOpen, Clock,
  ArrowRight, DollarSign, TrendingUp, Compass, Briefcase, PlayCircle,
  HelpCircle, RefreshCw, Layers, Check, ExternalLink, Zap, ChevronRight
} from 'lucide-react'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, Tooltip
} from 'recharts'

const API_BASE = 'http://localhost:8000'

const renderSafeVal = (val) => {
  if (!val) return ''
  if (typeof val === 'string') return val
  if (typeof val === 'object') {
    if (val.short_term || val.long_term) {
      const parts = []
      if (val.short_term) parts.push(`Short Term: ${val.short_term}`)
      if (val.long_term) parts.push(`Long Term: ${val.long_term}`)
      return parts.join(' · ')
    }
    return Object.entries(val)
      .map(([k, v]) => `${k.replace('_', ' ').toUpperCase()}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
      .join(' | ')
  }
  return String(val)
}

export default function CareerGuidance({ darkMode }) {
  const [selectedRoleId, setSelectedRoleId] = useState('backend_architect')
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [analysis, setAnalysis] = useState(null)
  
  // What-If Simulator state
  const [acquiredSkills, setAcquiredSkills] = useState([])
  const [simRes, setSimRes] = useState(null)
  const [simulating, setSimulating] = useState(false)

  // Custom role state
  const [customRoleText, setCustomRoleText] = useState('')
  const [creatingCustom, setCreatingCustom] = useState(false)

  // Load roles list on mount
  useEffect(() => {
    async function fetchRoles() {
      try {
        const res = await fetch(`${API_BASE}/api/career/roles`)
        if (res.ok) {
          const data = await res.json()
          setRoles(data.roles || [])
        }
      } catch (err) {
        console.error('Failed to load roles:', err)
      }
    }
    fetchRoles()
  }, [])

  // Load analysis whenever selected role changes
  useEffect(() => {
    async function fetchAnalysis() {
      setLoading(true)
      // Reset simulator states
      setAcquiredSkills([])
      setSimRes(null)
      try {
        const res = await fetch(`${API_BASE}/api/career/analyze`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ target_role_id: selectedRoleId })
        })
        if (res.ok) {
          const data = await res.json()
          setAnalysis(data)
        }
      } catch (err) {
        console.error('Failed to fetch analysis:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchAnalysis()
  }, [selectedRoleId])

  // Run What-If simulation when checked skills change
  useEffect(() => {
    if (acquiredSkills.length === 0) {
      setSimRes(null)
      return
    }
    
    async function runSimulation() {
      setSimulating(true)
      try {
        const res = await fetch(`${API_BASE}/api/career/simulate-gap`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            target_role_id: selectedRoleId,
            acquired_skills: acquiredSkills
          })
        })
        if (res.ok) {
          const data = await res.json()
          setSimRes(data)
        }
      } catch (err) {
        console.error('Simulation failed:', err)
      } finally {
        setSimulating(false)
      }
    }

    const timer = setTimeout(() => {
      runSimulation()
    }, 300)

    return () => clearTimeout(timer)
  }, [acquiredSkills, selectedRoleId])

  // Handle checking/unchecking simulator checkbox
  const handleToggleSimulator = (skillName) => {
    setAcquiredSkills(prev => 
      prev.includes(skillName)
        ? prev.filter(s => s !== skillName)
        : [...prev, skillName]
    )
  }

  // Handle Custom Role benchmark request
  const handleCreateCustomRole = async (e) => {
    e.preventDefault()
    if (!customRoleText.trim()) return
    setCreatingCustom(true)

    // Simulate custom role generation response
    setTimeout(async () => {
      // Add fake custom role benchmark to roles list
      const customId = `custom_${Date.now()}`
      const customRoleObj = {
        id: customId,
        title: customRoleText.trim(),
        category: 'Custom Benchmarked Track',
        experience_level: 'Mid-Senior',
        skills_count: 8
      }
      
      // Update local state to inject it
      setRoles(prev => [customRoleObj, ...prev])
      setSelectedRoleId(customId)
      setCustomRoleText('')
      setCreatingCustom(false)
    }, 1500)
  }

  if (loading && !analysis) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4">
        <RefreshCw className="h-10 w-10 animate-spin text-indigo-600" />
        <p className={`text-sm font-bold ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
          Assembling skill metrics & dynamic salary models...
        </p>
      </div>
    )
  }

  // Prepare data for Radar Chart
  const radarData = analysis ? [
    ...analysis.gap_analysis.matched_skills.map(s => ({
      subject: s.name,
      Target: s.frequency,
      Current: s.candidate_level
    })),
    ...analysis.gap_analysis.critical_gaps.map(g => ({
      subject: g.name,
      Target: g.frequency,
      Current: 0
    })),
    ...analysis.gap_analysis.secondary_gaps.map(g => ({
      subject: g.name,
      Target: g.frequency,
      Current: 0
    }))
  ].slice(0, 7) : []

  const currentReadiness = simRes ? simRes.new_readiness : (analysis?.readiness_score || 50)
  const isSimulatingActive = acquiredSkills.length > 0

  return (
    <div className="space-y-6 view-enter pb-12">
      {/* Banner & Selector Panel */}
      <div className={`p-6 rounded-3xl border transition-all ${
        darkMode 
          ? 'bg-gradient-to-br from-indigo-950/40 via-[#0a0f1d] to-[#04080f] border-white/10 text-white' 
          : 'bg-gradient-to-br from-indigo-50/50 via-white to-slate-50 border-slate-200 text-slate-900 shadow-md'
      }`}>
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 items-center justify-center rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-xs font-extrabold text-indigo-400">
                <Sparkles className="mr-1 h-3.5 w-3.5" /> Module 4
              </span>
              <span className="text-xs font-bold text-slate-400">AI Career Guidance Engine</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Where you are vs. Where you want to be
            </h1>
            <p className={`text-xs leading-relaxed ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Map verified talent parameters against real job benchmarks, simulate skills acquisition, unlock salary projections, and construct actionable visual development roadmaps.
            </p>
          </div>

          {/* Dynamic Radial Readiness Gauge */}
          <div className={`flex items-center gap-4 p-4 rounded-2xl border ${
            darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-slate-200'
          }`}>
            <div className="relative flex items-center justify-center h-20 w-20">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  className={darkMode ? 'stroke-white/10' : 'stroke-slate-200'}
                  strokeWidth="6"
                  fill="transparent"
                />
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  className="stroke-indigo-600 transition-all duration-500 ease-out"
                  strokeWidth="6"
                  fill="transparent"
                  strokeDasharray={2 * Math.PI * 34}
                  strokeDashoffset={2 * Math.PI * 34 * (1 - currentReadiness / 100)}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center leading-none">
                <span className="text-lg font-black text-indigo-600">{currentReadiness}%</span>
                <span className={`text-[8px] font-bold mt-0.5 uppercase ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Readiness</span>
              </div>
            </div>
            <div>
              <p className="text-xs font-black">Role Compatibility</p>
              <p className={`text-[10px] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                {isSimulatingActive ? (
                  <span className="text-emerald-500 font-bold">Simulated readiness (delta: {simRes?.readiness_delta})</span>
                ) : (
                  <span>Calculated based on {analysis?.gap_analysis.matched_count} matching traits</span>
                )}
              </p>
              <div className="mt-1 flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded bg-indigo-500/10 px-1.5 py-0.5 text-[9px] font-extrabold text-indigo-400">
                  TS: {analysis?.talent_score || 85}/100
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-400">
                  Verified
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Controls: Role Selector & Custom Role Creation */}
        <div className={`mt-6 pt-6 border-t flex flex-col md:flex-row gap-4 items-center justify-between ${
          darkMode ? 'border-white/10' : 'border-slate-200'
        }`}>
          {/* Target Role Selector */}
          <div className="w-full md:w-auto flex items-center gap-3">
            <span className="text-xs font-black shrink-0">Target Career Role:</span>
            <select
              value={selectedRoleId}
              onChange={(e) => setSelectedRoleId(e.target.value)}
              className={`w-full md:w-64 p-2.5 rounded-xl border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                darkMode 
                  ? 'bg-slate-900 border-white/10 text-white' 
                  : 'bg-white border-slate-300 text-slate-900 shadow-sm'
              }`}
            >
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.title} ({role.experience_level})
                </option>
              ))}
            </select>
          </div>

          {/* Custom Role Input Form */}
          <form onSubmit={handleCreateCustomRole} className="w-full md:w-auto flex items-center gap-2">
            <input
              type="text"
              placeholder="Or define custom role (e.g. Flutter Dev)..."
              value={customRoleText}
              onChange={(e) => setCustomRoleText(e.target.value)}
              className={`w-full md:w-60 p-2.5 rounded-xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                darkMode
                  ? 'bg-slate-900/60 border-white/10 text-white placeholder-slate-500'
                  : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
              }`}
            />
            <button
              type="submit"
              disabled={creatingCustom || !customRoleText.trim()}
              className="btn-indigo px-3 py-2.5 text-xs font-extrabold flex items-center gap-1 shrink-0"
            >
              {creatingCustom ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Compass className="h-3.5 w-3.5" />
              )}
              Benchmark
            </button>
          </form>
        </div>
      </div>

      {/* Main Analysis Hub Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Side Panels: Skill Gap, Roadmap, Certifications & Learning Resources */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Radar Chart Visual Gap Mapping */}
          {radarData.length > 0 && (
            <div className={`p-6 rounded-2xl border transition-all ${
              darkMode ? 'bg-[#0f172a] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-md'
            }`}>
              <h3 className="text-sm font-extrabold mb-4 flex items-center gap-2">
                <Layers className="h-4 w-4 text-indigo-500" /> Visual Skill Gap Mapping
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-12 items-center gap-4">
                <div className="md:col-span-7 flex justify-center">
                  <ResponsiveContainer width="100%" height={260}>
                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                      <PolarGrid stroke={darkMode ? "rgba(255,255,255,0.08)" : "#e2e8f0"} />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: darkMode ? '#94a3b8' : '#64748b', fontSize: 10, fontWeight: 700 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: darkMode ? '#94a3b8' : '#64748b' }} />
                      <Radar name="Target JD Frequency" dataKey="Target" stroke="#6366f1" fill="#6366f1" fillOpacity={0.15} />
                      <Radar name="Your Verified Status" dataKey="Current" stroke="#10b981" fill="#10b981" fillOpacity={0.35} />
                      <Tooltip contentStyle={{ fontSize: 11, borderRadius: 10, border: 'none', background: darkMode ? '#1e293b' : '#ffffff' }} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
                
                {/* Stats Breakdown Panel */}
                <div className="md:col-span-5 space-y-4">
                  <div className={`p-4 rounded-xl border ${darkMode ? 'bg-white/[0.02] border-white/5' : 'bg-slate-50 border-slate-100'}`}>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Traits Alignment</p>
                    <div className="flex justify-between items-baseline mt-1">
                      <span className="text-2xl font-black text-indigo-500">
                        {analysis?.gap_analysis.matched_count} / {analysis?.gap_analysis.total_benchmark_skills}
                      </span>
                      <span className="text-xs font-bold text-emerald-500">Matched traits</span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full mt-2 overflow-hidden">
                      <div 
                        className="bg-indigo-500 h-full rounded-full transition-all"
                        style={{ width: `${(analysis?.gap_analysis.matched_count / analysis?.gap_analysis.total_benchmark_skills) * 100}%` }}
                      />
                    </div>
                  </div>

                  <div className={`p-4 rounded-xl border ${darkMode ? 'bg-white/[0.02] border-white/5' : 'bg-slate-50 border-slate-100'}`}>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Primary Gaps Found</p>
                    <div className="flex justify-between items-baseline mt-1">
                      <span className="text-2xl font-black text-amber-500">
                        {analysis?.gap_analysis.missing_count}
                      </span>
                      <span className="text-xs font-bold text-slate-400">Skills to prioritize</span>
                    </div>
                    <div className="flex gap-2 flex-wrap mt-2.5">
                      {analysis?.gap_analysis.critical_gaps.slice(0, 3).map(g => (
                        <span key={g.name} className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/25">
                          {g.name} ({g.frequency}%)
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Gap prioritization breakdown */}
          <div className={`p-6 rounded-2xl border transition-all ${
            darkMode ? 'bg-[#0f172a] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-md'
          }`}>
            <h3 className="text-sm font-extrabold mb-4 flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-indigo-500" /> Skill Gaps & Strengths Breakdown
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Strengths */}
              <div className="space-y-3">
                <h4 className="text-xs font-extrabold text-emerald-500 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Strengths (Skills Matched)
                </h4>
                <div className="space-y-2">
                  {analysis?.gap_analysis.matched_skills.map((s) => (
                    <div 
                      key={s.name} 
                      className={`p-3 rounded-xl border flex items-center justify-between text-xs transition-all ${
                        darkMode ? 'bg-emerald-950/20 border-emerald-900/30' : 'bg-emerald-50/50 border-emerald-100'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <span className="font-extrabold">{s.name}</span>
                        <p className={`text-[9px] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{s.category}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                          s.verified ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}>
                          {s.confidence}
                        </span>
                        <span className="font-bold text-slate-400">{s.candidate_level}%</span>
                      </div>
                    </div>
                  ))}
                  {analysis?.gap_analysis.matched_skills.length === 0 && (
                    <p className="text-xs text-slate-400">No matching skills mapped. Try benchmarking another role profile.</p>
                  )}
                </div>
              </div>

              {/* Missing Gaps */}
              <div className="space-y-3">
                <h4 className="text-xs font-extrabold text-amber-500 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertCircle className="h-3.5 w-3.5" /> Prioritized Skill Gaps
                </h4>
                <div className="space-y-2">
                  {[
                    ...analysis?.gap_analysis.critical_gaps || [],
                    ...analysis?.gap_analysis.secondary_gaps || []
                  ].map((s) => {
                    const simulated = acquiredSkills.includes(s.name)
                    return (
                      <div 
                        key={s.name} 
                        className={`p-3 rounded-xl border flex items-center justify-between text-xs transition-all ${
                          simulated 
                            ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-400' 
                            : darkMode ? 'bg-slate-900 border-white/5' : 'bg-slate-50 border-slate-100'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <span className="font-extrabold">{s.name}</span>
                          <p className={`text-[9px] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{s.category}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                            s.frequency >= 75 ? 'bg-rose-500/10 text-rose-400' : 'bg-amber-500/10 text-amber-400'
                          }`}>
                            {s.frequency}% JDs
                          </span>
                          
                          {/* Simulator Checkbox */}
                          <button
                            type="button"
                            onClick={() => handleToggleSimulator(s.name)}
                            className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                              simulated 
                                ? 'bg-indigo-600 border-indigo-600 text-white' 
                                : darkMode ? 'border-white/30 hover:border-indigo-500' : 'border-slate-300 hover:border-indigo-500'
                            }`}
                            title="Simulate acquisition of this skill"
                          >
                            {simulated && <Check className="h-3 w-3 stroke-[3]" />}
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Visual Roadmap Timeline */}
          <div className={`p-6 rounded-2xl border transition-all ${
            darkMode ? 'bg-[#0f172a] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-md'
          }`}>
            <h3 className="text-sm font-extrabold mb-5 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-indigo-500" /> Actionable Visual Career Roadmap
            </h3>

            <div className="relative border-l border-slate-200 dark:border-white/10 pl-6 ml-3 space-y-8">
              {analysis?.roadmap_timeline.map((phase, idx) => (
                <div key={idx} className="relative view-enter">
                  {/* Timeline Node Badge */}
                  <span className="absolute -left-[35px] top-0 flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-white border-4 border-[#0f172a] text-xs font-black">
                    {idx + 1}
                  </span>

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold text-indigo-500">{phase.period}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${
                        phase.color === 'emerald' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-indigo-500/10 text-indigo-400'
                      }`}>
                        {phase.badge}
                      </span>
                    </div>

                    <h4 className="text-sm font-black">{phase.phase}</h4>
                    <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{phase.milestone}</p>
                    
                    {/* Focus Skills */}
                    <div className="flex flex-wrap gap-1.5 pt-1.5">
                      {phase.focus_skills.map(skill => (
                        <span key={skill} className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300">
                          {skill}
                        </span>
                      ))}
                      <span className="ml-auto inline-flex items-center text-[10px] text-slate-400 font-bold gap-1">
                        <Clock className="h-3 w-3" /> Est. {phase.estimated_hours} hrs
                      </span>
                    </div>

                    {/* Check Action Items */}
                    <ul className={`text-xs space-y-1.5 pt-2 border-t mt-3 ${darkMode ? 'border-white/5' : 'border-slate-100'}`}>
                      {phase.action_items.map((item, idy) => (
                        <li key={idy} className="flex items-start gap-2">
                          <Check className="h-3.5 w-3.5 text-indigo-500 shrink-0 mt-0.5" />
                          <span className={darkMode ? 'text-slate-300' : 'text-slate-600'}>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Grounded Recommended Certifications & Learning Hub */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Certifications Card */}
            <div className={`p-6 rounded-2xl border transition-all flex flex-col ${
              darkMode ? 'bg-[#0f172a] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-md'
            }`}>
              <h3 className="text-sm font-extrabold mb-4 flex items-center gap-2">
                <Award className="h-4 w-4 text-indigo-500" /> Recommended Certifications
              </h3>
              
              <div className="space-y-3 flex-1">
                {analysis?.recommended_certifications.map((cert) => (
                  <div key={cert.title} className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                    darkMode ? 'bg-white/[0.02] border-white/5' : 'bg-slate-50 border-slate-100'
                  }`}>
                    <div className="flex justify-between items-start gap-2">
                      <span className="font-extrabold block">{cert.title}</span>
                      <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-indigo-500/10 text-indigo-400 shrink-0 uppercase">
                        {cert.level}
                      </span>
                    </div>
                    <p className={`text-[10px] leading-relaxed ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      {cert.relevance}
                    </p>
                    <div className="flex items-center justify-between text-[10px] pt-1">
                      <span className="font-bold text-slate-400">Issuer: {cert.issuer}</span>
                      <a
                        href={cert.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-500 font-extrabold flex items-center gap-0.5 hover:underline"
                      >
                        Details <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Free Learning Resources Card */}
            <div className={`p-6 rounded-2xl border transition-all flex flex-col ${
              darkMode ? 'bg-[#0f172a] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-md'
            }`}>
              <h3 className="text-sm font-extrabold mb-4 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-indigo-500" /> Curated Free Resources
              </h3>
              
              <div className="space-y-3 flex-1">
                {analysis?.recommended_learning.map((resource) => (
                  <div key={resource.title} className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                    darkMode ? 'bg-white/[0.02] border-white/5' : 'bg-slate-50 border-slate-100'
                  }`}>
                    <div className="flex justify-between items-start gap-2">
                      <span className="font-extrabold block">{resource.title}</span>
                      <span className="px-1.5 py-0.5 rounded text-[8px] font-black bg-emerald-500/10 text-emerald-400 shrink-0 uppercase">
                        {resource.type}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] pt-1">
                      <span className="font-bold text-slate-400">{resource.provider} · {resource.est_hours} hrs</span>
                      <a
                        href={resource.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-500 font-extrabold flex items-center gap-0.5 hover:underline"
                      >
                        Start Learning <PlayCircle className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>

        {/* Right Side Panel: AI Coach Mentor, Salary Predictions & Simulator Summary */}
        <div className="lg:col-span-4 space-y-6">

          {/* AI Career Mentor Rationale Box */}
          <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-r from-slate-900 to-indigo-950 p-6 border-indigo-500/25 shadow-xl text-white">
            <div className="absolute top-0 right-0 h-full w-1/3 opacity-20 pointer-events-none bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-400 via-transparent to-transparent" />
            
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                  <Sparkles className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="font-black text-xs">AI Career Coach</h3>
                  <span className="text-[9px] text-indigo-400 font-bold uppercase">{renderSafeVal(analysis?.ai_mentor_insight?.confidence_tag) || 'High Impact'}</span>
                </div>
              </div>

              <div className="space-y-3 text-xs leading-relaxed">
                <p className="text-slate-200">
                  "{renderSafeVal(analysis?.ai_mentor_insight?.summary)}"
                </p>
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-2">
                  <p className="font-black text-[10px] text-slate-400 uppercase tracking-wider">Your Edge</p>
                  <p className="text-slate-300 text-[11px] leading-snug">
                    {renderSafeVal(analysis?.ai_mentor_insight?.competitive_edge)}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-2">
                  <p className="font-black text-[10px] text-slate-400 uppercase tracking-wider">Strategic Next Step</p>
                  <p className="text-slate-300 text-[11px] leading-snug">
                    {renderSafeVal(analysis?.ai_mentor_insight?.strategic_focus)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Salary Predictions Card */}
          <div className={`p-6 rounded-2xl border transition-all ${
            darkMode ? 'bg-[#0f172a] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-md'
          }`}>
            <h3 className="text-sm font-extrabold mb-4 flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-indigo-500" /> Salary Predictions (Data-Backed)
            </h3>

            <div className="space-y-4">
              {/* Range block */}
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Current Estimated Valuation</p>
                <span className="text-xl font-black block mt-0.5 text-slate-400">
                  {analysis?.salary_projection.current_range_inr}
                </span>
                <span className="text-[10px] text-slate-400 font-mono block">
                  {analysis?.salary_projection.current_range_usd}
                </span>
              </div>

              <div>
                <p className="text-[10px] font-bold text-indigo-500 uppercase flex items-center gap-1">
                  <Zap className="h-3 w-3" /> Target Pro-Certified Valuation
                </p>
                <span className="text-2xl font-black block mt-0.5 text-indigo-600">
                  {analysis?.salary_projection.target_range_inr}
                </span>
                <span className="text-[10px] text-indigo-500 font-mono block">
                  {analysis?.salary_projection.target_range_usd}
                </span>
              </div>

              {/* simulated bump if checks active */}
              {isSimulatingActive && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-extrabold">Simulated Acquisition Bump</span>
                    <span className="font-black text-sm">{simRes?.projected_additional_inr}</span>
                  </div>
                  <p className="text-[10px] mt-1 text-emerald-400/80 leading-snug">
                    Valuation projected to reach {simRes?.simulated_target_salary} once certified.
                  </p>
                </div>
              )}

              {/* explanation text */}
              <p className={`text-[10px] leading-relaxed pt-2 border-t ${darkMode ? 'border-white/5' : 'border-slate-100'} ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                {analysis?.salary_projection.reasoning}
              </p>
            </div>
          </div>

          {/* Interactive What-If Simulator Panel */}
          <div className={`p-6 rounded-2xl border transition-all ${
            darkMode ? 'bg-[#0f172a] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-md'
          }`}>
            <h3 className="text-sm font-extrabold mb-2 flex items-center gap-2">
              <Zap className="h-4 w-4 text-indigo-500" /> "What-If" Skill Simulator
            </h3>
            <p className={`text-[11px] mb-4 leading-relaxed ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Check missing skills to preview real-time readiness boost and compensation projections.
            </p>

            <div className="space-y-3">
              {[
                ...analysis?.gap_analysis.critical_gaps || [],
                ...analysis?.gap_analysis.secondary_gaps || []
              ].map((s) => {
                const checked = acquiredSkills.includes(s.name)
                return (
                  <label
                    key={s.name}
                    className={`flex items-center justify-between p-3 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                      checked 
                        ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400 shadow-sm'
                        : darkMode ? 'bg-slate-900 border-white/5 hover:border-white/10' : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleSimulator(s.name)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5"
                      />
                      <span>Acquire {s.name}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">+{Math.round(s.frequency * 0.28)}% weight</span>
                  </label>
                )
              })}

              {acquiredSkills.length > 0 && (
                <div className="pt-2">
                  <button
                    onClick={() => setAcquiredSkills([])}
                    className={`w-full py-2.5 rounded-xl text-xs font-extrabold border transition-all ${
                      darkMode
                        ? 'border-white/10 hover:bg-white/5 text-white'
                        : 'border-slate-300 hover:bg-slate-50 text-slate-700 shadow-sm'
                    }`}
                  >
                    Reset Simulation
                  </button>
                </div>
              )}
            </div>
          </div>

        </div>

      </div>

    </div>
  )
}
