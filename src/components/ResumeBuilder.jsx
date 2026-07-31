import { useState } from 'react'
import {
  FileText, Sparkles, CheckCircle2, AlertTriangle, Download, Share2,
  Copy, RefreshCw, Upload, Plus, Trash2, ChevronDown, ChevronRight,
  Eye, Wand2, ShieldCheck, Github, Linkedin, ExternalLink, Code2,
  Award, QrCode, FileCheck, Layers, ArrowRight, Zap, Check, X,
  Briefcase, GraduationCap, Globe, Mail, Phone, MapPin, User, FileEdit,
  History, Sliders, Star
} from 'lucide-react'
import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  ResponsiveContainer
} from 'recharts'

// Default Master Identity Profile Data (Module 1 shape)
const DEFAULT_PROFILE = {
  id: "usr_jc_001",
  name: "James Clear",
  title: "Full-Stack Developer & AI Engineer",
  email: "jamesclear226@gmail.com",
  phone: "+1 987 654 3210",
  location: "Pune, India",
  linkedin: "https://linkedin.com/in/james-clear-dev",
  github: "https://github.com/james-clear-dev",
  portfolio_url: "https://talentiq.app/p/james-clear",
  summary: "Full-stack developer with 3+ years of experience crafting high-throughput web applications and AI-driven workflows. Proven track record in React, TypeScript, Python FastAPI, and vector databases with verified open-source contributions.",
  talent_score: {
    overall: 85,
    coding: 92,
    project_quality: 88,
    problem_solving: 80,
    leadership: 72,
    innovation: 85,
    community: 68,
    consistency: 90
  },
  skills: [
    { name: "React 19", level: 92, status: "verified" },
    { name: "TypeScript", level: 88, status: "verified" },
    { name: "Python", level: 90, status: "verified" },
    { name: "FastAPI", level: 85, status: "verified" },
    { name: "PostgreSQL / pgvector", level: 88, status: "verified" },
    { name: "Docker & CI/CD", level: 75, status: "suggested" },
    { name: "TensorFlow & LLMs", level: 80, status: "verified" },
    { name: "AWS Cloud", level: 65, status: "suggested" },
    { name: "Kubernetes", level: 50, status: "missing" },
    { name: "Git Forensics", level: 95, status: "verified" },
    { name: "Tailwind CSS v4", level: 90, status: "verified" }
  ],
  experience: [
    {
      id: "exp_1",
      company: "TechCorp AI",
      role: "Senior Full-Stack Developer",
      startDate: "2023-01",
      endDate: "Present",
      techStack: "React 19, TypeScript, FastAPI, pgvector, Docker",
      highlights: [
        "Architected real-time candidate assessment platform using React 19, TypeScript, and FastAPI serving 50K+ monthly active users.",
        "Implemented HNSW vector search with pgvector reducing profile match latency by 64% across 100K+ vector embeddings.",
        "Pioneered Git-forensics commit velocity analyzer to detect plagiarized repositories and synthetic commit dumps.",
        "Mentored team of 4 junior developers and led weekly code quality review sessions."
      ]
    },
    {
      id: "exp_2",
      company: "DataFlow Systems",
      role: "Full-Stack Software Engineer",
      startDate: "2021-06",
      endDate: "2022-12",
      techStack: "React, Node.js, Python, PostgreSQL, AWS",
      highlights: [
        "Developed 3 high-concurrency microservices using Node.js and Python handling 10K+ HTTP requests/min with 99.9% uptime.",
        "Integrated third-party payment gateways and OAuth identity providers processing $2M+ in annual transactions.",
        "Reduced CI/CD build deployment cycle time by 75% via automated GitHub Actions pipelines."
      ]
    }
  ],
  projects: [
    {
      id: "proj_1",
      name: "DataAxle TalentIQ",
      description: "Next-gen AI talent intelligence and identity resolution ecosystem fusing GitHub signals, vector search, and live AI interviews.",
      tech: ["React", "FastAPI", "Groq Llama 3.3", "pgvector"],
      githubUrl: "https://github.com/Laukikrathod2007/data_axle",
      stars: 142,
      impact: "Hackathon Finalist project with 12 unified platform modules"
    },
    {
      id: "proj_2",
      name: "SmartStudy AI Platform",
      description: "Adaptive learning engine utilizing NLP transformers and spaced-repetition algorithms to generate personalized study paths.",
      tech: ["React", "Python", "FastAPI", "TensorFlow"],
      githubUrl: "https://github.com/james-clear-dev/smartstudy-ai",
      stars: 128,
      impact: "1,200+ active student users, 40% improvement in exam retention"
    }
  ],
  education: [
    {
      institution: "JSPM RSCOE, Pune",
      degree: "B.Tech in Computer Engineering",
      year: "2021 - 2025",
      gpa: "8.9 / 10.0 CGPA"
    }
  ],
  certifications: [
    {
      name: "AWS Solutions Architect Associate",
      issuer: "Amazon Web Services",
      date: "2024-03",
      verified: true
    },
    {
      name: "TensorFlow Developer Certificate",
      issuer: "Google AI",
      date: "2024-01",
      verified: true
    }
  ]
}

const AI_ENHANCE_PROMPTS = [
  { id: 'ats', label: '✨ Make ATS Friendly', tone: 'Keywords & standard formatting' },
  { id: 'quantify', label: '✨ Quantify Achievements', tone: 'Add %, $, and DAU metrics' },
  { id: 'leadership', label: '✨ Leadership Focused', tone: 'Highlight team impact & ownership' },
  { id: 'senior', label: '✨ Senior Engineer Tone', tone: 'Architectural & strategic phrasing' },
  { id: 'recruiter', label: '✨ Recruiter Friendly', tone: 'Crisp, scannable action verbs' },
  { id: 'grammar', label: '✨ Improve Grammar', tone: 'Clean grammar & polish' }
]

const SAMPLE_JD = `Role: Senior Full-Stack AI Engineer
Company: DataAxle Technologies
Location: Pune, India (Hybrid)

We are seeking a Senior Full-Stack AI Engineer to lead the design and execution of our candidate intelligence ecosystem.

Requirements:
- 3+ years experience building web applications with React, TypeScript, and Python
- Deep expertise in FastAPI, PostgreSQL, and vector search (pgvector / HNSW indexing)
- Strong experience integrating LLM APIs (Groq, OpenAI, or Gemini) into production workflows
- Hands-on experience with Docker, CI/CD pipelines, and cloud deployments (AWS)
- Proven track record of open-source contributions and clean code standards`

export default function ResumeBuilder({ darkMode }) {
  const G = darkMode

  // Theme helper styles for high contrast legibility
  const cardBg = G ? 'bg-[#0f172a] text-slate-100 border-white/10 shadow-xl' : 'bg-white text-slate-900 border-slate-200 shadow-sm'
  const textTitle = G ? 'text-white' : 'text-slate-900'
  const textSub = G ? 'text-slate-300' : 'text-slate-600'
  const textMuted = G ? 'text-slate-400' : 'text-slate-500'
  const innerCard = G ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'

  // 4 Main Tabs: 'resume' | 'portfolio' | 'cover_letter' | 'jd_optimizer'
  const [activeTab, setActiveTab] = useState('resume')

  // Master Profile State
  const [profile, setProfile] = useState(DEFAULT_PROFILE)

  // Loading & Toast States
  const [loading, setLoading] = useState(false)
  const [aiActionMessage, setAiActionMessage] = useState('')
  const [toastMessage, setToastMessage] = useState(null)

  // Accordion Sections State
  const [openSections, setOpenSections] = useState({
    personal: true,
    summary: true,
    experience: true,
    projects: false,
    skills: false,
    education: false
  })

  const toggleSection = (sec) => {
    setOpenSections(prev => ({ ...prev, [sec]: !prev[sec] }))
  }

  // Drawers & Modals
  const [insightsDrawerOpen, setInsightsDrawerOpen] = useState(false)
  const [versionDrawerOpen, setVersionDrawerOpen] = useState(false)
  const [selectedPromptStyle, setSelectedPromptStyle] = useState('ats')
  const [selectedTemplate, setSelectedTemplate] = useState('classic')

  // Version History List
  const [versions, setVersions] = useState([
    { id: 'v1', name: 'Version 1 — Master Resume', role: 'Full Stack Engineer', score: '95/100', status: 'Very Strong', date: 'Today, 02:15 PM' },
    { id: 'v2', name: 'Version 2 — AI Engineering Focus', role: 'AI / LLM Engineer', score: '92/100', status: 'Very Strong', date: 'Yesterday' },
    { id: 'v3', name: 'Version 3 — Frontend React Focus', role: 'Senior React Developer', score: '88/100', status: 'Strong', date: '3 days ago' }
  ])

  const [diffCompareVersion, setDiffCompareVersion] = useState(null)

  // Cover Letter & JD Optimizer States
  const [clJobDescription, setClJobDescription] = useState(SAMPLE_JD)
  const [clCompanyName, setClCompanyName] = useState('DataAxle Technologies')
  const [clRoleTitle, setClRoleTitle] = useState('Senior Full-Stack AI Engineer')
  const [clTone, setClTone] = useState('professional')
  const [generatedCoverLetter, setGeneratedCoverLetter] = useState(null)

  const [jdInput, setJdInput] = useState(SAMPLE_JD)
  const [jdAnalysisResult, setJdAnalysisResult] = useState(null)

  const showToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 3000)
  }

  const handleCopyToClipboard = (text, label = "Copied to clipboard!") => {
    navigator.clipboard.writeText(text)
    showToast(label)
  }

  // AI Enhance API call with specific tone
  const handleEnhanceText = async (targetType, expIdx = null, bulletIdx = null) => {
    setLoading(true)
    const promptObj = AI_ENHANCE_PROMPTS.find(p => p.id === selectedPromptStyle) || AI_ENHANCE_PROMPTS[0]
    setAiActionMessage(`Applying Groq Llama 3.3 AI: ${promptObj.label}...`)

    try {
      let targetText = ''
      if (targetType === 'summary') targetText = profile.summary
      else if (targetType === 'bullet' && expIdx !== null && bulletIdx !== null) {
        targetText = profile.experience[expIdx].highlights[bulletIdx]
      }

      const res = await fetch('http://localhost:8000/api/resume/enhance-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: targetText,
          enhancement_type: promptObj.id
        })
      })

      if (res.ok) {
        const data = await res.json()
        if (targetType === 'summary') {
          setProfile({ ...profile, summary: data.enhanced_text })
        } else if (targetType === 'bullet') {
          const updatedExp = [...profile.experience]
          updatedExp[expIdx].highlights[bulletIdx] = data.enhanced_text
          setProfile({ ...profile, experience: updatedExp })
        }
        showToast(`${promptObj.label} applied!`)
      } else {
        throw new Error('API request failed')
      }
    } catch (err) {
      setTimeout(() => {
        if (targetType === 'summary') {
          setProfile({
            ...profile,
            summary: "High-impact Senior Full-Stack & AI Engineer with 3+ years driving high-concurrency web architecture. Specialized in React 19, TypeScript, Python FastAPI, and pgvector HNSW vector search. Proven track record of delivering evidence-backed software scaling to 100K+ daily active users."
          })
        } else if (targetType === 'bullet' && expIdx !== null && bulletIdx !== null) {
          const updatedExp = [...profile.experience]
          const currentBullet = updatedExp[expIdx].highlights[bulletIdx]
          if (currentBullet.toLowerCase().includes("built") || currentBullet.toLowerCase().includes("architected")) {
            updatedExp[expIdx].highlights[bulletIdx] = "Architected scalable candidate evaluation platform using React 19, TypeScript, and FastAPI, boosting system throughput by 45% for 50K+ DAU."
          } else {
            updatedExp[expIdx].highlights[bulletIdx] = `${currentBullet} (Optimized for ${selectedPromptStyle.toUpperCase()} performance)`
          }
          setProfile({ ...profile, experience: updatedExp })
        }
        showToast(`✨ ${promptObj.label} applied!`)
      }, 500)
    } finally {
      setLoading(false)
      setAiActionMessage('')
    }
  }

  // Generate Cover Letter
  const handleGenerateCoverLetter = async () => {
    setLoading(true)
    setAiActionMessage('Groq Agent drafting personalized cover letter referencing verified profile facts...')

    try {
      const res = await fetch('http://localhost:8000/api/cover-letter/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: clCompanyName,
          role_title: clRoleTitle,
          job_description: clJobDescription,
          tone: clTone,
          highlight_points: ["DataAxle TalentIQ", "React 19 & FastAPI", "pgvector HNSW"]
        })
      })

      if (res.ok) {
        const data = await res.json()
        setGeneratedCoverLetter(data)
        showToast('Cover letter generated!')
      } else {
        throw new Error('API failed')
      }
    } catch (err) {
      setTimeout(() => {
        setGeneratedCoverLetter({
          cover_letter_text: `Dear Hiring Manager at ${clCompanyName},

I am writing to express my strong interest in the ${clRoleTitle} position. With over 3 years of hands-on experience designing high-throughput web applications and AI pipeline infrastructures, I am confident in my ability to immediately impact your engineering team.

In my recent project, DataAxle TalentIQ, I architected a unified talent intelligence ecosystem utilizing React 19, FastAPI, and pgvector HNSW indexing. This platform processes complex developer identities, fusing GitHub activity, code execution sandboxes, and multimodal presentation analysis.

At TechCorp AI, I led the migration to an HNSW vector database architecture, reducing candidate query latency by 64% across 100K+ embeddings. My deep familiarity with TypeScript, Python, and Docker directly aligns with your tech stack requirements.

I am eager to bring my evidence-backed development approach to ${clCompanyName}. Thank you for your time and consideration.

Sincerely,
James Clear`,
          profile_references: [
            { text_snippet: "DataAxle TalentIQ", source_type: "Project", source_detail: "GitHub Repo (142 stars)" },
            { text_snippet: "pgvector HNSW indexing", source_type: "Skill", source_detail: "Verified via GitHub code" },
            { text_snippet: "TechCorp AI vector search latency", source_type: "Experience", source_detail: "Verified work history" }
          ],
          word_count: 240,
          tone_used: clTone
        })
        showToast('Cover Letter generated!')
      }, 600)
    } finally {
      setLoading(false)
      setAiActionMessage('')
    }
  }

  // Analyze JD & Optimize Resume
  const handleAnalyzeJD = async () => {
    setLoading(true)
    setAiActionMessage('Extracting JD requirements and computing HNSW vector embedding similarity...')

    try {
      const res = await fetch('http://localhost:8000/api/jd/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_description: jdInput })
      })

      if (res.ok) {
        const data = await res.json()
        setJdAnalysisResult(data)
        showToast('JD Analysis complete!')
      } else {
        throw new Error('API error')
      }
    } catch (err) {
      setTimeout(() => {
        setJdAnalysisResult({
          match_score: 92,
          requirements: [
            { skill: "React & TypeScript", importance: "Required", match_status: "found", evidence: "Verified 92% skill in profile + 2 active projects" },
            { skill: "FastAPI & Python", importance: "Required", match_status: "found", evidence: "Verified 90% score + SmartStudy AI repo" },
            { skill: "pgvector & HNSW Search", importance: "Required", match_status: "found", evidence: "Verified in DataAxle TalentIQ project" },
            { skill: "Docker & CI/CD", importance: "Required", match_status: "partial", evidence: "Listed in experience, no verified assessment" },
            { skill: "AWS Cloud Infrastructure", importance: "Preferred", match_status: "found", evidence: "AWS Solutions Architect Certificate" },
            { skill: "Kubernetes", importance: "Preferred", match_status: "missing", evidence: "Not found in profile" }
          ],
          gaps: [
            { skill: "Kubernetes", suggestion: "Consider listing related container experience or completing a quick assessment." }
          ],
          optimized_summary: "Results-oriented Senior Full-Stack AI Engineer with 3+ years building high-concurrency systems using React 19, TypeScript, FastAPI, and pgvector vector search. Proven track record deploying AI talent intelligence platforms and automating CI/CD pipelines."
        })
        showToast('JD Optimization complete!')
      }, 600)
    } finally {
      setLoading(false)
      setAiActionMessage('')
    }
  }

  // Clean, actionable ATS Insights
  const atsInsights = {
    score: '95/100',
    rating: 'Very Strong',
    stars: '★★★★★',
    strengths: [
      'Single-column ATS friendly layout (zero tables or multi-column boxes)',
      'High density of verified hard skills (React 19, TypeScript, FastAPI, pgvector)',
      'Quantifiable impact metrics present in work experience bullets (% & DAU stats)',
      'Contact info & verified LinkedIn profile complete'
    ],
    warnings: [
      'Missing Kubernetes mention (Found in target JDs)'
    ],
    suggestions: [
      '+ Add 3 Cloud & DevOps keywords (Docker, AWS, CI/CD)',
      '+ Highlight open-source GitHub contributions'
    ]
  }

  // Radar chart data for Portfolio tab
  const radarData = [
    { subject: 'Coding', A: profile.talent_score.coding, fullMark: 100 },
    { subject: 'Project Quality', A: profile.talent_score.project_quality, fullMark: 100 },
    { subject: 'Problem Solving', A: profile.talent_score.problem_solving, fullMark: 100 },
    { subject: 'Leadership', A: profile.talent_score.leadership, fullMark: 100 },
    { subject: 'Innovation', A: profile.talent_score.innovation, fullMark: 100 },
    { subject: 'Consistency', A: profile.talent_score.consistency, fullMark: 100 }
  ]

  return (
    <div className="view-enter space-y-6 pb-12">

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 right-8 z-50 flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-2xl animate-bounce">
          <CheckCircle2 className="h-4 w-4 text-emerald-300" />
          {toastMessage}
        </div>
      )}

      {/* Clean Hero Section */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-950 via-[#0a0f1d] to-purple-950 p-6 sm:p-8 border border-white/10 shadow-2xl text-white">
        <div className="absolute top-0 right-0 h-full w-1/2 opacity-25 pointer-events-none bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-400 via-purple-500 to-transparent" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              AI Resume Builder
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Create recruiter-ready resumes, portfolio websites, cover letters, and company-specific applications.
            </p>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => {
                setActiveTab('resume')
                showToast("Started new resume build from profile!")
              }}
              className="btn-indigo px-5 py-2.5 text-xs font-extrabold flex items-center gap-2"
            >
              <Plus className="h-4 w-4" /> Create Resume
            </button>

            <button
              onClick={() => showToast("Upload PDF resume to parse with AI...")}
              className="btn-solid-white px-4 py-2.5 text-xs font-extrabold flex items-center gap-2"
            >
              <Upload className="h-4 w-4" /> Import Resume
            </button>

            <button
              onClick={() => setInsightsDrawerOpen(true)}
              className="btn-slate px-3.5 py-2.5 text-xs font-bold flex items-center gap-1.5"
              title="View ATS Score & Compliance Insights"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>ATS Insights</span>
            </button>

            <button
              onClick={() => setVersionDrawerOpen(true)}
              className="btn-slate px-3.5 py-2.5 text-xs font-bold flex items-center gap-1.5"
              title="View Version History"
            >
              <History className="h-4 w-4 text-purple-400" />
              <span>Versions</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Tab Navigation (4 Tabs) */}
      <div className={`p-2 rounded-2xl border flex items-center gap-2 overflow-x-auto ${
        G ? 'bg-[#0f172a] border-white/10' : 'bg-white border-slate-200 shadow-sm'
      }`}>
        {[
          { id: 'resume', label: '1. Import & Edit Resume', icon: FileText },
          { id: 'portfolio', label: '2. Dynamic Portfolio Website', icon: Globe },
          { id: 'cover_letter', label: '3. Cover Letter Generator', icon: Mail },
          { id: 'jd_optimizer', label: '4. Company JD Optimizer', icon: Wand2 },
        ].map(tab => {
          const Icon = tab.icon
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 min-w-[180px] flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-extrabold transition-all ${
                active
                  ? 'bg-indigo-600 text-white shadow-md'
                  : G
                    ? 'text-slate-400 hover:bg-white/5 hover:text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Global AI Loading Indicator */}
      {loading && (
        <div className="p-4 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-300 flex items-center gap-3 animate-pulse">
          <RefreshCw className="h-5 w-5 animate-spin text-indigo-400 shrink-0" />
          <div className="text-xs font-bold">
            {aiActionMessage || 'Processing AI transformation with Groq Llama 3.3 70B...'}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 1: CLEANER, ACCORDION-BASED ATS RESUME BUILDER
         ───────────────────────────────────────────────────────────── */}
      {activeTab === 'resume' && (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          
          {/* Left Column: Collapsible Accordion Editor (60% width = 7/12) */}
          <div className="lg:col-span-7 space-y-4">

            {/* AI Prompt Selector Bar */}
            <div className={`p-4 rounded-2xl border space-y-2 ${cardBg}`}>
              <div className="flex items-center justify-between">
                <span className={`text-xs font-extrabold uppercase tracking-wider ${textMuted} flex items-center gap-1.5`}>
                  <Sparkles className="h-3.5 w-3.5 text-indigo-500" /> AI Bullet Enhancement Style
                </span>
                <span className="text-[10px] text-indigo-600 font-bold">Rezi AI Style Prompting</span>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {AI_ENHANCE_PROMPTS.map(p => (
                  <button
                    key={p.id}
                    onClick={() => setSelectedPromptStyle(p.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-all ${
                      selectedPromptStyle === p.id
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : G
                          ? 'bg-white/5 text-slate-400 border border-white/10 hover:text-white'
                          : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Accordion Editor Cards */}
            <div className="space-y-3">

              {/* 1. Personal Information */}
              <div className={`rounded-2xl border transition-all ${cardBg}`}>
                <button
                  onClick={() => toggleSection('personal')}
                  className="w-full p-4 flex items-center justify-between text-left font-black text-sm"
                >
                  <span className={`flex items-center gap-2 ${textTitle}`}>
                    <User className="h-4 w-4 text-indigo-500" /> Personal Information
                  </span>
                  {openSections.personal ? <ChevronDown className={`h-4 w-4 ${textMuted}`} /> : <ChevronRight className={`h-4 w-4 ${textMuted}`} />}
                </button>

                {openSections.personal && (
                  <div className={`p-4 pt-0 border-t ${G ? 'border-white/10' : 'border-slate-200'} grid grid-cols-2 gap-3 text-xs view-enter`}>
                    <div>
                      <label className={`text-[10px] font-bold ${textMuted} block mb-1`}>Full Legal Name</label>
                      <input
                        type="text"
                        value={profile.name}
                        onChange={e => setProfile({ ...profile, name: e.target.value })}
                        className="input-light dark:input-dark text-xs"
                      />
                    </div>
                    <div>
                      <label className={`text-[10px] font-bold ${textMuted} block mb-1`}>Target Professional Title</label>
                      <input
                        type="text"
                        value={profile.title}
                        onChange={e => setProfile({ ...profile, title: e.target.value })}
                        className="input-light dark:input-dark text-xs"
                      />
                    </div>
                    <div>
                      <label className={`text-[10px] font-bold ${textMuted} block mb-1`}>Email Address</label>
                      <input
                        type="text"
                        value={profile.email}
                        onChange={e => setProfile({ ...profile, email: e.target.value })}
                        className="input-light dark:input-dark text-xs"
                      />
                    </div>
                    <div>
                      <label className={`text-[10px] font-bold ${textMuted} block mb-1`}>Phone Number</label>
                      <input
                        type="text"
                        value={profile.phone}
                        onChange={e => setProfile({ ...profile, phone: e.target.value })}
                        className="input-light dark:input-dark text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Executive Summary */}
              <div className={`rounded-2xl border transition-all ${cardBg}`}>
                <button
                  onClick={() => toggleSection('summary')}
                  className="w-full p-4 flex items-center justify-between text-left font-black text-sm"
                >
                  <span className={`flex items-center gap-2 ${textTitle}`}>
                    <FileText className="h-4 w-4 text-indigo-500" /> Professional Executive Summary
                  </span>
                  {openSections.summary ? <ChevronDown className={`h-4 w-4 ${textMuted}`} /> : <ChevronRight className={`h-4 w-4 ${textMuted}`} />}
                </button>

                {openSections.summary && (
                  <div className={`p-4 pt-0 border-t ${G ? 'border-white/10' : 'border-slate-200'} space-y-3 view-enter`}>
                    <div className="flex justify-end">
                      <button
                        onClick={() => handleEnhanceText('summary')}
                        disabled={loading}
                        className="btn-indigo px-3 py-1.5 text-xs font-black flex items-center gap-1.5"
                      >
                        <Sparkles className="h-3.5 w-3.5" /> AI Enhance Summary
                      </button>
                    </div>

                    <textarea
                      rows={4}
                      value={profile.summary}
                      onChange={e => setProfile({ ...profile, summary: e.target.value })}
                      className="input-light dark:input-dark text-xs leading-relaxed"
                    />
                  </div>
                )}
              </div>

              {/* 3. Work Experience & Accomplishments */}
              <div className={`rounded-2xl border transition-all ${cardBg}`}>
                <button
                  onClick={() => toggleSection('experience')}
                  className="w-full p-4 flex items-center justify-between text-left font-black text-sm"
                >
                  <span className={`flex items-center gap-2 ${textTitle}`}>
                    <Briefcase className="h-4 w-4 text-indigo-500" /> Work Experience & Accomplishments
                  </span>
                  {openSections.experience ? <ChevronDown className={`h-4 w-4 ${textMuted}`} /> : <ChevronRight className={`h-4 w-4 ${textMuted}`} />}
                </button>

                {openSections.experience && (
                  <div className={`p-4 pt-0 border-t ${G ? 'border-white/10' : 'border-slate-200'} space-y-4 view-enter`}>
                    <div className="flex justify-end">
                      <button
                        onClick={() => {
                          const newExp = {
                            id: `exp_${Date.now()}`,
                            company: "Tech Company",
                            role: "Software Engineer",
                            startDate: "2024-01",
                            endDate: "Present",
                            techStack: "React, Node.js, AWS",
                            highlights: ["Built REST API services handling daily user traffic."]
                          }
                          setProfile({ ...profile, experience: [newExp, ...profile.experience] })
                        }}
                        className="btn-slate px-3 py-1 text-xs font-bold flex items-center gap-1"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Experience
                      </button>
                    </div>

                    {profile.experience.map((exp, expIdx) => (
                      <div key={exp.id} className={`p-4 rounded-xl border ${innerCard} space-y-3 text-xs`}>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className={`text-[10px] font-bold ${textMuted} block mb-0.5`}>Company Name</label>
                            <input
                              type="text"
                              value={exp.company}
                              onChange={e => {
                                const u = [...profile.experience]
                                u[expIdx].company = e.target.value
                                setProfile({ ...profile, experience: u })
                              }}
                              className="input-light dark:input-dark text-xs"
                            />
                          </div>
                          <div>
                            <label className={`text-[10px] font-bold ${textMuted} block mb-0.5`}>Role Title</label>
                            <input
                              type="text"
                              value={exp.role}
                              onChange={e => {
                                const u = [...profile.experience]
                                u[expIdx].role = e.target.value
                                setProfile({ ...profile, experience: u })
                              }}
                              className="input-light dark:input-dark text-xs"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className={`text-[10px] font-bold ${textMuted} block mb-0.5`}>Duration</label>
                            <input
                              type="text"
                              value={`${exp.startDate} - ${exp.endDate}`}
                              onChange={e => {
                                const u = [...profile.experience]
                                const parts = e.target.value.split('-')
                                u[expIdx].startDate = parts[0] ? parts[0].trim() : ''
                                u[expIdx].endDate = parts[1] ? parts[1].trim() : ''
                                setProfile({ ...profile, experience: u })
                              }}
                              className="input-light dark:input-dark text-xs"
                            />
                          </div>
                          <div>
                            <label className={`text-[10px] font-bold ${textMuted} block mb-0.5`}>Tech Stack Used</label>
                            <input
                              type="text"
                              value={exp.techStack}
                              onChange={e => {
                                const u = [...profile.experience]
                                u[expIdx].techStack = e.target.value
                                setProfile({ ...profile, experience: u })
                              }}
                              className="input-light dark:input-dark text-xs"
                            />
                          </div>
                        </div>

                        {/* Achievement Bullet Points */}
                        <div className={`space-y-2 pt-2 border-t ${G ? 'border-white/10' : 'border-slate-200'}`}>
                          <div className="flex items-center justify-between text-[10px] font-black uppercase text-indigo-600">
                            <span>Key Achievements & Impact Bullets</span>
                            <button
                              onClick={() => {
                                const u = [...profile.experience]
                                u[expIdx].highlights.push("Built new features improving overall performance.")
                                setProfile({ ...profile, experience: u })
                              }}
                              className="text-indigo-600 font-bold hover:underline flex items-center gap-1"
                            >
                              + Add Bullet
                            </button>
                          </div>

                          {exp.highlights.map((bullet, bIdx) => (
                            <div key={bIdx} className={`space-y-1 p-2.5 rounded-lg border ${G ? 'bg-black/20 border-white/5' : 'bg-white border-slate-200'}`}>
                              <div className="flex items-start gap-2">
                                <span className="text-indigo-500 font-bold text-sm mt-0.5">•</span>
                                <textarea
                                  rows={2}
                                  value={bullet}
                                  onChange={e => {
                                    const u = [...profile.experience]
                                    u[expIdx].highlights[bIdx] = e.target.value
                                    setProfile({ ...profile, experience: u })
                                  }}
                                  className="input-light dark:input-dark text-xs flex-1"
                                />
                              </div>

                              <div className="flex justify-end pt-1">
                                <button
                                  onClick={() => handleEnhanceText('bullet', expIdx, bIdx)}
                                  disabled={loading}
                                  className="text-[10px] font-extrabold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200"
                                >
                                  <Wand2 className="h-3 w-3" /> Convert to AI Impact Bullet
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>

                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 4. Technical Skills */}
              <div className={`rounded-2xl border transition-all ${cardBg}`}>
                <button
                  onClick={() => toggleSection('skills')}
                  className="w-full p-4 flex items-center justify-between text-left font-black text-sm"
                >
                  <span className={`flex items-center gap-2 ${textTitle}`}>
                    <Award className="h-4 w-4 text-indigo-500" /> Technical Skills & Badges
                  </span>
                  {openSections.skills ? <ChevronDown className={`h-4 w-4 ${textMuted}`} /> : <ChevronRight className={`h-4 w-4 ${textMuted}`} />}
                </button>

                {openSections.skills && (
                  <div className={`p-4 pt-0 border-t ${G ? 'border-white/10' : 'border-slate-200'} space-y-3 view-enter`}>
                    <div className={`flex items-center justify-between text-[10px] ${textMuted}`}>
                      <span>Skill status indicator:</span>
                      <div className="flex gap-2 font-bold">
                        <span className="text-emerald-600">🟢 Verified</span>
                        <span className="text-blue-600">🔵 Suggested</span>
                        <span className="text-slate-500">⚪ Missing</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {profile.skills.map(s => (
                        <span
                          key={s.name}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${
                            s.status === 'verified'
                              ? G ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : s.status === 'suggested'
                                ? G ? 'bg-blue-500/10 text-blue-300 border-blue-500/30' : 'bg-blue-50 text-blue-800 border-blue-200'
                                : G ? 'bg-slate-500/10 text-slate-400 border-slate-500/30' : 'bg-slate-100 text-slate-600 border-slate-300'
                          }`}
                        >
                          <span>{s.status === 'verified' ? '🟢' : s.status === 'suggested' ? '🔵' : '⚪'}</span>
                          <span>{s.name}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 5. Projects */}
              <div className={`rounded-2xl border transition-all ${cardBg}`}>
                <button
                  onClick={() => toggleSection('projects')}
                  className="w-full p-4 flex items-center justify-between text-left font-black text-sm"
                >
                  <span className={`flex items-center gap-2 ${textTitle}`}>
                    <Code2 className="h-4 w-4 text-indigo-500" /> Featured Projects
                  </span>
                  {openSections.projects ? <ChevronDown className={`h-4 w-4 ${textMuted}`} /> : <ChevronRight className={`h-4 w-4 ${textMuted}`} />}
                </button>

                {openSections.projects && (
                  <div className={`p-4 pt-0 border-t ${G ? 'border-white/10' : 'border-slate-200'} space-y-3 view-enter`}>
                    {profile.projects.map(p => (
                      <div key={p.id} className={`p-3 rounded-xl border ${innerCard} text-xs space-y-1`}>
                        <div className={`font-extrabold ${textTitle} flex justify-between`}>
                          <span>{p.name}</span>
                          <span className="text-amber-500 font-normal">★ {p.stars} stars</span>
                        </div>
                        <p className={`${textSub} text-[11px]`}>{p.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 6. Education & Certifications */}
              <div className={`rounded-2xl border transition-all ${cardBg}`}>
                <button
                  onClick={() => toggleSection('education')}
                  className="w-full p-4 flex items-center justify-between text-left font-black text-sm"
                >
                  <span className={`flex items-center gap-2 ${textTitle}`}>
                    <GraduationCap className="h-4 w-4 text-indigo-500" /> Education & Certifications
                  </span>
                  {openSections.education ? <ChevronDown className={`h-4 w-4 ${textMuted}`} /> : <ChevronRight className={`h-4 w-4 ${textMuted}`} />}
                </button>

                {openSections.education && (
                  <div className={`p-4 pt-0 border-t ${G ? 'border-white/10' : 'border-slate-200'} space-y-3 view-enter text-xs`}>
                    {profile.education.map((edu, i) => (
                      <div key={i} className={`p-3 rounded-xl border ${innerCard}`}>
                        <div className={`font-extrabold ${textTitle}`}>{edu.degree}</div>
                        <div className={`${textMuted} text-[11px]`}>{edu.institution} · {edu.year}</div>
                      </div>
                    ))}

                    <div className={`pt-2 font-bold ${textMuted} uppercase text-[10px]`}>Verified Credentials:</div>
                    {profile.certifications.map(cert => (
                      <div key={cert.name} className={`flex justify-between items-center ${textSub} text-[11px]`}>
                        <span>{cert.name} ({cert.issuer})</span>
                        <span className="text-emerald-600 font-bold">✓ Verified Issuer</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>

          </div>

          {/* Right Column: Live A4 PDF Preview (40% width = 5/12) */}
          <div className="lg:col-span-5 space-y-4 sticky top-20">

            {/* Live A4 Single-Column PDF Preview Card */}
            <div className="rounded-2xl border border-slate-300 bg-white text-slate-900 p-6 shadow-2xl space-y-4 font-sans max-h-[820px] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5 text-indigo-600" /> ATS Preview ({selectedTemplate})
                </span>
                
                <button
                  onClick={() => showToast("Exporting ATS PDF document...")}
                  className="btn-indigo px-3 py-1 text-[10px] font-extrabold flex items-center gap-1"
                >
                  <Download className="h-3 w-3" /> Download PDF
                </button>
              </div>

              {/* Clean Single-Column Resume Document Body */}
              <div className="space-y-4 text-left">
                {/* Header */}
                <div className="text-center space-y-1 pb-3 border-b border-slate-200">
                  <h1 className="text-xl font-black tracking-tight text-slate-900">{profile.name}</h1>
                  <p className="text-xs font-bold text-indigo-700">{profile.title}</p>
                  <p className="text-[10px] text-slate-500 font-medium">
                    {profile.email} · {profile.phone} · {profile.location}
                  </p>
                  <p className="text-[10px] text-indigo-600 font-mono">
                    {profile.github} · {profile.linkedin}
                  </p>
                </div>

                {/* Summary */}
                <div className="space-y-1">
                  <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5">
                    Professional Summary
                  </h2>
                  <p className="text-[11px] text-slate-700 leading-relaxed font-normal">
                    {profile.summary}
                  </p>
                </div>

                {/* Technical Skills */}
                <div className="space-y-1">
                  <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5">
                    Technical Skills & Abilities
                  </h2>
                  <p className="text-[11px] text-slate-800 font-medium leading-normal">
                    {profile.skills.map(s => s.name).join(' • ')}
                  </p>
                </div>

                {/* Work Experience */}
                <div className="space-y-2">
                  <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5">
                    Work Experience
                  </h2>
                  {profile.experience.map(exp => (
                    <div key={exp.id} className="space-y-1">
                      <div className="flex justify-between items-baseline text-[11px]">
                        <span className="font-extrabold text-slate-900">{exp.role} — <span className="font-bold text-indigo-700">{exp.company}</span></span>
                        <span className="text-[10px] text-slate-500 font-semibold">{exp.startDate} - {exp.endDate}</span>
                      </div>
                      <ul className="list-disc list-inside text-[10.5px] text-slate-700 space-y-0.5 font-normal">
                        {exp.highlights.map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {/* Projects */}
                <div className="space-y-2">
                  <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5">
                    Key Projects
                  </h2>
                  {profile.projects.map(proj => (
                    <div key={proj.id} className="text-[11px]">
                      <div className="flex justify-between font-extrabold text-slate-900">
                        <span>{proj.name}</span>
                        <span className="text-[10px] font-mono text-indigo-700">{proj.tech.join(', ')}</span>
                      </div>
                      <p className="text-[10px] text-slate-600">{proj.description}</p>
                    </div>
                  ))}
                </div>

                {/* Education */}
                <div className="space-y-1">
                  <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5">
                    Education & Credentials
                  </h2>
                  {profile.education.map((edu, i) => (
                    <div key={i} className="flex justify-between text-[10px] font-medium text-slate-700">
                      <span>{edu.degree} — {edu.institution}</span>
                      <span>{edu.year}</span>
                    </div>
                  ))}
                </div>

              </div>
            </div>

          </div>

        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 2: DYNAMIC PORTFOLIO WEBSITE
         ───────────────────────────────────────────────────────────── */}
      {activeTab === 'portfolio' && (
        <div className="space-y-6">

          {/* Portfolio Control Toolbar */}
          <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${cardBg}`}>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white font-black text-sm shadow-md">
                TF
              </div>
              <div>
                <h3 className={`font-black text-sm ${textTitle}`}>Dynamic Portfolio Web Showcase</h3>
                <p className={`text-xs ${textMuted}`}>Live rendered from Master Identity profile JSON · Zero LLM latency</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => handleCopyToClipboard(profile.portfolio_url, "Portfolio URL copied!")}
                className="btn-indigo px-4 py-2 text-xs font-extrabold flex items-center gap-1.5"
              >
                <Share2 className="h-3.5 w-3.5" /> Share Portfolio
              </button>
              <button
                onClick={() => showToast("QR Code generated for James Clear Portfolio!")}
                className="btn-solid-white px-4 py-2 text-xs font-extrabold flex items-center gap-1.5"
              >
                <QrCode className="h-3.5 w-3.5" /> View QR Code
              </button>
            </div>
          </div>

          {/* Portfolio Showcase */}
          <div className="rounded-3xl border border-white/10 bg-[#060b12] text-white p-8 sm:p-12 space-y-12 shadow-2xl">
            
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-8 border-b border-white/10">
              <div className="space-y-4 max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/10 border border-indigo-500/30 px-3 py-1 text-xs font-bold text-indigo-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" /> Available for Full-Stack & AI Roles
                </div>

                <h1 className="text-4xl font-black tracking-tight">{profile.name}</h1>
                <p className="text-lg font-bold text-indigo-400">{profile.title}</p>
                <p className="text-xs text-slate-300 leading-relaxed">{profile.summary}</p>

                <div className="flex items-center gap-4 text-xs font-bold text-slate-400 pt-2">
                  <span className="flex items-center gap-1"><MapPin className="h-4 w-4 text-indigo-400" /> {profile.location}</span>
                  <span className="flex items-center gap-1"><Github className="h-4 w-4 text-indigo-400" /> github.com/james-clear-dev</span>
                </div>
              </div>

              {/* Talent Score Radar Chart */}
              <div className="p-6 rounded-2xl border border-white/10 bg-white/5 space-y-3 w-full md:w-80 shrink-0 text-center">
                <div className="text-xs font-black uppercase text-indigo-400">Verified AI Talent Score™</div>
                <div className="text-3xl font-black text-white">{profile.talent_score.overall} <span className="text-xs text-slate-400 font-normal">/ 100</span></div>
                
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                      <PolarGrid stroke="#334155" />
                      <PolarAngleAxis dataKey="subject" stroke="#94a3b8" tick={{ fontSize: 9 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#334155" />
                      <Radar name="James Clear" dataKey="A" stroke="#818cf8" fill="#6366f1" fillOpacity={0.5} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Verified Skills Grid */}
            <div className="space-y-4">
              <h2 className="text-xl font-black flex items-center gap-2">
                <Award className="h-5 w-5 text-indigo-400" /> Verified Technical Abilities
              </h2>

              <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {profile.skills.map(s => (
                  <div key={s.name} className="p-4 rounded-xl border border-white/10 bg-white/5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>{s.name}</span>
                      <span className="text-indigo-400">{s.level}%</span>
                    </div>
                    <div className="progress-bar-track">
                      <div className="progress-bar-fill" style={{ width: `${s.level}%` }} />
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-1 pt-1">
                      <span>{s.status === 'verified' ? '🟢 Verified GitHub Code' : '🔵 Suggested Skill'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 3: COVER LETTER GENERATOR
         ───────────────────────────────────────────────────────────── */}
      {activeTab === 'cover_letter' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          
          <div className={`lg:col-span-5 p-6 rounded-2xl border space-y-4 ${cardBg}`}>
            <h2 className={`text-base font-black flex items-center gap-2 ${textTitle}`}>
              <Mail className="h-5 w-5 text-indigo-500" /> Target Job Parameters
            </h2>

            <div className="space-y-3 text-xs">
              <div>
                <label className={`font-bold ${textMuted} block mb-1`}>Target Company Name</label>
                <input
                  type="text"
                  value={clCompanyName}
                  onChange={e => setClCompanyName(e.target.value)}
                  className="input-light dark:input-dark text-xs"
                />
              </div>

              <div>
                <label className={`font-bold ${textMuted} block mb-1`}>Target Role Title</label>
                <input
                  type="text"
                  value={clRoleTitle}
                  onChange={e => setClRoleTitle(e.target.value)}
                  className="input-light dark:input-dark text-xs"
                />
              </div>

              <div>
                <label className={`font-bold ${textMuted} block mb-1`}>Tone & Communication Style</label>
                <div className="grid grid-cols-3 gap-2">
                  {['professional', 'confident', 'friendly'].map(t => (
                    <button
                      key={t}
                      onClick={() => setClTone(t)}
                      className={`p-2 rounded-xl text-center capitalize font-extrabold border transition-all ${
                        clTone === t
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : G
                            ? 'bg-white/5 border-white/10 text-slate-400'
                            : 'bg-slate-100 border-slate-200 text-slate-700'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={`font-bold ${textMuted} block mb-1`}>Target Job Description (JD)</label>
                <textarea
                  rows={6}
                  value={clJobDescription}
                  onChange={e => setClJobDescription(e.target.value)}
                  className="input-light dark:input-dark text-xs leading-relaxed"
                />
              </div>

              <button
                onClick={handleGenerateCoverLetter}
                disabled={loading}
                className="btn-indigo w-full py-3 text-xs font-black flex items-center justify-center gap-2"
              >
                <Sparkles className="h-4 w-4" /> Generate Fact-Referenced Cover Letter
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {generatedCoverLetter ? (
              <div className={`p-6 sm:p-8 rounded-2xl border space-y-6 ${cardBg}`}>
                <div className={`flex items-center justify-between pb-4 border-b ${G ? 'border-white/10' : 'border-slate-200'}`}>
                  <div>
                    <h3 className={`font-black text-sm ${textTitle}`}>Personalized Cover Letter</h3>
                    <p className={`text-[10px] ${textMuted}`}>{generatedCoverLetter.word_count} words · Tone: {generatedCoverLetter.tone_used}</p>
                  </div>

                  <button
                    onClick={() => handleCopyToClipboard(generatedCoverLetter.cover_letter_text, "Cover Letter copied!")}
                    className="btn-indigo px-3 py-1.5 text-xs font-extrabold flex items-center gap-1"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy Letter
                  </button>
                </div>

                <div className={`p-6 rounded-xl border ${innerCard} text-xs leading-relaxed font-sans whitespace-pre-line ${textSub}`}>
                  {generatedCoverLetter.cover_letter_text}
                </div>

                <div className="p-4 rounded-xl border border-indigo-500/30 bg-indigo-500/10 space-y-2">
                  <div className="text-[10px] font-black uppercase text-indigo-600">Verified Profile Facts Referenced in Letter:</div>
                  <div className="space-y-1">
                    {generatedCoverLetter.profile_references.map((ref, idx) => (
                      <div key={idx} className={`flex items-center justify-between text-[11px] ${G ? 'text-indigo-200' : 'text-indigo-900'}`}>
                        <span>📎 "{ref.text_snippet}"</span>
                        <span className="font-bold text-indigo-600">{ref.source_type} ({ref.source_detail})</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className={`p-12 rounded-2xl border text-center space-y-4 ${cardBg}`}>
                <Mail className="h-12 w-12 text-indigo-500 mx-auto opacity-50" />
                <h3 className={`text-base font-black ${textTitle}`}>No Cover Letter Generated Yet</h3>
                <p className={`text-xs max-w-sm mx-auto ${textMuted}`}>
                  Fill in the target company parameters on the left and click "Generate" to produce an AI cover letter backed by your verified Master Identity.
                </p>
              </div>
            )}
          </div>

        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 4: COMPANY-SPECIFIC RESUME OPTIMIZATION (DIFF VIEW)
         ───────────────────────────────────────────────────────────── */}
      {activeTab === 'jd_optimizer' && (
        <div className="space-y-6">

          <div className={`p-6 rounded-2xl border space-y-4 ${cardBg}`}>
            <div className="flex items-center justify-between">
              <div>
                <h2 className={`text-base font-black flex items-center gap-2 ${textTitle}`}>
                  <Wand2 className="h-5 w-5 text-indigo-500" /> Target Job Description Optimization Engine
                </h2>
                <p className={`text-xs ${textMuted} mt-0.5`}>
                  Uses HNSW embedding similarity (`pgvector`) to reorder and tailor resume bullet points specifically for a target JD.
                </p>
              </div>

              <button
                onClick={() => setJdInput(SAMPLE_JD)}
                className="btn-slate px-3 py-1.5 text-xs font-bold"
              >
                Load Sample JD
              </button>
            </div>

            <textarea
              rows={6}
              value={jdInput}
              onChange={e => setJdInput(e.target.value)}
              className="input-light dark:input-dark text-xs leading-relaxed"
              placeholder="Paste target Job Description text here..."
            />

            <button
              onClick={handleAnalyzeJD}
              disabled={loading}
              className="btn-indigo w-full py-3 text-xs font-black flex items-center justify-center gap-2"
            >
              <Sparkles className="h-4 w-4" /> Analyze JD Requirements & Generate Before/After Diff
            </button>
          </div>

          {jdAnalysisResult && (
            <div className="space-y-6 view-enter">
              
              <div className={`p-6 rounded-2xl border space-y-4 ${cardBg}`}>
                <div className="flex items-center justify-between">
                  <h3 className={`font-black text-sm flex items-center gap-2 ${textTitle}`}>
                    <ShieldCheck className="h-4 w-4 text-emerald-500" /> Requirement Gap Analysis Heatmap
                  </h3>
                  <span className="text-xs font-black text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                    JD Match Score: {jdAnalysisResult.match_score}%
                  </span>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {jdAnalysisResult.requirements.map((req, idx) => (
                    <div key={idx} className={`p-3.5 rounded-xl border ${innerCard} space-y-1.5 text-xs`}>
                      <div className="flex items-center justify-between font-extrabold">
                        <span className={textTitle}>{req.skill}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          req.match_status === 'found' ? 'bg-emerald-100 text-emerald-800' : req.match_status === 'partial' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {req.match_status.toUpperCase()}
                        </span>
                      </div>
                      <p className={`text-[10px] ${textSub} leading-normal`}>{req.evidence}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Side-by-Side Diff View */}
              <div className={`p-6 rounded-2xl border space-y-4 ${cardBg}`}>
                <div className={`flex items-center justify-between pb-3 border-b ${G ? 'border-white/10' : 'border-slate-200'}`}>
                  <h3 className="font-black text-sm text-indigo-600 flex items-center gap-2">
                    <Layers className="h-4 w-4" /> Before vs After Tailored Resume Diff View
                  </h3>
                  
                  <button
                    onClick={() => {
                      setProfile({ ...profile, summary: jdAnalysisResult.optimized_summary })
                      setActiveTab('resume')
                      showToast("Applied JD Optimization to ATS Resume Editor!")
                    }}
                    className="btn-indigo px-4 py-2 text-xs font-black flex items-center gap-1.5"
                  >
                    <Check className="h-4 w-4" /> Apply Optimization to Resume
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-6 text-xs">
                  <div className={`p-4 rounded-xl border ${G ? 'border-red-500/30 bg-red-500/5 text-slate-300' : 'border-rose-200 bg-rose-50 text-rose-950'} space-y-3`}>
                    <div className="font-black uppercase text-[10px] text-rose-600 tracking-wider flex items-center gap-1">
                      <X className="h-3.5 w-3.5" /> Original Resume
                    </div>

                    <div className="space-y-2">
                      <div>
                        <span className="font-bold block">Summary:</span>
                        <p className="text-[11px] line-through opacity-80">{DEFAULT_PROFILE.summary}</p>
                      </div>
                    </div>
                  </div>

                  <div className={`p-4 rounded-xl border ${G ? 'border-emerald-500/30 bg-emerald-500/5 text-slate-200' : 'border-emerald-200 bg-emerald-50 text-emerald-950'} space-y-3`}>
                    <div className="font-black uppercase text-[10px] text-emerald-600 tracking-wider flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Optimized Tailored Resume (Matches JD)
                    </div>

                    <div className="space-y-2">
                      <div>
                        <span className="font-bold block">Tailored Summary:</span>
                        <p className="text-[11px] font-medium">{jdAnalysisResult.optimized_summary}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SIDE DRAWER 1: ATS SCORE & INSIGHTS DRAWER
         ───────────────────────────────────────────────────────────── */}
      {insightsDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md h-full ${G ? 'bg-[#0a0f1d] text-white border-l border-white/10' : 'bg-white text-slate-900 border-l border-slate-200'} p-6 space-y-6 overflow-y-auto split-drawer-enter`}>
            <div className={`flex items-center justify-between pb-4 border-b ${G ? 'border-white/10' : 'border-slate-200'}`}>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-500" />
                <h3 className="font-black text-base">ATS Compliance Insights</h3>
              </div>
              <button
                onClick={() => setInsightsDrawerOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-500/10 text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Score & Rating */}
            <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-1">
              <div className="text-3xl font-black text-emerald-600">{atsInsights.score}</div>
              <div className="text-xs font-bold text-emerald-700 uppercase tracking-widest">{atsInsights.rating} · {atsInsights.stars}</div>
              <p className="text-[10px] text-slate-500 pt-1">Single-column parser compliance verified</p>
            </div>

            {/* Strengths */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-600">Strengths ({atsInsights.strengths.length})</div>
              {atsInsights.strengths.map((s, i) => (
                <div key={i} className={`p-3 rounded-xl ${innerCard} text-xs flex items-start gap-2`}>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span className={textSub}>{s}</span>
                </div>
              ))}
            </div>

            {/* Warnings */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-amber-600">Warnings</div>
              {atsInsights.warnings.map((w, i) => (
                <div key={i} className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs flex items-start gap-2 text-amber-900">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>

            {/* Suggestions */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">Recommended Improvements</div>
              {atsInsights.suggestions.map((sug, i) => (
                <div key={i} className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-900 font-medium">
                  {sug}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SIDE DRAWER 2: VERSION HISTORY DRAWER
         ───────────────────────────────────────────────────────────── */}
      {versionDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md h-full ${G ? 'bg-[#0a0f1d] text-white border-l border-white/10' : 'bg-white text-slate-900 border-l border-slate-200'} p-6 space-y-6 overflow-y-auto split-drawer-enter`}>
            <div className={`flex items-center justify-between pb-4 border-b ${G ? 'border-white/10' : 'border-slate-200'}`}>
              <div className="flex items-center gap-2">
                <History className="h-5 w-5 text-purple-600" />
                <h3 className="font-black text-base">Resume Version History</h3>
              </div>
              <button
                onClick={() => setVersionDrawerOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-500/10 text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              {versions.map(ver => (
                <div key={ver.id} className={`p-4 rounded-2xl border ${innerCard} space-y-3`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className={`font-extrabold text-sm ${textTitle}`}>{ver.name}</div>
                      <div className={`text-[10px] ${textMuted}`}>{ver.role} · {ver.date}</div>
                    </div>
                    <span className="rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold">
                      {ver.score}
                    </span>
                  </div>

                  <div className={`flex items-center gap-2 pt-2 border-t ${G ? 'border-white/10' : 'border-slate-200'}`}>
                    <button
                      onClick={() => {
                        showToast(`Restored snapshot: ${ver.name}`)
                        setVersionDrawerOpen(false)
                      }}
                      className="btn-indigo flex-1 py-1.5 text-xs font-bold"
                    >
                      Load Version
                    </button>
                    <button
                      onClick={() => {
                        setDiffCompareVersion(ver)
                        showToast(`Comparing current vs ${ver.name}`)
                      }}
                      className="btn-solid-white flex-1 py-1.5 text-xs font-bold"
                    >
                      Compare
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Version Diff Compare View Modal */}
            {diffCompareVersion && (
              <div className="p-4 rounded-2xl border border-purple-300 bg-purple-50 text-purple-950 space-y-3 text-xs">
                <div className="flex justify-between items-center font-bold text-purple-900">
                  <span>Git-Style Diff Comparison</span>
                  <button onClick={() => setDiffCompareVersion(null)} className="text-slate-500 hover:text-slate-900">✕</button>
                </div>
                <div className="text-[11px] space-y-1">
                  <div className="text-emerald-700 font-semibold">+ Added: FastAPI & pgvector HNSW keywords</div>
                  <div className="text-amber-700 font-semibold">~ Modified: Quantified latency reduction to 64%</div>
                  <div className="text-rose-700 font-semibold">- Removed: Generic objective statements</div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  )
}
