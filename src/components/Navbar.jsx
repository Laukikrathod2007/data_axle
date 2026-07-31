import { Globe, Bell, Search } from 'lucide-react'

const VIEW_META = {
  mercor:    { title: 'Explore Opportunities',            sub: 'Vetted tech roles in India · INR packages' },
  home:      { title: 'Applicant Portal',                 sub: 'Your personalised career dashboard' },
  candidate: { title: 'Profile',                          sub: 'Manage your resume, details & preferences' },
  career:    { title: 'AI Career Guidance System',        sub: 'Skill gaps, visual roadmap, salary predictions & learning recommendations' },
  resume:    { title: 'Resume & Portfolio Builder',       sub: 'AI-powered resume, dynamic portfolio, cover letters & JD optimization' },
  tracker:   { title: 'My Applications',                  sub: 'Track every application in real-time' },
  recruiter: { title: 'Recruiter Studio',                 sub: 'AI-powered candidate matching & pipeline' },
  trugen:    { title: 'AI Video Interview',               sub: 'TruGen · Live evaluation sandbox' },
  pitch:     { title: 'Pitch Deck Analyzer',              sub: 'AI multimodal pitch assessment' },
  fraud:     { title: 'FraudGuard',                       sub: 'Git-forensics · SHA-256 identity verification' },
  hackathon: { title: 'Hiring Pipeline',                  sub: 'Hackathon leaderboard & offer generation' },
  swarm:     { title: 'Multi-Agent Swarm',                sub: 'Autonomous AI deliberation console' },
  turing:    { title: 'Developer Job Cloud',              sub: 'Remote engineering opportunities' },
  codility:  { title: 'Code Sandbox IDE',                 sub: 'Judge0 · Live code assessment' },
}

export default function Navbar({ activeView, setActiveView, roleMode, darkMode }) {
  const meta = VIEW_META[activeView] || VIEW_META.mercor
  const isApplicant = roleMode === 'applicant'

  return (
    <header className={`sticky top-0 z-30 flex h-14 items-center justify-between border-b px-6 transition-all ${
      darkMode
        ? 'border-white/[0.07] bg-[#060b12]/90 text-white backdrop-blur-xl'
        : 'border-slate-200 bg-white/95 text-slate-900 backdrop-blur-xl shadow-sm'
    }`}>

      {/* Left: breadcrumb title */}
      <div className="flex items-center gap-3 min-w-0">
        <div>
          <div className="flex items-center gap-2">
            <h1 className={`text-sm font-extrabold leading-none truncate ${
              darkMode ? 'text-white' : 'text-slate-900'
            }`}>
              {meta.title}
            </h1>
            <span className={`hidden sm:inline rounded-full px-2 py-0.5 text-[10px] font-bold ${
              isApplicant
                ? darkMode
                  ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/25'
                  : 'bg-indigo-50 text-indigo-600 border border-indigo-200'
                : darkMode
                  ? 'bg-purple-500/15 text-purple-400 border border-purple-500/25'
                  : 'bg-purple-50 text-purple-600 border border-purple-200'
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

        {/* Back to landing link — subtle */}
        <button
          onClick={() => setActiveView('landing')}
          className={`hidden sm:flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-all ${
            darkMode
              ? 'text-slate-400 hover:text-white hover:bg-white/5'
              : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Globe className="h-3 w-3" />
          Home
        </button>

        {/* Notification bell */}
        <button className={`relative flex h-8 w-8 items-center justify-center rounded-lg transition-all ${
          darkMode ? 'text-slate-400 hover:bg-white/5' : 'text-slate-500 hover:bg-slate-100'
        }`}>
          <Bell className="h-4 w-4" />
          <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-indigo-500" />
        </button>

        {/* Divider */}
        <div className={`h-6 w-px ${darkMode ? 'bg-white/10' : 'bg-slate-200'}`} />

        {/* Profile avatar */}
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setActiveView(isApplicant ? 'candidate' : 'recruiter')}>
          <div className={`flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-black text-white shadow-sm ${
            isApplicant ? 'bg-indigo-600' : 'bg-purple-600'
          }`}>
            {isApplicant ? 'JC' : 'RS'}
          </div>
          <div className="hidden lg:block">
            <p className={`text-[12px] font-extrabold leading-none ${darkMode ? 'text-white' : 'text-slate-900'}`}>
              {isApplicant ? 'James Clear' : 'Rohan Sharma'}
            </p>
            <p className={`text-[10px] mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              {isApplicant ? '3 active applications' : 'Recruiter · Lead Eng.'}
            </p>
          </div>
        </div>
      </div>
    </header>
  )
}
