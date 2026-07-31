import {
  Compass, Home, User, FileText, Brain, Video, Shield, Trophy, Bot, BarChart3, FileBarChart,
} from 'lucide-react'

const APPLICANT_NAV = [
  { id: 'mercor',    label: 'Explore',      icon: Compass  },
  { id: 'home',      label: 'Home',         icon: Home     },
  { id: 'candidate', label: 'Profile',      icon: User     },
  { id: 'tracker',   label: 'Applications', icon: FileText },
]

const RECRUITER_NAV = [
  { id: 'recruiter', label: 'Candidates',   icon: Brain      },
  { id: 'trugen',    label: 'AI Interview', icon: Video      },
  { id: 'pitch',     label: 'Pitch Deck',   icon: FileBarChart },
  { id: 'fraud',     label: 'FraudGuard',   icon: Shield     },
  { id: 'hackathon', label: 'Hackathon',    icon: Trophy     },
  { id: 'analytics', label: 'Analytics',    icon: BarChart3  },
  { id: 'swarm',     label: 'AI Swarm',     icon: Bot        },
]

export default function LeftSidebarRail({ activeView, setActiveView, roleMode, setRoleMode, darkMode }) {
  const isApplicant = roleMode === 'applicant'
  const navItems = isApplicant ? APPLICANT_NAV : RECRUITER_NAV

  return (
    <aside className={`fixed left-0 top-0 z-40 flex h-screen w-[72px] flex-col items-center justify-between py-4 transition-all ${
      darkMode
        ? 'bg-[#070909] border-r border-[#1c2227]'
        : 'bg-white border-r border-[#e3e7ea]'
    }`}>

      {/* Logo */}
      <div className="flex flex-col items-center gap-5 w-full px-2">
        <button
          onClick={() => setActiveView('landing')}
          className="flex h-10 w-10 items-center justify-center rounded-[5px] bg-[#3ddc84] text-[#06120b] font-black text-sm transition-colors hover:brightness-110"
          title="DataAxle TalentIQ — Home"
        >
          TIQ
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
                className={`relative group w-full flex flex-col items-center justify-center gap-1 rounded-[4px] py-2.5 px-1 transition-all ${
                  active
                    ? darkMode
                      ? 'bg-[#3ddc84]/10 text-[#3ddc84]'
                      : 'bg-[#e6f7ee] text-[#0f7a41]'
                    : darkMode
                      ? 'text-slate-500 hover:bg-white/5 hover:text-slate-200'
                      : 'text-slate-400 hover:bg-slate-50 hover:text-slate-700'
                }`}
              >
                {/* Active indicator */}
                {active && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[2px] bg-[#3ddc84]" />
                )}
                <Icon className="h-[18px] w-[18px]" />
                <span className="text-[9px] font-bold tracking-tight leading-none">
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
          className={`flex h-9 w-9 items-center justify-center rounded-[4px] border text-[10px] font-black transition-all ${
            darkMode
              ? 'border-[#2e3740] bg-[#161b20] text-slate-200 hover:border-[#3ddc84] hover:text-[#3ddc84]'
              : 'border-[#d3d9de] bg-white text-slate-700 hover:border-[#17a558] hover:text-[#0f7a41]'
          }`}
        >
          {isApplicant ? 'JC' : 'RS'}
        </button>
      </div>
    </aside>
  )
}
