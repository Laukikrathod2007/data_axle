import { useState, useEffect } from 'react'
import { Globe, Bell, Sun, Moon, Search, LogOut } from 'lucide-react'
import { apiUrl } from '../lib/api'
import { useAuth } from '../context/AuthContext'

// ═══════════════════════════════════════════════════════════════
// NAVBAR PAGE META — Add your module's title/subtext here.
// Format: { id: { title: "...", sub: "..." } }
// ═══════════════════════════════════════════════════════════════

const VIEW_META = {
  // —— Applicant ——
  profile:   { title: 'AI Profile Builder',              sub: 'Identity Resolution · Multi-source fusion' },
  skills:    { title: 'Skill Verification',              sub: 'MCQ · GitHub Originality · Live Code Sandbox' },
  career:    { title: 'AI Career Guidance',             sub: 'Skill-gap analysis & personalized learning roadmap' },
  home:      { title: 'Applicant Portal',                 sub: 'Your career dashboard' },
  mercor:    { title: 'Explore Opportunities',            sub: 'Vetted tech roles · INR packages' },
  tracker:   { title: 'Application Tracker',              sub: 'Track applications in real-time' },

  // —— Recruiter ——
  recruiter: { title: 'Recruiter Studio',                 sub: 'AI-powered candidate matching & hiring pipeline' },
  trugen:    { title: 'TruGen AI Video Interview',        sub: 'Automated interviewer + evaluator agent' },
  pitch:     { title: 'AI PPT Analyzer',                  sub: 'Multimodal pitch deck intelligence' },
  fraud:     { title: 'FraudGuard',                       sub: 'Git-forensics · SHA-256 · GPG verification' },
  hackathon: { title: 'Hackathon Pipeline',               sub: 'Leaderboard · Team analytics · Offer generator' },
  swarm:     { title: 'Multi-Agent AI Swarm',             sub: 'Autonomous AI deliberation console' },

  // —— Utility ——
  turing:    { title: 'Developer Job Cloud',              sub: 'Remote engineering opportunities' },
  codility:  { title: 'Code Sandbox IDE',                 sub: 'Judge0 · Live code assessment' },
}

export default function Navbar({ activeView, setActiveView, roleMode, darkMode, setDarkMode, onOpenCommand }) {
  const [apiOnline, setApiOnline] = useState(null)
  const { user, authEnabled, signOut } = useAuth()
  const meta = VIEW_META[activeView] || VIEW_META.profile
  const isApplicant = roleMode === 'applicant'
  const displayName = user?.email || user?.user_metadata?.user_name || user?.user_metadata?.full_name || ''

  useEffect(() => {
    let active = true
    fetch(apiUrl('/api/health'))
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (active) setApiOnline(Boolean(data?.status === 'healthy'))
      })
      .catch(() => {
        if (active) setApiOnline(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <header className={`sticky top-0 z-30 flex h-14 items-center justify-between border-b px-6 transition-all ${
      darkMode
        ? 'border-white/[0.07] bg-[#060b12]/90 text-white backdrop-blur-xl'
        : 'border-slate-200 bg-white/95 text-slate-900 backdrop-blur-xl shadow-sm'
    }`}>
      {/* Left: breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <div>
          <div className="flex items-center gap-2">
            <h1 className={`text-sm font-extrabold leading-none truncate ${darkMode ? 'text-white' : 'text-slate-900'}`}>
              {meta.title}
            </h1>
            <span className={`hidden sm:inline rounded-full px-2 py-0.5 text-[10px] font-bold ${
              isApplicant
                ? darkMode ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/25' : 'bg-indigo-50 text-indigo-600 border border-indigo-200'
                : darkMode ? 'bg-purple-500/15 text-purple-400 border border-purple-500/25' : 'bg-purple-50 text-purple-600 border border-purple-200'
            }`}>
              {isApplicant ? 'Applicant' : 'Recruiter'}
            </span>
          </div>
          <p className={`text-[11px] mt-0.5 leading-none ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
            {meta.sub}
          </p>
        </div>
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-2.5 shrink-0">
        {apiOnline !== null && (
          <span
            title={apiOnline ? 'FastAPI Backend Connected' : 'Running with client fallback'}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold border whitespace-nowrap ${
              apiOnline
                ? darkMode
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : darkMode
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/25'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${apiOnline ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            {apiOnline ? 'API Live' : 'Offline Fallback'}
          </span>
        )}

        {onOpenCommand && (
          <button
            type="button"
            onClick={onOpenCommand}
            title="Search or Ask AI (Ctrl/Cmd + K)"
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition-all ${
              darkMode
                ? 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                : 'border-[#e6e4df] bg-[#f6f4f0] text-[#5f5f5f] hover:text-[#0f0f0f] hover:border-[#085c3e]/40'
            }`}
          >
            <Search className="h-3.5 w-3.5" />
            <kbd className={`font-mono text-[10px] rounded px-1 border ${darkMode ? 'border-white/10 bg-black/20' : 'border-[#e6e4df] bg-white'}`}>⌘K</kbd>
          </button>
        )}

        <button onClick={() => setActiveView('landing')}
          className={`hidden sm:flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-all ${
            darkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
          }`}>
          <Globe className="h-3 w-3" /> Home
        </button>

        <button
          onClick={() => setDarkMode?.(!darkMode)}
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className={`flex h-8 w-8 items-center justify-center rounded-lg transition-all ${
            darkMode ? 'text-amber-300 hover:bg-white/5' : 'text-slate-500 hover:bg-slate-100'
          }`}
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <button className={`relative flex h-8 w-8 items-center justify-center rounded-lg transition-all ${
          darkMode ? 'text-slate-400 hover:bg-white/5' : 'text-slate-500 hover:bg-slate-100'
        }`}>
          <Bell className="h-4 w-4" />
          <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-indigo-500" />
        </button>

        <div className={`h-6 w-px ${darkMode ? 'bg-white/10' : 'bg-slate-200'}`} />

        {authEnabled && user ? (
          <div className="flex items-center gap-2">
            <div className="hidden lg:block text-right">
              <p className={`text-[12px] font-extrabold leading-none max-w-[180px] truncate ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                {displayName || 'Signed in'}
              </p>
              <p className={`text-[10px] mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Authenticated
              </p>
            </div>
            <button
              type="button"
              onClick={() => { signOut(); setActiveView('landing') }}
              title="Sign out"
              className={`flex h-8 w-8 items-center justify-center rounded-lg transition-all ${
                darkMode ? 'text-slate-400 hover:bg-white/5 hover:text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setActiveView(isApplicant ? 'profile' : 'recruiter')}>
            <div className={`flex h-8 w-8 items-center justify-center rounded-xl text-[11px] font-black shadow-sm ${
              isApplicant ? 'bg-[#085c3e] text-[#c4dc16]' : 'bg-[#0f0f0f] text-white'
            }`}>
              IQ
            </div>
            <div className="hidden lg:block">
              <p className={`text-[12px] font-extrabold leading-none ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                TalentIQ
              </p>
              <p className={`text-[10px] mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                {isApplicant ? 'Candidate Portal' : 'Recruiter Studio'}
              </p>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
