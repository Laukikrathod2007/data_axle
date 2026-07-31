import { useState, useEffect } from 'react'
import LeftSidebarRail    from './components/LeftSidebarRail'
import Navbar             from './components/Navbar'
import LandingPage        from './components/LandingPage'
<<<<<<< HEAD
import CandidateHub       from './components/CandidateHub'
import RecruiterStudio    from './components/RecruiterStudio'
import TruGenInterview    from './components/TruGenInterview'
import PitchAnalyzer      from './components/PitchAnalyzer'
import FraudGuard         from './components/FraudGuard'
import HackathonPipeline  from './components/HackathonPipeline'
import MultiAgentSwarm    from './components/MultiAgentSwarm'
import MercorExploreView  from './components/MercorExploreView'
import TuringJobCloud     from './components/TuringJobCloud'
import CodilitySandboxView from './components/CodilitySandboxView'
import SkillVerifyHub     from './components/SkillVerifyHub'
import ApplicationTracker  from './components/ApplicationTracker'
import ResumeBuilder       from './components/ResumeBuilder'
import TeamContribAnalysis from './components/TeamContribAnalysis'
=======
import ProfileBuilder     from './components/ProfileBuilder'     // M01 — Profile Builder
import CareerGuidance     from './components/CareerGuidance'     // M04 — Career Guidance
import RecruiterStudio    from './components/RecruiterStudio'     // M08 — Recruiter Studio
import TruGenInterview    from './components/TruGenInterview'     // M07 — TruGen AI Interview
import PitchAnalyzer      from './components/PitchAnalyzer'       // M09 — PPT Analyzer
import FraudGuard         from './components/FraudGuard'          // M10 — Git-Forensics
import HackathonPipeline  from './components/HackathonPipeline'   // M11 — Hackathon Pipeline
import MultiAgentSwarm    from './components/MultiAgentSwarm'     // Bonus — AI Swarm
import MercorExploreView  from './components/MercorExploreView'    // Legacy — Job Search
import TuringJobCloud     from './components/TuringJobCloud'       // Legacy — Job Cloud
import CodilitySandboxView from './components/CodilitySandboxView' // Legacy — Code Sandbox
import ApplicationTracker  from './components/ApplicationTracker'  // Legacy — Applications
>>>>>>> main
import ErrorBoundary      from './components/ErrorBoundary'

// ═══════════════════════════════════════════════════════════════
// MODULE ROUTING — Add new modules here only.
// Each module: key = route name, value = component.
// DO NOT edit anything else in this file unless you're the merge lead.
// ═══════════════════════════════════════════════════════════════
const VIEWS = {
<<<<<<< HEAD
  candidate:   CandidateHub,         // Profile / Settings
  home:        CandidateHub,         // Portal Home
  resume:      ResumeBuilder,        // AI Resume & Portfolio Builder (Module 3)
  skillverify: SkillVerifyHub,       // AI Skill Verification Engine (Module 6)
  recruiter:   RecruiterStudio,       // Recruiter Studio
  trugen:      TruGenInterview,      // TruGen AI Video Interview
  pitch:       PitchAnalyzer,        // Pitch Deck Analyzer
  fraud:       FraudGuard,           // Fraud Guard
  hackathon:   HackathonPipeline,    // Hiring Pipeline
  swarm:       MultiAgentSwarm,      // Swarm Console
  mercor:      MercorExploreView,    // Explore Opportunities
  turing:      TuringJobCloud,       // Developer Cloud
  codility:    SkillVerifyHub,       // Code Sandbox IDE (Skill Verify Hub)
  tracker:     ApplicationTracker,   // Application Tracker
  teamcontrib: TeamContribAnalysis,  // Module 8: Team Contribution Analysis
=======
  // —— Applicant views ——
  profile:  ProfileBuilder,        // M01 — Data Axle Identity Resolution
  career:   CareerGuidance,        // M04 — AI Career Guidance
  home:     ProfileBuilder,        // M01 — Same, quick-access alias

  // —— Recruiter views ——
  recruiter: RecruiterStudio,       // M12 — Recruiter Studio + Pipeline
  trugen:    TruGenInterview,      // M07 — TruGen AI Video Interview Agent
  pitch:     PitchAnalyzer,        // M09 — AI PPT Analyzer
  fraud:     FraudGuard,           // M10 — Data Axle Trust & Git-Forensics
  hackathon: HackathonPipeline,    // M11 — Hackathon-to-Hiring Pipeline
  swarm:     MultiAgentSwarm,      // Bonus — Multi-Agent AI Swarm

  // —— Legacy / utility views ——
  mercor:    MercorExploreView,    // Job explore
  turing:    TuringJobCloud,       // Developer cloud
  codility:  CodilitySandboxView,  // Code sandbox
  tracker:   ApplicationTracker,   // Application tracker
>>>>>>> main
}

export default function App() {
  const [activeView, setActiveView] = useState('landing')
  const [roleMode,   setRoleMode]   = useState('applicant')
  const [darkMode,   setDarkMode]   = useState(false)

  useEffect(() => {
    document.body.style.backgroundColor = activeView === 'landing' ? '#f4f4f6' : '#f8fafc'
    document.body.style.backgroundImage = 'none'
    document.body.classList.toggle('theme-dark', darkMode && activeView !== 'landing')
    document.body.classList.toggle('theme-light', !darkMode || activeView === 'landing')
  }, [darkMode, activeView])

  const goToTargetView = (targetView = 'profile') => {
    setActiveView(VIEWS[targetView] ? targetView : 'profile')
  }

  if (activeView === 'landing') {
    return (
      <ErrorBoundary key="landing-boundary">
        <LandingPage onEnter={goToTargetView} darkMode={darkMode} />
      </ErrorBoundary>
    )
  }

  const ActiveComponent = VIEWS[activeView] || ProfileBuilder

  return (
    <div className={`flex min-h-screen font-sans transition-colors duration-300 ${
      darkMode ? 'bg-[#04080f] text-slate-100' : 'bg-[#f8fafc] text-slate-900'
    }`}>
      <LeftSidebarRail
        activeView={activeView}
        setActiveView={setActiveView}
        roleMode={roleMode}
        setRoleMode={setRoleMode}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
      />

      <div className="flex flex-1 flex-col ml-[72px] min-h-screen">
        <Navbar
          activeView={activeView}
          setActiveView={setActiveView}
          roleMode={roleMode}
          setRoleMode={setRoleMode}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
        />

        <main className="flex-1 overflow-y-auto px-6 py-8 sm:px-10">
          <div className="mx-auto w-full max-w-screen-xl">
            <ErrorBoundary key={activeView}>
              <ActiveComponent key={activeView} onEnter={goToTargetView} />
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  )
}
