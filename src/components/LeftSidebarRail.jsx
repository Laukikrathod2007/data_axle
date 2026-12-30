import { Compass, Home, User, FileText, Brain, Video, Shield, Trophy, Bot, BarChart3, FileEdit, ShieldCheck, GitMerge, TrendingUp } from 'lucide-react'

const APPLICANT_NAV = [
  { id: 'mercor',     label: 'Explore',      icon: Compass     },
  { id: 'home',       label: 'Home',         icon: Home        },
  { id: 'candidate',  label: 'Profile',      icon: User        },
  { id: 'career',     label: 'Career AI',    icon: TrendingUp  },
  { id: 'skillverify',label: 'Skill Verify', icon: ShieldCheck },
  { id: 'resume',     label: 'Resume',       icon: FileEdit    },
  { id: 'tracker',    label: 'Applications', icon: FileText    },
]

const RECRUITER_NAV = [
  { id: 'recruiter',   label: 'Candidates',  icon: Brain     },
  { id: 'trugen',      label: 'AI Interview',icon: Video     },
  { id: 'pitch',       label: 'Pitch Deck',  icon: BarChart3 },
  { id: 'fraud',       label: 'FraudGuard',  icon: Shield    },
  { id: 'hackathon',   label: 'Pipeline',    icon: Trophy    },
  { id: 'swarm',       label: 'AI Swarm',    icon: Bot       },
  { id: 'teamcontrib', label: 'Team DNA',    icon: GitMerge  },
]

export default function LeftSidebarRail({ activeView, setActiveView, roleMode, setRoleMode, darkMode }) {
  const isApplicant = roleMode === 'applicant'
  const navItems = isApplicant ? APPLICANT_NAV : RECRUITER_NAV

  return (
    <aside className={`fixed left-0 top-0 z-40 flex h-screen w-[72px] flex-col items-center justify-between py-4 transition-all ${
      darkMode
        ? 'bg-[#060b12] border-r border-white/[0.07]'
        : 'bg-white border-r border-slate-200 shadow-sm'
    }`}>

      {/* Logo */}
      <div className="flex flex-col items-center gap-5 w-full px-2">
        <button
          onClick={() => setActiveView('landing')}
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white font-black text-sm shadow-md hover:bg-indigo-500 transition-colors"
          title="TalentForge AI — Home"
        >
          TF
        </button>

        {/* Divider */}
        <div className={`w-8 h-px ${darkMode ? 'bg-white/10' : 'bg-slate-200'}`} />

        {/* Navigation */}
        <nav className="flex flex-col items-center gap-1 w-full">
          {navItems.map(({ id, label, icon: Icon }) => {
            const active = activeView === id
            return (
              <button
                key={id}
                onClick={() => setActiveView(id)}
                title={label}
                className={`relative group w-full flex flex-col items-center justify-center gap-1 rounded-xl py-2.5 px-1 transition-all ${
                  active
                    ? darkMode
                      ? 'bg-indigo-600/20 text-indigo-400'
                      : 'bg-indigo-50 text-indigo-700'
                    : darkMode
                      ? 'text-slate-500 hover:bg-white/5 hover:text-slate-200'
                      : 'text-slate-400 hover:bg-slate-50 hover:text-slate-700'
                }`}
              >
                {/* Active indicator */}
                {active && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-indigo-600" />
                )}
                <Icon className={`h-[18px] w-[18px] ${active ? (darkMode ? 'text-indigo-400' : 'text-indigo-600') : ''}`} />
                <span className={`text-[9px] font-bold tracking-tight leading-none ${
                  active ? (darkMode ? 'text-indigo-400' : 'text-indigo-700') : ''
                }`}>
                  {label}
                </span>
              </button>
            )
          })}
        </nav>
      </div>

      {/* Bottom: Role toggle avatar (subtle — no big labels) */}
      <div className="flex flex-col items-center gap-2 pb-1">
        {/* Role switcher — shown as a small pill with tooltip */}
        <button
          onClick={() => {
            const next = isApplicant ? 'recruiter' : 'applicant'
            setRoleMode(next)
            setActiveView(next === 'applicant' ? 'mercor' : 'recruiter')
          }}
          title={`Switch to ${isApplicant ? 'Recruiter Studio' : 'Applicant Portal'}`}
          className={`flex h-9 w-9 items-center justify-center rounded-xl text-[10px] font-black text-white transition-all shadow-sm ${
            isApplicant ? 'bg-indigo-600 hover:bg-indigo-500' : 'bg-purple-600 hover:bg-purple-500'
          }`}
        >
          {isApplicant ? 'JC' : 'RS'}
        </button>
      </div>
    </aside>
  )
}
