import { useState, useEffect, useRef } from 'react'
import {
  Sparkles, ArrowRight, ShieldCheck, Code2, Brain, Video,
  Zap, ChevronRight, Star, Globe, Shield, Terminal, BarChart3,
  Check, Users, Lock, ChevronDown, Trophy, Bot, HelpCircle, FileText,
  Briefcase, Target, TrendingUp, Clock, Building2
} from 'lucide-react'

/* ─── Data ─────────────────────────────────────────── */
const PIPELINE_STAGES = [
  {
    id: 0, stage: 'Step 1', badge: 'Identity Verified',
    title: 'AI Identity & FraudGuard Screen',
    desc: 'SHA-256 Merkle hash verification, keystroke dynamics analysis, and GPG-signed commit forensics eliminate candidate impersonation at the source — before any interview begins.',
    metrics: [{ label: 'Fraud Rate', value: '0.0%' }, { label: 'Organic Score', value: '97.4%' }, { label: 'Hash Verified', value: '100%' }],
    icon: Shield, color: 'emerald',
  },
  {
    id: 1, stage: 'Step 2', badge: 'AI Evaluated',
    title: 'TruGen AI Video Interview Sandbox',
    desc: '15-minute structured async video interviews powered by real-time gaze tracking, speech pace analysis (WPM), and EU AI Act–compliant confidence scoring.',
    metrics: [{ label: 'Speech Conf.', value: '97.8%' }, { label: 'Gaze Stability', value: '98.4%' }, { label: 'Avg. Latency', value: '380ms' }],
    icon: Video, color: 'blue',
  },
  {
    id: 2, stage: 'Step 3', badge: 'Code Assessed',
    title: 'Live Code Sandbox (Judge0 Pytest)',
    desc: 'Candidates solve backend system design and algorithmic challenges in a live VS Code sandbox with automated Judge0 pytest test suites and time complexity grading.',
    metrics: [{ label: 'Test Score', value: '100/100' }, { label: 'Time Cmplx.', value: 'O(N logN)' }, { label: 'Tests Passed', value: '4/4' }],
    icon: Code2, color: 'violet',
  },
  {
    id: 3, stage: 'Step 4', badge: 'Matched',
    title: 'AI Skill Graph & Enterprise Match',
    desc: 'Candidate skill vectors are matched to enterprise job requirements using HNSW cosine search, DEI-blind scoring, and company direct introduction in under 24 hours.',
    metrics: [{ label: 'Match Precision', value: '98.4%' }, { label: 'Time to Offer', value: '< 24h' }, { label: 'DEI Blind', value: '100%' }],
    icon: Brain, color: 'indigo',
  },
]

const FEATURES = [
  { icon: Shield, title: 'Zero-Fraud Guarantee', desc: 'SHA-256 commit forensics and keystroke dynamics eliminate fake profiles automatically.', badge: 'FraudGuard' },
  { icon: Video, title: 'AI Video Screening', desc: '15-min async video interviews with real-time gaze, speech, and confidence analysis.', badge: 'TruGen AI' },
  { icon: Code2, title: 'Live Code Sandbox', desc: 'Judge0-powered pytest sandbox evaluates code quality, correctness, and time complexity.', badge: 'IDE' },
  { icon: Brain, title: 'Smart Candidate Matching', desc: 'HNSW vector search matches skill graphs to roles with 98.4% precision.', badge: 'AI Match' },
  { icon: Target, title: 'Indian Market Focus', desc: 'INR-verified salary packages, Indian candidate profiles, and top tech companies.', badge: '₹ LPA' },
  { icon: TrendingUp, title: 'End-to-End Hiring', desc: 'From job post to offer letter in under 24 hours with full pipeline visibility.', badge: '< 24h' },
]

const FAQS = [
  {
    q: 'How does TalentForge prevent fraudulent candidates and proxy interviews?',
    a: 'Our FraudGuard system calculates SHA-256 Merkle tree hashes for every repository commit and tracks commit velocity. If code is dumped in bulk or GPG signatures fail, the submission is immediately flagged. Additionally, TruGen AI video interviews use gaze tracking and keystroke dynamics to detect impersonation in real time.',
  },
  {
    q: 'Is the AI Video Interview compliant with privacy laws and EU AI Act?',
    a: 'Yes. TruGen operates strictly under EU AI Act transparency standards. Video is analyzed locally for gaze stability, speech pace (WPM), and confidence. Raw video is never stored or shared, candidate data is encrypted end-to-end, and final hiring decisions always require human recruiter approval.',
  },
  {
    q: 'How is the AI Talent Score™ (e.g. 94/100) calculated?',
    a: 'The score is a 6-axis weighted index: Coding Quality (30%), System Architecture (20%), Problem Solving (20%), Commit Consistency (15%), Technical Leadership (10%), and Cultural Alignment (5%). Each axis includes plain-language explainability bullets so candidates and recruiters understand exactly what drove the score.',
  },
  {
    q: 'What kind of roles does TalentForge specialise in, and what are the typical salary ranges?',
    a: 'TalentForge focuses on high-demand engineering roles in India — Full Stack, ML/AI, Backend, DevOps, and Cloud. Salary packages range from ₹18 LPA to ₹50 LPA (INR annual), with each role having salary verified by at least two market benchmarks before posting.',
  },
]

const METRICS = [
  { value: '2,400+', label: 'Verified Candidates', icon: Users },
  { value: '98.4%', label: 'Match Precision', icon: Target },
  { value: '< 24h', label: 'Time to Offer', icon: Clock },
  { value: '0%', label: 'Fraud Rate', icon: ShieldCheck },
]

const COLOR_MAP = {
  emerald: { bg: 'bg-emerald-50', icon: 'bg-emerald-600', text: 'text-emerald-700', border: 'border-emerald-200' },
  blue:    { bg: 'bg-blue-50',    icon: 'bg-blue-600',    text: 'text-blue-700',    border: 'border-blue-200' },
  violet:  { bg: 'bg-violet-50',  icon: 'bg-violet-600',  text: 'text-violet-700',  border: 'border-violet-200' },
  indigo:  { bg: 'bg-indigo-50',  icon: 'bg-indigo-600',  text: 'text-indigo-700',  border: 'border-indigo-200' },
}

/* ─── Main Component ────────────────────────────────── */
export default function LandingPage({ onEnter }) {
  const [activePipelineStep, setActivePipelineStep] = useState(0)
  const [openFaq, setOpenFaq] = useState(null)

  useEffect(() => {
    const t = setInterval(() => setActivePipelineStep(s => (s + 1) % PIPELINE_STAGES.length), 4500)
    return () => clearInterval(t)
  }, [])

  const go = (view) => typeof onEnter === 'function' && onEnter(view)
  const active = PIPELINE_STAGES[activePipelineStep]
  const colors = COLOR_MAP[active.color]

  return (
    <div className="min-h-screen bg-white text-slate-900 overflow-x-hidden" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>

      {/* ── NAVBAR ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          {/* Logo */}
          <div onClick={() => go('mercor')} className="flex items-center gap-2.5 cursor-pointer select-none">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white font-black text-xs shadow-sm">
              DT
            </div>
            <span className="text-[15px] font-black tracking-tight text-slate-900">
              DataAxle <span className="text-indigo-600">TalentIQ</span>
            </span>
          </div>

          {/* Nav */}
          <nav className="hidden md:flex items-center gap-8 text-[13px] font-semibold text-slate-600">
            <a href="#how-it-works" className="hover:text-slate-900 transition-colors">How it Works</a>
            <a href="#features"     className="hover:text-slate-900 transition-colors">Features</a>
            <a href="#faqs"         className="hover:text-slate-900 transition-colors">FAQ</a>
          </nav>

          {/* CTAs */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => go('mercor')}
              className="hidden sm:block rounded-lg border border-slate-200 bg-white px-4 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
            >
              Browse Jobs
            </button>
            <button
              onClick={() => go('mercor')}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-[13px] font-bold text-white hover:bg-indigo-500 transition-colors shadow-sm"
            >
              Get Started →
            </button>
          </div>
        </div>
      </header>

      {/* ── HERO ────────────────────────────────────────────── */}
      <section className="relative border-b border-slate-100 bg-white px-6 pt-20 pb-24">
        {/* Subtle grid background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] bg-[size:48px_48px] opacity-60 pointer-events-none" />

        <div className="relative mx-auto max-w-4xl text-center space-y-7">
          {/* Pill badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
            <span className="text-[12px] font-bold text-indigo-700">India's AI-first Engineering Hiring Platform</span>
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black leading-[1.05] tracking-tight text-slate-900">
            Hire verified engineers<br />
            <span className="text-indigo-600">10× faster</span> with AI
          </h1>

          <p className="mx-auto max-w-2xl text-lg leading-relaxed text-slate-600 font-medium">
            TalentForge AI is India's end-to-end autonomous hiring platform — AI video screening, live code sandboxes, git forensics fraud prevention, and smart skill matching from application to offer in under 24 hours.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              onClick={() => go('mercor')}
              className="rounded-xl bg-indigo-600 px-8 py-4 text-[15px] font-bold text-white hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-500/25 flex items-center gap-2"
            >
              Explore Tech Jobs <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => go('recruiter')}
              className="rounded-xl border border-slate-200 bg-white px-8 py-4 text-[15px] font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm flex items-center gap-2"
            >
              <Building2 className="h-4 w-4 text-slate-500" /> I'm a Recruiter
            </button>
          </div>

          {/* Social proof logos — just metric pills */}
          <div className="pt-8 flex flex-wrap justify-center gap-6 border-t border-slate-100">
            {METRICS.map(({ value, label, icon: Icon }) => (
              <div key={label} className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100">
                  <Icon className="h-4 w-4 text-slate-600" />
                </div>
                <div className="text-left">
                  <div className="text-xl font-black text-slate-900 leading-none">{value}</div>
                  <div className="text-[11px] font-semibold text-slate-500 leading-none mt-0.5">{label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ────────────────────────────────────── */}
      <section id="how-it-works" className="border-b border-slate-100 bg-slate-50 px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-14 text-center space-y-3">
            <span className="text-[12px] font-bold uppercase tracking-widest text-indigo-600">4-Stage Vetting Pipeline</span>
            <h2 className="text-4xl font-black text-slate-900">How TalentForge works</h2>
            <p className="text-[15px] text-slate-600 font-medium max-w-xl mx-auto">
              Every candidate goes through a deterministic, multi-agent pipeline from identity verification to enterprise placement.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-12 items-start">
            {/* Left: step tabs */}
            <div className="lg:col-span-4 flex flex-col gap-3">
              {PIPELINE_STAGES.map((s, i) => {
                const Icon = s.icon
                const isActive = activePipelineStep === i
                const c = COLOR_MAP[s.color]
                return (
                  <button
                    key={s.id}
                    onClick={() => setActivePipelineStep(i)}
                    className={`group flex items-center gap-4 rounded-2xl border p-4 text-left transition-all ${
                      isActive
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-lg shadow-indigo-500/20 scale-[1.02]'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:shadow-md shadow-xs'
                    }`}
                  >
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all ${
                      isActive ? 'bg-white/15 text-white' : `${c.bg} ${c.text} border ${c.border}`
                    }`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className={`text-[10px] font-extrabold uppercase tracking-widest mb-0.5 ${
                        isActive ? 'text-indigo-200' : 'text-slate-400'
                      }`}>
                        {s.stage}
                      </div>
                      <div className="text-[13px] font-bold leading-snug">{s.title}</div>
                    </div>
                    {isActive && <ChevronRight className="ml-auto h-4 w-4 shrink-0 text-white/60" />}
                  </button>
                )
              })}
            </div>

            {/* Right: detail panel */}
            <div className="lg:col-span-8">
              <div key={activePipelineStep} className="rounded-2xl border border-slate-200 bg-white p-8 shadow-md view-enter">
                {(() => {
                  const stage = active
                  const Icon  = stage.icon
                  const c     = colors
                  return (
                    <div className="space-y-6">
                      <div className="flex items-center gap-4">
                        <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${c.icon} text-white shadow-md`}>
                          <Icon className="h-7 w-7" />
                        </div>
                        <div>
                          <span className={`text-[11px] font-bold uppercase tracking-widest ${c.text}`}>{stage.stage} · {stage.badge}</span>
                          <h3 className="text-xl font-black text-slate-900 leading-tight">{stage.title}</h3>
                        </div>
                      </div>

                      <p className="text-[14px] leading-relaxed text-slate-600 font-medium">{stage.desc}</p>

                      <div className="flex flex-wrap gap-3">
                        {stage.metrics.map(m => (
                          <div key={m.label} className={`rounded-xl border ${c.border} ${c.bg} px-5 py-3 text-center`}>
                            <div className="text-2xl font-black text-slate-900">{m.value}</div>
                            <div className={`text-[10px] font-bold uppercase mt-0.5 ${c.text}`}>{m.label}</div>
                          </div>
                        ))}
                      </div>

                      {/* Progress */}
                      <div>
                        <div className="flex justify-between text-[11px] font-semibold text-slate-500 mb-2">
                          <span>Pipeline progress</span>
                          <span>{activePipelineStep + 1} of {PIPELINE_STAGES.length} stages</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-indigo-600 rounded-full transition-all duration-700"
                            style={{ width: `${((activePipelineStep + 1) / PIPELINE_STAGES.length) * 100}%` }}
                          />
                        </div>
                      </div>

                      <button
                        onClick={() => go(stage.id === 0 ? 'fraud' : stage.id === 1 ? 'trugen' : stage.id === 2 ? 'codility' : 'recruiter')}
                        className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-[13px] font-bold text-white hover:bg-indigo-500 transition-colors shadow-sm"
                      >
                        Try {stage.title} <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  )
                })()}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURES GRID ───────────────────────────────────── */}
      <section id="features" className="border-b border-slate-100 bg-white px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-14 text-center space-y-3">
            <span className="text-[12px] font-bold uppercase tracking-widest text-indigo-600">Platform Capabilities</span>
            <h2 className="text-4xl font-black text-slate-900">Everything you need to hire better</h2>
            <p className="text-[15px] text-slate-600 font-medium max-w-xl mx-auto">
              A complete suite of AI tools for recruiters and candidates — built for India's tech ecosystem.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon
              return (
                <div key={f.title} className="group rounded-2xl border border-slate-200 bg-white p-6 hover:border-indigo-300 hover:shadow-lg transition-all cursor-default">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 border border-indigo-100">
                      <Icon className="h-5 w-5 text-indigo-600" />
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">{f.badge}</span>
                  </div>
                  <h3 className="text-[15px] font-extrabold text-slate-900 mb-2">{f.title}</h3>
                  <p className="text-[13px] leading-relaxed text-slate-600">{f.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── FAQ ─────────────────────────────────────────────── */}
      <section id="faqs" className="border-b border-slate-100 bg-slate-50 px-6 py-24">
        <div className="mx-auto max-w-3xl">
          <div className="mb-12 text-center space-y-3">
            <span className="text-[12px] font-bold uppercase tracking-widest text-indigo-600">Got questions?</span>
            <h2 className="text-4xl font-black text-slate-900">Frequently Asked Questions</h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, i) => {
              const isOpen = openFaq === i
              return (
                <div key={i} className={`rounded-2xl border bg-white transition-all overflow-hidden ${
                  isOpen ? 'border-indigo-300 shadow-md' : 'border-slate-200 hover:border-slate-300'
                }`}>
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    className="w-full px-6 py-5 text-left flex items-center justify-between gap-4"
                  >
                    <span className="text-[14px] font-bold text-slate-900">{faq.q}</span>
                    <ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180 text-indigo-600' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-[13px] leading-relaxed text-slate-600 border-t border-slate-100 pt-4">
                      {faq.a}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── CTA BANNER ──────────────────────────────────────── */}
      <section className="bg-indigo-600 px-6 py-20 text-white">
        <div className="mx-auto max-w-3xl text-center space-y-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[12px] font-bold">Platform live · Accepting candidates & companies</span>
          </div>
          <h2 className="text-4xl sm:text-5xl font-black leading-tight">
            Ready to build your dream<br />engineering team?
          </h2>
          <p className="text-lg text-indigo-200 font-medium">
            Join 2,400+ verified engineers and 200+ companies on TalentForge AI.
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <button
              onClick={() => go('mercor')}
              className="rounded-xl bg-white px-8 py-4 text-[15px] font-bold text-indigo-600 hover:bg-indigo-50 transition-colors shadow-lg flex items-center gap-2"
            >
              Browse Open Roles <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => go('recruiter')}
              className="rounded-xl border border-white/30 bg-white/10 px-8 py-4 text-[15px] font-bold text-white hover:bg-white/20 transition-colors flex items-center gap-2"
            >
              Post a Role
            </button>
          </div>
        </div>
      </section>

      {/* ── FOOTER ──────────────────────────────────────────── */}
      <footer className="border-t border-slate-200 bg-white px-6 py-8">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white font-black text-xs">TF</div>
            <span className="text-[13px] font-bold text-slate-900">DataAxle <span className="text-indigo-600">TalentIQ</span></span>
          </div>
          <p className="text-[12px] text-slate-500 font-medium">
            India's AI-first engineering hiring platform · End-to-end hiring in &lt; 24 hours
          </p>
          <div className="flex gap-6 text-[12px] font-semibold text-slate-500">
            <a href="#how-it-works" className="hover:text-slate-700">How it Works</a>
            <a href="#features" className="hover:text-slate-700">Features</a>
            <a href="#faqs" className="hover:text-slate-700">FAQ</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
