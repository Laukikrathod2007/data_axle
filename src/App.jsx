import { useState, useEffect } from 'react'
import LeftSidebarRail    from './components/LeftSidebarRail'
import Navbar             from './components/Navbar'
import LandingPage        from './components/LandingPage'
import CandidateHub       from './components/CandidateHub'
import RecruiterStudio    from './components/RecruiterStudio'
import TruGenInterview    from './components/TruGenInterview'
import PitchAnalyzer      from './components/PitchAnalyzer'
import FraudGuard         from './components/FraudGuard'
import HackathonPipeline  from './components/HackathonPipeline'
import HiringAnalytics    from './components/HiringAnalytics'
import MultiAgentSwarm    from './components/MultiAgentSwarm'
import MercorExploreView  from './components/MercorExploreView'
import TuringJobCloud     from './components/TuringJobCloud'
import CodilitySandboxView from './components/CodilitySandboxView'
import ApplicationTracker  from './components/ApplicationTracker'
import ErrorBoundary      from './components/ErrorBoundary'

const VIEWS = {
  candidate: CandidateHub,         // Profile / Settings
  home:      CandidateHub,         // Portal Home
  recruiter: RecruiterStudio,       // Recruiter Studio
  trugen:    TruGenInterview,      // TruGen AI Video Interview
  pitch:     PitchAnalyzer,        // Pitch Deck Analyzer
  fraud:     FraudGuard,           // Fraud Guard
  hackathon: HackathonPipeline,    // Hackathon-to-Hiring Pipeline (Module 11)
  analytics: HiringAnalytics,      // Hiring Analytics (Module 12)
  swarm:     MultiAgentSwarm,      // Swarm Console
  mercor:    MercorExploreView,    // Explore Opportunities
  turing:    TuringJobCloud,       // Developer Cloud
  codility:  CodilitySandboxView,  // Code Sandbox IDE
  tracker:   ApplicationTracker,   // Application Tracker
}

export default function App() {
  const [activeView, setActiveView] = useState('landing')
  const [roleMode,   setRoleMode]   = useState('applicant') // 'applicant' or 'recruiter'
  // Dark by default: the Module 9-12 console views are designed dark-first.
  // The navbar toggle still switches to the light variant.
  const [darkMode,   setDarkMode]   = useState(true)

  useEffect(() => {
    if (activeView === 'landing') {
      document.body.style.backgroundColor = '#f4f4f6'
      document.body.style.backgroundImage = 'none'
    } else {
      // Match the console surfaces so there is no seam at the page edges.
      document.body.style.backgroundColor = darkMode ? '#0a0c0e' : '#f4f6f8'
      document.body.style.backgroundImage = 'none'
      document.body.classList.toggle('theme-dark',  darkMode)
      document.body.classList.toggle('theme-light', !darkMode)
    }
  }, [darkMode, activeView])

  const goToTargetView = (targetView = 'mercor') => {
    if (VIEWS[targetView]) {
      setActiveView(targetView)
    } else {
      setActiveView('mercor')
    }
  }

  /* Landing page (light SaaS layout) */
  if (activeView === 'landing') {
    return (
      <ErrorBoundary key="landing-boundary">
        <LandingPage onEnter={goToTargetView} darkMode={darkMode} />
      </ErrorBoundary>
    )
  }

  /* Dashboard Shell */
  const ActiveComponent = VIEWS[activeView] || MercorExploreView

  return (
    <div className={`flex min-h-screen font-sans transition-colors duration-300 ${
      darkMode ? 'bg-[#0a0c0e] text-slate-100' : 'bg-[#f4f6f8] text-slate-900'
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
              <ActiveComponent
                key={activeView}
                darkMode={darkMode}
                onEnter={goToTargetView}
                activeTab={activeView === 'home' ? 'home' : 'profile'}
              />
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  )
}
