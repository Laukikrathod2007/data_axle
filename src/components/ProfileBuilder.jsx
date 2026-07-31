import { useState, useEffect } from 'react'
import {
  Sparkles, FileText, Github, ShieldCheck, Zap, User, CheckCircle2,
  AlertCircle, Loader2, Layers, Image, Globe, Upload,
  ChevronRight, Database, Clock, BarChart2, X, ArrowLeft, RefreshCw
} from 'lucide-react'

const API = '/api'
const UID = 'demo-user-01'

const glass  = 'rounded-2xl border border-white/40 bg-white/55 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,23,42,0.08)]'
const card   = 'rounded-xl border border-white/50 bg-white/60 p-4'
const pill   = 'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[9px] font-black uppercase tracking-tight'

const ConfidenceTag = ({ type }) => {
  const m = {
    verified: { bg: 'bg-emerald-50', t: 'text-emerald-700', b: 'border-emerald-200', l: 'Verified', i: CheckCircle2 },
    inferred: { bg: 'bg-amber-50',   t: 'text-amber-700',   b: 'border-amber-200',   l: 'Inferred', i: Sparkles },
    manual:   { bg: 'bg-slate-50',   t: 'text-slate-500',   b: 'border-slate-200',   l: 'Manual',   i: User },
  }
  const s = m[type] || m.manual
  const Icon = s.i
  return <span className={`${pill} ${s.bg} ${s.t} ${s.b}`}><Icon className="h-2.5 w-2.5"/>{s.l}</span>
}

const SourceCard = ({ source, onRemove }) => {
  const d = source.display || source.data?._display || {}
  const type = source.type || d.source_type || 'unknown'
  const icons = { resume: FileText, linkedin: Globe, github: Github, certificate: Image, manual: User }
  const Icon = icons[type] || FileText
  const colors = {
    resume: 'border-indigo-200 bg-indigo-50/40',
    linkedin: 'border-blue-200 bg-blue-50/40',
    github: 'border-slate-300 bg-slate-50/40',
    certificate: 'border-amber-200 bg-amber-50/40',
  }
  const borderColor = colors[type] || 'border-slate-200'

  return (
    <div className={`${card} ${borderColor} relative group/scr`}>
      <button onClick={onRemove} className="absolute top-3 right-3 opacity-0 group-hover/scr:opacity-100 transition-opacity rounded-full hover:bg-white/80 p-1">
        <X className="h-3.5 w-3.5 text-slate-400"/>
      </button>
      <div className="flex items-center gap-2 mb-2">
        <Icon className="h-4 w-4 text-slate-500"/>
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{type}</span>
        {source.id && <span className={`${pill} bg-emerald-50 text-emerald-600 border-emerald-200 ml-auto`}>Saved</span>}
      </div>
      <div className="text-sm font-bold text-slate-800">{d.headline || source.name || 'Document'}</div>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1.5">
        {d.skills_found > 0 && <span className="text-[10px] text-slate-500">{d.skills_found} skills</span>}
        {d.experience_years > 0 && <span className="text-[10px] text-slate-500">{d.experience_years}y exp</span>}
        {d.repos > 0 && <span className="text-[10px] text-slate-500">{d.repos} repos</span>}
        {d.followers > 0 && <span className="text-[10px] text-slate-500">{d.followers} followers</span>}
        {d.projects_found > 0 && <span className="text-[10px] text-slate-500">{d.projects_found} projects</span>}
        {d.parse_method && <span className="text-[10px] text-slate-400">via {d.parse_method}</span>}
      </div>
    </div>
  )
}

export default function ProfileBuilder({ onEnter }) {
  const [step, setStep] = useState('intake')
  const [sources, setSources] = useState([])
  const [fusedProfile, setFusedProfile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [uploading, setUploading] = useState(null)
  const [dbStatus, setDbStatus] = useState('unknown')

  useEffect(() => {
    loadProfile()
    const params = new URLSearchParams(window.location.search)
    const code = params.get('code')
    if (code) { window.history.replaceState({}, '', window.location.pathname); handleGitHubCallback(code) }
  }, [])

  const loadProfile = async () => {
    try {
      const r = await fetch(`${API}/profile/load/${UID}`)
      const data = await r.json()
      if (data.success && data.sources?.length > 0) {
        setSources(data.sources.map(s => ({ id: s.id, type: s.type, name: s.name, display: s.display, data: s.display, status: 'ready' })))
        setDbStatus('connected')
        if (data.master_profile?.name?.value) {
          setFusedProfile({ profile: data.master_profile, skills: data.master_profile.skills || [], profile_completeness: data.completeness || 0, sources_fused: data.sources_connected || 0 })
          setStep('identity')
        }
      } else {
        setDbStatus(data.has_db === false ? 'empty' : 'failed')
      }
    } catch { setDbStatus('failed') }
  }

  const ingestFile = async (type, file) => {
    setUploading(type); setError(null)
    const fd = new FormData(); fd.append('file', file); fd.append('source_type', type); fd.append('user_id', UID)
    try {
      const r = await fetch(`${API}/profile/ingest`, { method: 'POST', body: fd })
      const data = await r.json()
      if (!data.success) throw new Error(data.error || 'Ingest failed')
      const d = data.data?._display || {}
      setSources(prev => [...prev.filter(s => s.type !== type), {
        id: data.source_id, type: data.source_type || type, name: file.name,
        display: { ...d, headline: d.headline || file.name, uploaded_at: new Date().toISOString() },
        data: data.data, status: 'ready', saved: true,
      }])
      setDbStatus('connected')
    } catch (e) { setError(`${type}: ${e.message}`) }
    finally { setUploading(null) }
  }

  const connectGithub = () => { window.location.href = `${API}/auth/github` }

  const handleGitHubCallback = async (code) => {
    setUploading('github'); setError(null)
    try {
      const tr = await fetch(`${API}/auth/github/token`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) })
      const td = await tr.json()
      if (!td.success) throw new Error(td.error || 'Auth failed')
      const p = td.profile
      const sr = await fetch(`${API}/profile/github-ingest`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ profile_data: p, user_id: UID }) })
      await sr.json()
      setSources(prev => [...prev.filter(s => s.type !== 'github'), {
        id: p.login, type: 'github', name: `@${td.username}`,
        display: { source_type: 'github', file_name: `@${td.username}`, headline: `@${td.username}`, repos: p.public_repos || 0, followers: p.followers || 0, avatar_url: p.avatar_url || '', bio: p.bio || '', uploaded_at: new Date().toISOString() },
        status: 'ready', saved: true,
      }])
      setDbStatus('connected')
    } catch (e) { setError(`GitHub: ${e.message}`) }
    finally { setUploading(null) }
  }

  const resolveIdentity = async () => {
    if (sources.length === 0) { setError('Upload at least one document'); return }
    setStep('resolving'); setLoading(true); setError(null)
    try {
      const r = await fetch(`${API}/profile/resolve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: UID }) })
      const data = await r.json()
      if (!data.success) throw new Error(data.error || 'Failed')
      setFusedProfile(data.fused_profile)
      setTimeout(() => setStep('identity'), 1800)
    } catch (e) {
      // fallback: direct fuse
      try {
        const r2 = await fetch(`${API}/profile/fuse`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sources: sources.map(s => ({ type: s.type, name: s.name, data: s.data || s.display })) }) })
        const d2 = await r2.json()
        if (d2.fused_profile) { setFusedProfile(d2.fused_profile); setTimeout(() => setStep('identity'), 1800) }
        else throw new Error('No profile')
      } catch (e2) { setError(e2.message); setStep('intake') }
    }
    finally { setLoading(false) }
  }

  // ═══════════ INTAKE ═══════════

  if (step === 'intake') {
    return (
      <div className="view-enter space-y-6">
        <div className={`${glass} p-8`}>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <Layers className="h-5 w-5 text-indigo-500"/>
            <span className="text-xs font-bold uppercase tracking-widest text-slate-500">Module 01 · Data Axle</span>
            {dbStatus === 'connected' && <span className={`${pill} bg-emerald-50 text-emerald-700 border-emerald-200`}><Database className="h-2.5 w-2.5"/>DB Connected</span>}
          </div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tight">Identity Resolution</h1>
          <p className="mt-2 text-sm text-slate-600 max-w-xl">Upload documents and connect GitHub. Each source is parsed independently, saved to database, then fused into one verified Master Identity.</p>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <UZ icon={FileText} color="indigo" label="Resume / CV" accept=".pdf,.docx,.png,.jpg" uploading={uploading === 'resume'} onChange={e => ingestFile('resume', e.target.files[0])}/>
            <UZ icon={Globe} color="blue" label="LinkedIn Export (PDF)" accept=".pdf" uploading={uploading === 'linkedin'} onChange={e => ingestFile('linkedin', e.target.files[0])}/>
            <div className={`${card} border-slate-200/60`}>
              <h3 className="text-sm font-black text-slate-800 flex items-center gap-2"><Github className="h-4 w-4 text-slate-500"/>GitHub OAuth</h3>
              <p className="text-[11px] text-slate-500 mt-1">Verify repos, contributions, activity</p>
              <button onClick={connectGithub} disabled={uploading === 'github'} className="mt-3 w-full rounded-xl border border-slate-200 bg-white py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2 transition-colors">
                {uploading === 'github' ? <Loader2 className="h-3.5 w-3.5 animate-spin"/> : <Github className="h-3.5 w-3.5"/>}
                Connect GitHub
              </button>
            </div>
            <UZ icon={Image} color="amber" label="Certificate / Credential" accept="image/*,.pdf" uploading={uploading === 'cert'} onChange={e => ingestFile('cert', e.target.files[0])}/>
          </div>

          {sources.length > 0 && (
            <div className="mt-8">
              <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-3">Sources Connected ({sources.length})</h4>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {sources.map(s => <SourceCard key={s.type} source={s} onRemove={() => setSources(prev => prev.filter(x => x.type !== s.type))}/>)}
              </div>
            </div>
          )}

          {error && <div className="mt-4 flex items-start gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl p-4"><AlertCircle className="h-4 w-4 shrink-0 mt-0.5"/>{error}</div>}

          <div className="mt-8">
            <button onClick={resolveIdentity} disabled={sources.length === 0} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-8 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-50 transition-all">
              <Zap className="h-4 w-4"/> Resolve Master Identity
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ═══════════ RESOLVING ═══════════

  if (step === 'resolving') {
    return (
      <div className="view-enter flex flex-col items-center justify-center py-24">
        <div className="relative h-28 w-28">
          <div className="absolute inset-0 rounded-full border-4 border-indigo-100 animate-ping"/>
          <div className="absolute inset-0 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin"/>
          <div className="absolute inset-0 flex items-center justify-center"><Layers className="h-10 w-10 text-indigo-600"/></div>
        </div>
        <h2 className="mt-8 text-xl font-black text-slate-800">Resolving Identity…</h2>
        <p className="mt-2 text-sm text-slate-500">AI cross-validating {sources.length} source{sources.length!==1?'s':''}</p>
      </div>
    )
  }

  // ═══════════ IDENTITY ═══════════

  if (step === 'identity' && fusedProfile) {
    const p = fusedProfile.profile || {}
    const skills = fusedProfile.skills || []
    const fields = [['Name',p.name],['Email',p.email],['Location',p.location],['Current Role',p.current_role],['Experience',p.years_of_experience],['Education',p.education],['GitHub',p.github_username]]

    return (
      <div className="view-enter space-y-6 pb-10">
        <div className={`${glass} p-8`}>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/60 pb-6 mb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className={`${pill} bg-emerald-500/10 text-emerald-700 border-emerald-400/30`}>Master Identity</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase">{fusedProfile.profile_completeness||0}% Complete</span>
                {fusedProfile._method && <span className="text-[10px] text-slate-400">via {fusedProfile._method}</span>}
              </div>
              <h1 className="text-3xl font-black text-slate-800">{p.name?.value||'Candidate'}</h1>
            </div>
            <button onClick={()=>setStep('intake')} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-2"><ArrowLeft className="h-3.5 w-3.5"/>Edit Sources</button>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8 space-y-5">
              {p.summary?.value && (
                <div className="rounded-xl border border-white/50 bg-white/60 p-5">
                  <div className="flex items-center justify-between mb-2"><h3 className="text-[10px] font-black uppercase tracking-wider text-slate-400">AI Summary</h3><ConfidenceTag type={p.summary.confidence}/></div>
                  <p className="text-sm text-slate-600 leading-relaxed italic">"{p.summary.value}"</p>
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                {fields.map(([label, field])=> {
                  if (!field) return null
                  const val = field.value!==undefined ? field.value : field
                  return (
                    <div key={label} className="rounded-xl border border-white/50 bg-white/60 p-4">
                      <div className="flex items-center justify-between mb-1"><span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</span><ConfidenceTag type={field.confidence||'manual'}/></div>
                      <div className="text-sm font-bold text-slate-800">{String(val||'—')}</div>
                      {field.source&&<div className="text-[9px] text-slate-400 mt-0.5">{field.source}</div>}
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="lg:col-span-4 space-y-5">
              <div className="rounded-xl border border-white/50 bg-white/60 p-5">
                <h3 className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-4">Verified Skills ({skills.length})</h3>
                <div className="flex flex-wrap gap-1.5">
                  {skills.map(s=><span key={s.name} className={`${pill} ${s.confidence==='verified'?'bg-emerald-50 text-emerald-700 border-emerald-200':'bg-amber-50 text-amber-700 border-amber-200'}`}>{s.name}</span>)}
                </div>
              </div>
              <div className="rounded-xl border border-white/50 bg-white/60 p-5">
                <h3 className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-3">Sources Used</h3>
                <div className="space-y-2">
                  {sources.map(s=>{
                    const ico={resume:FileText,linkedin:Globe,github:Github,certificate:Image}
                    const I=ico[s.type]||FileText
                    return <div key={s.type} className="flex items-center gap-2 text-xs"><I className="h-3.5 w-3.5 text-slate-400"/><span className="font-bold text-slate-700 capitalize">{s.type}</span><span className="text-slate-400 truncate">{s.name}</span></div>
                  })}
                </div>
              </div>
              <button onClick={()=>onEnter?.('trugen')} className="w-full rounded-xl bg-slate-900 py-4 text-sm font-bold text-white shadow-xl hover:bg-slate-800 transition-all">Proceed to Interview →</button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return null
}

// ── Upload Zone ──

function UZ({icon:Icon,color,label,accept,uploading,onChange}) {
  const cm={indigo:'border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50/40',blue:'border-blue-200 hover:border-blue-400 hover:bg-blue-50/40',amber:'border-amber-200 hover:border-amber-400 hover:bg-amber-50/40'}
  return (
    <div className={`${card} border-dashed ${cm[color]||''} transition-colors`}>
      <h3 className="text-sm font-black text-slate-800 flex items-center gap-2"><Icon className="h-4 w-4"/>{label}</h3>
      <p className="text-[11px] text-slate-500 mt-1">Drop file or click to browse</p>
      <label className="mt-3 block cursor-pointer">
        <input type="file" accept={accept} className="hidden" onChange={onChange}/>
        <div className="rounded-xl border border-slate-300 py-3 text-center text-[10px] font-bold text-slate-500 hover:border-slate-400 transition-colors">
          {uploading ? <Loader2 className="h-4 w-4 animate-spin mx-auto"/> : <><Upload className="h-3.5 w-3.5 inline mr-1"/>Upload</>}
        </div>
      </label>
    </div>
  )
}
