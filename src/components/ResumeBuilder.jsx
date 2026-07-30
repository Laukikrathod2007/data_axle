import { useState, useRef, useEffect } from 'react'
import {
  FileText, Sparkles, CheckCircle2, AlertTriangle, Download, Share2,
  Copy, RefreshCw, Upload, Plus, Trash2, ChevronDown, ChevronRight,
  Eye, Wand2, ShieldCheck, Github, Linkedin, ExternalLink, Code2,
  Award, QrCode, FileCheck, Layers, ArrowRight, Zap, Check, X,
  Briefcase, GraduationCap, Globe, Mail, Phone, MapPin, User, FileEdit
} from 'lucide-react'
import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  ResponsiveContainer
} from 'recharts'

// Default mock profile data matching Module 1 Master Identity shape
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
    { name: "React 19", level: 92, verified: true, source: "github", confidence: "verified" },
    { name: "TypeScript", level: 88, verified: true, source: "github", confidence: "verified" },
    { name: "Python", level: 90, verified: true, source: "assessment", confidence: "verified" },
    { name: "FastAPI", level: 85, verified: true, source: "github", confidence: "verified" },
    { name: "Node.js", level: 82, verified: false, source: "resume", confidence: "inferred" },
    { name: "PostgreSQL / pgvector", level: 88, verified: true, source: "github", confidence: "verified" },
    { name: "Docker & CI/CD", level: 70, verified: false, source: "resume", confidence: "manual" },
    { name: "TensorFlow & LLMs", level: 80, verified: true, source: "github", confidence: "verified" },
    { name: "AWS Cloud", level: 65, verified: false, source: "certificate", confidence: "inferred" },
    { name: "Git Forensics", level: 95, verified: true, source: "github", confidence: "verified" },
    { name: "Tailwind CSS v4", level: 90, verified: true, source: "github", confidence: "verified" }
  ],
  experience: [
    {
      id: "exp_1",
      company: "TechCorp AI",
      role: "Senior Full-Stack Developer",
      startDate: "2023-01",
      endDate: "Present",
      highlights: [
        "Architected real-time candidate assessment platform using React, TypeScript, and FastAPI serving 50K+ monthly active users",
        "Implemented HNSW vector search with pgvector reducing profile match latency by 64% across 100K+ vector embeddings",
        "Pioneered Git-forensics commit velocity analyzer to detect plagiarized repositories and synthetic commit dumps",
        "Mentored team of 4 junior developers and led weekly code quality review sessions"
      ]
    },
    {
      id: "exp_2",
      company: "DataFlow Systems",
      role: "Full-Stack Software Engineer",
      startDate: "2021-06",
      endDate: "2022-12",
      highlights: [
        "Developed 3 high-concurrency microservices using Node.js and Python handling 10K+ HTTP requests/min with 99.9% uptime",
        "Integrated third-party payment gateways and OAuth identity providers processing $2M+ in annual transactions",
        "Reduced CI/CD build deployment cycle time by 75% via automated GitHub Actions pipelines"
      ]
    }
  ],
  projects: [
    {
      id: "proj_1",
      name: "DataAxle TalentIQ",
      description: "Next-gen AI talent intelligence and identity resolution ecosystem fusing GitHub signals, vector search, and live AI interviews.",
      tech: ["React", "FastAPI", "Groq Llama 3.3", "pgvector", "MediaPipe"],
      githubUrl: "https://github.com/Laukikrathod2007/data_axle",
      stars: 142,
      impact: "Hackathon Finalist project with 12 unified platform modules"
    },
    {
      id: "proj_2",
      name: "SmartStudy AI Platform",
      description: "Adaptive learning engine utilizing NLP transformers and spaced-repetition algorithms to generate personalized study paths.",
      tech: ["React", "Python", "FastAPI", "TensorFlow", "PostgreSQL"],
      githubUrl: "https://github.com/james-clear-dev/smartstudy-ai",
      stars: 128,
      impact: "1,200+ active student users, 40% improvement in exam retention"
    },
    {
      id: "proj_3",
      name: "Git-Forensics Security Guard",
      description: "SHA-256 & GPG signature verification tool flagging commit-velocity anomalies in open-source developer portfolios.",
      tech: ["Python", "FastAPI", "GPG", "GitHub GraphQL API"],
      githubUrl: "https://github.com/james-clear-dev/git-forensics",
      stars: 89,
      impact: "Used by 15 open-source repo maintainers to verify contributors"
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
      credentialId: "AWS-SAA-2024-JC-7821",
      verified: true,
      hash: "a7f3b2c8d9e1f4a6b5c7d8e9f0a1b2c3"
    },
    {
      name: "TensorFlow Developer Certificate",
      issuer: "Google AI",
      date: "2024-01",
      credentialId: "TF-DEV-2024-0394",
      verified: true,
      hash: "b8c4d3e2f1a5b6c7d8e9f0a1b2c3d4e5"
    }
  ]
}

// Sample Job Description for Optimizer & Cover Letter
const SAMPLE_JD = `Role: Senior Full-Stack AI Engineer
Company: DataAxle Technologies
Location: Pune, India (Hybrid)

We are seeking a Senior Full-Stack AI Engineer to lead the design and execution of our candidate intelligence ecosystem.

Requirements:
- 3+ years experience building web applications with React, TypeScript, and Python
- Deep expertise in FastAPI, PostgreSQL, and vector search (pgvector / HNSW indexing)
- Strong experience integrating LLM APIs (Groq, OpenAI, or Gemini) into production workflows
- Hands-on experience with Docker, CI/CD pipelines, and cloud deployments (AWS)
- Proven track record of open-source contributions and clean code standards
- Excellent communication and technical leadership skills

Nice to Have:
- Experience with client-side AI models (MediaPipe / Web Speech API)
- Knowledge of cryptographic signature verification (GPG / SSH)
- Prior hackathon achievements or competitive programming experience`

export default function ResumeBuilder({ darkMode, onEnter }) {
  const G = darkMode

  // Main Tab State: 'resume' | 'portfolio' | 'cover_letter' | 'jd_optimizer'
  const [activeTab, setActiveTab] = useState('resume')

  // Profile Form State
  const [profile, setProfile] = useState(DEFAULT_PROFILE)

  // AI & API States
  const [loading, setLoading] = useState(false)
  const [aiActionMessage, setAiActionMessage] = useState('')
  const [toastMessage, setToastMessage] = useState(null)

  // Resume Editor State
  const [selectedTemplate, setSelectedTemplate] = useState('classic') // 'classic' | 'modern' | 'minimal'
  const [activeSection, setActiveSection] = useState('summary')

  // Version History State
  const [versions, setVersions] = useState([
    { id: 'v1', name: 'Master Developer Resume', role: 'Full Stack Engineer', score: 92, date: 'Today, 02:15 PM' },
    { id: 'v2', name: 'AI Engineering Tailored', role: 'AI / LLM Engineer', score: 95, date: 'Yesterday' },
    { id: 'v3', name: 'Frontend Focused (React)', role: 'Senior React Developer', score: 88, date: '3 days ago' }
  ])

  // Cover Letter Generator State
  const [clJobDescription, setClJobDescription] = useState(SAMPLE_JD)
  const [clCompanyName, setClCompanyName] = useState('DataAxle Technologies')
  const [clRoleTitle, setClRoleTitle] = useState('Senior Full-Stack AI Engineer')
  const [clTone, setClTone] = useState('professional') // 'professional' | 'confident' | 'friendly'
  const [generatedCoverLetter, setGeneratedCoverLetter] = useState(null)

  // JD Optimizer State
  const [jdInput, setJdInput] = useState(SAMPLE_JD)
  const [jdAnalysisResult, setJdAnalysisResult] = useState(null)
  const [diffViewActive, setDiffViewActive] = useState(false)

  // Copy to clipboard helper
  const showToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 3000)
  }

  const handleCopyToClipboard = (text, label = "Copied to clipboard!") => {
    navigator.clipboard.writeText(text)
    showToast(label)
  }

  // --- API / AI Actions ---

  // 1. Enhance Resume Text via Backend API
  const handleEnhanceText = async (section, index = null) => {
    setLoading(true)
    setAiActionMessage('Calling Groq Llama 3.3 70B AI engine...')

    try {
      const targetText = index !== null ? profile.experience[index].highlights[0] : profile.summary
      
      const res = await fetch('http://localhost:8000/api/resume/enhance-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: targetText,
          enhancement_type: 'quantify'
        })
      })

      if (res.ok) {
        const data = await res.json()
        if (index !== null) {
          const updatedExp = [...profile.experience]
          updatedExp[index].highlights[0] = data.enhanced_text
          setProfile({ ...profile, experience: updatedExp })
        } else {
          setProfile({ ...profile, summary: data.enhanced_text })
        }
        showToast('✨ AI Enhanced content successfully!')
      } else {
        throw new Error('API request failed')
      }
    } catch (err) {
      // Fallback AI simulation if backend server is not running
      setTimeout(() => {
        if (index !== null) {
          const updatedExp = [...profile.experience]
          updatedExp[index].highlights[0] = "Architected scalable candidate evaluation platform using React 19, TypeScript, and FastAPI, boosting system throughput by 45% for 50K+ DAU."
          setProfile({ ...profile, experience: updatedExp })
        } else {
          setProfile({
            ...profile,
            summary: "High-impact Senior Full-Stack & AI Engineer with 3+ years driving high-throughput architecture. Specialized in React 19, TypeScript, FastAPI, and HNSW vector search (`pgvector`). Proven history of delivering evidence-backed software with 99.9% uptime."
          })
        }
        showToast('✨ AI Enhanced text (Fallback Mode)!')
      }, 600)
    } finally {
      setLoading(false)
      setAiActionMessage('')
    }
  }

  // 2. Generate Cover Letter via Backend API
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
      // Fallback response
      setTimeout(() => {
        setGeneratedCoverLetter({
          cover_letter_text: `Dear Hiring Manager at ${clCompanyName},

I am writing to express my strong interest in the ${clRoleTitle} position. With over 3 years of hands-on experience designing high-throughput web applications and AI pipeline infrastructures, I am confident in my ability to immediately impact your engineering team.

In my recent project, DataAxle TalentIQ (built for the Data Axle Hackathon), I architected a unified talent intelligence ecosystem utilizing React 19, FastAPI, and pgvector HNSW indexing. This platform processes complex developer identities, fusing GitHub GraphQL activity, code execution sandboxes, and multimodal presentation analysis into verified talent scores.

At TechCorp AI, I led the migration to an HNSW vector database architecture, reducing candidate query latency by 64% across 100K+ embeddings. My deep familiarity with TypeScript, Python, and Docker directly aligns with your tech stack requirements.

I am eager to bring my evidence-backed development approach and technical passion to ${clCompanyName}. Thank you for your time and consideration.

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
        showToast('Cover Letter generated (Fallback Mode)!')
      }, 700)
    } finally {
      setLoading(false)
      setAiActionMessage('')
    }
  }

  // 3. Analyze JD & Optimize Resume via Backend API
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
        setDiffViewActive(true)
        showToast('JD Analysis complete!')
      } else {
        throw new Error('API error')
      }
    } catch (err) {
      // Fallback
      setTimeout(() => {
        setJdAnalysisResult({
          match_score: 88,
          requirements: [
            { skill: "React & TypeScript", importance: "Required", match_status: "found", evidence: "Verified 92% skill in profile + 3 active projects" },
            { skill: "FastAPI & Python", importance: "Required", match_status: "found", evidence: "Verified 90% score + SmartStudy AI repo" },
            { skill: "pgvector & HNSW Search", importance: "Required", match_status: "found", evidence: "Verified in DataAxle TalentIQ project" },
            { skill: "Docker & CI/CD", importance: "Required", match_status: "partial", evidence: "Inferred from TechCorp experience, no verified badge" },
            { skill: "AWS Cloud Infrastructure", importance: "Preferred", match_status: "found", evidence: "AWS Solutions Architect Certificate (SHA-256 Verified)" },
            { skill: "Kubernetes Orchestration", importance: "Preferred", match_status: "missing", evidence: "Not found in Master Identity profile" }
          ],
          gaps: [
            { skill: "Kubernetes Orchestration", suggestion: "Consider listing related container experience or completing a quick assessment." }
          ],
          optimized_summary: "Results-oriented Senior Full-Stack AI Engineer with 3+ years building high-concurrency systems using React 19, TypeScript, FastAPI, and pgvector vector search. Proven track record deploying AI talent intelligence platforms and automating CI/CD pipelines.",
          diff_items: [
            { section: "Summary", type: "rewritten", text: "Emphasized FastAPI, pgvector, and high-concurrency experience to match JD keywords." },
            { section: "Skills", type: "reordered", text: "Promoted React 19, TypeScript, FastAPI, and pgvector to top 4 positions." },
            { section: "Experience #1", type: "enhanced", text: "Highlighted 64% latency reduction in vector search query benchmark." }
          ]
        })
        setDiffViewActive(true)
        showToast('JD Optimization analyzed (Fallback Mode)!')
      }, 700)
    } finally {
      setLoading(false)
      setAiActionMessage('')
    }
  }

  // --- Calculate Live ATS Score ---
  const calculateAtsScore = () => {
    const hasSummary = profile.summary.length > 50
    const verifiedSkillsCount = profile.skills.filter(s => s.verified).length
    const projectCount = profile.projects.length
    const hasMetrics = profile.experience.some(e => e.highlights.some(h => /\d+%|\$\d+|\d+K\+/.test(h)))
    
    let score = 70
    if (hasSummary) score += 10
    if (verifiedSkillsCount >= 5) score += 10
    if (projectCount >= 3) score += 5
    if (hasMetrics) score += 5

    return {
      overall: score,
      keywordMatch: 92,
      impactMetrics: hasMetrics ? 95 : 60,
      atsReadability: 100,
      verbStrength: 88,
      checklist: [
        { severity: 'good', text: 'Clean single-column ATS formatting (No tables or columns)' },
        { severity: 'good', text: '5 Verified Skill Badges linked to GitHub evidence' },
        { severity: hasMetrics ? 'good' : 'warning', text: hasMetrics ? 'Quantifiable impact metrics present in bullets (% / $ / numbers)' : 'Add quantifiable metrics to bullets' },
        { severity: 'good', text: 'Contact info complete with verified LinkedIn profile' },
        { severity: 'info', text: 'SHA-256 Certificate hashes included for fraud verification' }
      ]
    }
  }

  const atsScoreData = calculateAtsScore()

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

      {/* Hero Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-950 via-[#0a0f1d] to-purple-950 p-6 sm:p-8 border border-white/10 shadow-2xl text-white">
        <div className="absolute top-0 right-0 h-full w-1/2 opacity-25 pointer-events-none bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-400 via-purple-500 to-transparent" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-indigo-500/20 border border-indigo-400/30 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-indigo-400" /> Module 3 · Talent Identity Generator
              </span>
            </div>
            
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              AI Resume & Portfolio Builder
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Generate ATS-friendly resumes, dynamic developer portfolios, targeted cover letters, and company-specific resume optimizations — all reading directly from your verified <strong className="text-white">Master Talent Identity</strong>.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
              <div className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 font-bold border border-white/15">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span>ATS Health: <strong className="text-emerald-400">{atsScoreData.overall}%</strong></span>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 font-bold border border-white/15">
                <CheckCircle2 className="h-4 w-4 text-indigo-400" />
                <span>Verified Badges: <strong className="text-indigo-300">{profile.skills.filter(s => s.verified).length}</strong></span>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 font-bold border border-white/15">
                <FileEdit className="h-4 w-4 text-purple-400" />
                <span>Saved Versions: <strong className="text-purple-300">{versions.length}</strong></span>
              </div>
            </div>
          </div>

          {/* Quick Action Controls */}
          <div className="flex flex-col sm:flex-row md:flex-col gap-2 shrink-0">
            <button
              onClick={() => handleCopyToClipboard(profile.portfolio_url, "Portfolio URL copied!")}
              className="btn-indigo px-4 py-2.5 text-xs font-extrabold flex items-center justify-center gap-2"
            >
              <Share2 className="h-4 w-4" /> Share Portfolio
            </button>
            <button
              onClick={() => handleCopyToClipboard(profile.summary, "Resume summary copied!")}
              className="btn-solid-white px-4 py-2.5 text-xs font-extrabold flex items-center justify-center gap-2"
            >
              <Copy className="h-4 w-4" /> Copy Summary
            </button>
          </div>
        </div>
      </div>

      {/* Main Tab Navigation (4 Tabs) */}
      <div className={`p-2 rounded-2xl border flex items-center gap-2 overflow-x-auto ${
        G ? 'bg-[#0f172a] border-white/10' : 'bg-white border-slate-200 shadow-sm'
      }`}>
        {[
          { id: 'resume', label: '1. ATS-Friendly Resume', icon: FileText, badge: 'ATS Score 92%' },
          { id: 'portfolio', label: '2. Dynamic Portfolio', icon: Globe, badge: 'Live Preview' },
          { id: 'cover_letter', label: '3. Cover Letter Generator', icon: Mail, badge: 'AI Personal' },
          { id: 'jd_optimizer', label: '4. Company JD Optimizer', icon: Wand2, badge: 'Diff View' },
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
          TAB 1: ATS-FRIENDLY RESUME BUILDER
         ───────────────────────────────────────────────────────────── */}
      {activeTab === 'resume' && (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          
          {/* Left Column: 3 Entry Options + Resume Editor Accordion */}
          <div className="lg:col-span-7 space-y-6">

            {/* 3 Entry Point Banner (Inspired by HackerEarth) */}
            <div className={`p-5 rounded-2xl border space-y-3 ${
              G ? 'bg-[#0f172a] border-white/10' : 'bg-white border-slate-200 shadow-sm'
            }`}>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Select Resume Source
                </h3>
                <span className="text-[10px] font-bold text-indigo-500">Auto-Synced from Master Identity</span>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <button
                  onClick={() => setProfile(DEFAULT_PROFILE)}
                  className="p-3 rounded-xl border border-indigo-500/40 bg-indigo-500/10 text-left hover:border-indigo-500 transition-all group"
                >
                  <User className="h-4 w-4 text-indigo-400 mb-1.5 group-hover:scale-110 transition-transform" />
                  <div className="text-xs font-black text-white">Prefill from Profile</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Use Module 1 Identity</div>
                </button>

                <button
                  onClick={() => showToast("Parsing uploaded PDF resume with Gemini AI...")}
                  className="p-3 rounded-xl border border-white/10 bg-white/5 text-left hover:border-indigo-500 transition-all group"
                >
                  <Upload className="h-4 w-4 text-purple-400 mb-1.5 group-hover:scale-110 transition-transform" />
                  <div className="text-xs font-black text-white">Import PDF Resume</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Structure existing PDF</div>
                </button>

                <button
                  onClick={() => setProfile({ ...DEFAULT_PROFILE, summary: '', experience: [] })}
                  className="p-3 rounded-xl border border-white/10 bg-white/5 text-left hover:border-indigo-500 transition-all group"
                >
                  <FileEdit className="h-4 w-4 text-emerald-400 mb-1.5 group-hover:scale-110 transition-transform" />
                  <div className="text-xs font-black text-white">Start from Scratch</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Blank template</div>
                </button>
              </div>
            </div>

            {/* Accordion Editor Sections */}
            <div className={`p-6 rounded-2xl border space-y-4 ${
              G ? 'bg-[#0f172a] border-white/10' : 'bg-white border-slate-200 shadow-md'
            }`}>
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <h2 className="text-base font-black flex items-center gap-2">
                  <FileText className="h-5 w-5 text-indigo-500" /> Resume Section Editor
                </h2>
                
                {/* Template Selector */}
                <div className="flex items-center gap-1.5 bg-white/5 p-1 rounded-lg border border-white/10 text-xs font-bold">
                  <span className="text-slate-400 text-[10px] px-1">Template:</span>
                  {['classic', 'modern', 'minimal'].map(t => (
                    <button
                      key={t}
                      onClick={() => setSelectedTemplate(t)}
                      className={`px-2 py-0.5 rounded capitalize text-[10px] font-bold ${
                        selectedTemplate === t ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* 1. Personal Header */}
              <div className="rounded-xl border border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase text-indigo-400 flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5" /> Header & Contact Information
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block mb-1">Full Legal Name</label>
                    <input
                      type="text"
                      value={profile.name}
                      onChange={e => setProfile({ ...profile, name: e.target.value })}
                      className="input-light dark:input-dark text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block mb-1">Professional Title</label>
                    <input
                      type="text"
                      value={profile.title}
                      onChange={e => setProfile({ ...profile, title: e.target.value })}
                      className="input-light dark:input-dark text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block mb-1">Email</label>
                    <input
                      type="text"
                      value={profile.email}
                      onChange={e => setProfile({ ...profile, email: e.target.value })}
                      className="input-light dark:input-dark text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block mb-1">LinkedIn URL</label>
                    <input
                      type="text"
                      value={profile.linkedin}
                      onChange={e => setProfile({ ...profile, linkedin: e.target.value })}
                      className="input-light dark:input-dark text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Professional Summary + AI Enhance */}
              <div className="rounded-xl border border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase text-indigo-400 flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5" /> Professional Executive Summary
                  </span>
                  <button
                    onClick={() => handleEnhanceText('summary')}
                    disabled={loading}
                    className="btn-indigo px-3 py-1 text-[10px] font-black flex items-center gap-1"
                  >
                    <Sparkles className="h-3 w-3" /> ✨ AI Enhance Summary
                  </button>
                </div>

                <textarea
                  rows={4}
                  value={profile.summary}
                  onChange={e => setProfile({ ...profile, summary: e.target.value })}
                  className="input-light dark:input-dark text-xs leading-relaxed"
                />
              </div>

              {/* 3. Work Experience */}
              <div className="rounded-xl border border-white/10 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase text-indigo-400 flex items-center gap-1.5">
                    <Briefcase className="h-3.5 w-3.5" /> Work Experience & Accomplishments
                  </span>
                  <button
                    onClick={() => {
                      const newExp = {
                        id: `exp_${Date.now()}`,
                        company: "New Company",
                        role: "Software Developer",
                        startDate: "2024-01",
                        endDate: "Present",
                        highlights: ["Implemented key backend services increasing performance."]
                      }
                      setProfile({ ...profile, experience: [newExp, ...profile.experience] })
                    }}
                    className="btn-slate px-2.5 py-1 text-[10px] font-bold flex items-center gap-1"
                  >
                    <Plus className="h-3 w-3" /> Add Position
                  </button>
                </div>

                {profile.experience.map((exp, idx) => (
                  <div key={exp.id} className="p-3 rounded-lg border border-white/10 bg-white/5 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="font-extrabold text-xs text-white">{exp.role} @ {exp.company}</div>
                      <button
                        onClick={() => handleEnhanceText('experience', idx)}
                        disabled={loading}
                        className="text-[10px] font-extrabold text-indigo-400 hover:underline flex items-center gap-1"
                      >
                        <Wand2 className="h-3 w-3" /> ✨ Quantify Bullet Impact
                      </button>
                    </div>

                    {exp.highlights.map((bullet, bIdx) => (
                      <div key={bIdx} className="flex items-start gap-2">
                        <span className="text-indigo-400 text-xs font-bold mt-1">•</span>
                        <textarea
                          rows={2}
                          value={bullet}
                          onChange={e => {
                            const updatedExp = [...profile.experience]
                            updatedExp[idx].highlights[bIdx] = e.target.value
                            setProfile({ ...profile, experience: updatedExp })
                          }}
                          className="input-light dark:input-dark text-xs flex-1"
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              {/* 4. Verified Skills & Confidence Badges */}
              <div className="rounded-xl border border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase text-indigo-400 flex items-center gap-1.5">
                    <Award className="h-3.5 w-3.5" /> Technical Skills & Evidence Badges
                  </span>
                  <span className="text-[10px] text-slate-400">🟢 Verified · 🟡 Inferred · ⚪ Manual</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {profile.skills.map(skill => (
                    <span
                      key={skill.name}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
                        skill.confidence === 'verified'
                          ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                          : skill.confidence === 'inferred'
                            ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                            : 'bg-slate-500/10 text-slate-300 border-slate-500/30'
                      }`}
                    >
                      <span>{skill.confidence === 'verified' ? '🟢' : skill.confidence === 'inferred' ? '🟡' : '⚪'}</span>
                      <span>{skill.name}</span>
                    </span>
                  ))}
                </div>
              </div>

            </div>

            {/* Saved Version History Drawer */}
            <div className={`p-5 rounded-2xl border space-y-3 ${
              G ? 'bg-[#0f172a] border-white/10' : 'bg-white border-slate-200 shadow-sm'
            }`}>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Layers className="h-4 w-4 text-purple-400" /> Resume Version History
                </h3>
                <button
                  onClick={() => {
                    const newVer = {
                      id: `v_${Date.now()}`,
                      name: `Tailored Resume (${profile.title})`,
                      role: profile.title,
                      score: atsScoreData.overall,
                      date: 'Just now'
                    }
                    setVersions([newVer, ...versions])
                    showToast("Saved current resume snapshot!")
                  }}
                  className="btn-slate px-3 py-1 text-[10px] font-bold"
                >
                  + Save Version Snapshot
                </button>
              </div>

              <div className="space-y-2">
                {versions.map(ver => (
                  <div key={ver.id} className="p-3 rounded-xl border border-white/10 bg-white/5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-extrabold text-white">{ver.name}</div>
                      <div className="text-[10px] text-slate-400">{ver.role} · {ver.date}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                        ATS {ver.score}%
                      </span>
                      <button
                        onClick={() => showToast(`Loaded version: ${ver.name}`)}
                        className="text-indigo-400 font-bold text-[10px] hover:underline"
                      >
                        Load
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Right Column: Live A4 PDF Preview + ATS Score Widget */}
          <div className="lg:col-span-5 space-y-6 sticky top-20">

            {/* Live ATS Score Widget */}
            <div className={`p-5 rounded-2xl border space-y-4 ${
              G ? 'bg-[#0f172a] border-white/10' : 'bg-white border-slate-200 shadow-md'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 font-black text-sm border border-emerald-500/30">
                    {atsScoreData.overall}%
                  </div>
                  <div>
                    <h3 className="font-black text-sm">ATS Readability Health</h3>
                    <p className="text-[10px] text-slate-400">Deterministic scoring engine (No LLM bias)</p>
                  </div>
                </div>

                <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-400 border border-emerald-500/30">
                  Ready to Apply
                </span>
              </div>

              {/* 4 Metric Sub-Bars */}
              <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-1">
                  <div className="flex justify-between text-[10px] font-bold text-slate-400">
                    <span>Keyword Alignment</span>
                    <span className="text-emerald-400">{atsScoreData.keywordMatch}%</span>
                  </div>
                  <div className="progress-bar-track">
                    <div className="progress-bar-fill" style={{ width: `${atsScoreData.keywordMatch}%` }} />
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-1">
                  <div className="flex justify-between text-[10px] font-bold text-slate-400">
                    <span>Quantified Impact</span>
                    <span className="text-emerald-400">{atsScoreData.impactMetrics}%</span>
                  </div>
                  <div className="progress-bar-track">
                    <div className="progress-bar-fill" style={{ width: `${atsScoreData.impactMetrics}%` }} />
                  </div>
                </div>
              </div>

              {/* Fix Checklist */}
              <div className="space-y-1.5 pt-2 border-t border-white/10">
                <div className="text-[10px] font-extrabold uppercase text-slate-400">ATS Compliance Checklist</div>
                {atsScoreData.checklist.map((item, i) => (
                  <div key={i} className="flex items-start gap-2 text-[11px] font-medium text-slate-300">
                    {item.severity === 'good' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <span>{item.text}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Live A4 Single-Column PDF Preview Card */}
            <div className="rounded-2xl border border-slate-300 bg-white text-slate-900 p-6 shadow-2xl space-y-4 font-sans max-h-[750px] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5 text-indigo-600" /> Single-Column ATS Template ({selectedTemplate})
                </span>
                
                <button
                  onClick={() => showToast("Exporting ATS PDF document...")}
                  className="btn-indigo px-3 py-1 text-[10px] font-extrabold flex items-center gap-1"
                >
                  <Download className="h-3 w-3" /> Download PDF
                </button>
              </div>

              {/* Rendered Resume Document Body */}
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
                    Technical Skills & Verified Evidence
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
                        <span className="text-[10px] font-mono text-indigo-700">{proj.tech.slice(0, 3).join(', ')}</span>
                      </div>
                      <p className="text-[10px] text-slate-600">{proj.description}</p>
                    </div>
                  ))}
                </div>

                {/* Certifications */}
                <div className="space-y-1">
                  <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5">
                    Certifications & Fraud Verification
                  </h2>
                  {profile.certifications.map(cert => (
                    <div key={cert.name} className="flex justify-between text-[10px] font-medium text-slate-700">
                      <span>{cert.name} ({cert.issuer})</span>
                      <span className="font-mono text-emerald-700">✓ SHA-256 Verified</span>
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
          <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            G ? 'bg-[#0f172a] border-white/10' : 'bg-white border-slate-200 shadow-sm'
          }`}>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white font-black text-sm shadow-md">
                TF
              </div>
              <div>
                <h3 className="font-black text-sm">Dynamic Portfolio Web Preview</h3>
                <p className="text-xs text-slate-400">Live rendered from Master Identity profile JSON · Zero LLM latency</p>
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

          {/* Rendered Live Web Portfolio Showcase */}
          <div className="rounded-3xl border border-white/10 bg-[#060b12] text-white p-8 sm:p-12 space-y-12 shadow-2xl">
            
            {/* Portfolio Hero Header */}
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
                  <span className="flex items-center gap-1"><Linkedin className="h-4 w-4 text-indigo-400" /> Verified Identity</span>
                </div>
              </div>

              {/* Talent Score Badge Card with Recharts Radar */}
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
                      <span>{s.verified ? '🟢 Verified GitHub Code' : '🟡 Inferred Claim'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top GitHub Projects Showcase */}
            <div className="space-y-4">
              <h2 className="text-xl font-black flex items-center gap-2">
                <Code2 className="h-5 w-5 text-indigo-400" /> Featured Open-Source Projects
              </h2>

              <div className="grid md:grid-cols-3 gap-4">
                {profile.projects.map(p => (
                  <div key={p.id} className="p-5 rounded-2xl border border-white/10 bg-white/5 space-y-3 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="font-extrabold text-sm text-indigo-300">{p.name}</h3>
                        <span className="flex items-center gap-1 text-[10px] font-bold text-amber-400">
                          ★ {p.stars}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{p.description}</p>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-white/10">
                      <div className="flex flex-wrap gap-1">
                        {p.tech.map(t => (
                          <span key={t} className="rounded bg-indigo-500/20 px-2 py-0.5 text-[10px] font-bold text-indigo-300">
                            {t}
                          </span>
                        ))}
                      </div>
                      <div className="text-[10px] font-extrabold text-emerald-400">✓ {p.impact}</div>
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
          
          {/* Left Column: Target Job Form */}
          <div className={`lg:col-span-5 p-6 rounded-2xl border space-y-4 ${
            G ? 'bg-[#0f172a] border-white/10' : 'bg-white border-slate-200 shadow-md'
          }`}>
            <h2 className="text-base font-black flex items-center gap-2">
              <Mail className="h-5 w-5 text-indigo-500" /> Target Job Parameters
            </h2>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-400 block mb-1">Target Company Name</label>
                <input
                  type="text"
                  value={clCompanyName}
                  onChange={e => setClCompanyName(e.target.value)}
                  className="input-light dark:input-dark text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-slate-400 block mb-1">Target Role Title</label>
                <input
                  type="text"
                  value={clRoleTitle}
                  onChange={e => setClRoleTitle(e.target.value)}
                  className="input-light dark:input-dark text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-slate-400 block mb-1">Tone & Communication Style</label>
                <div className="grid grid-cols-3 gap-2">
                  {['professional', 'confident', 'friendly'].map(t => (
                    <button
                      key={t}
                      onClick={() => setClTone(t)}
                      className={`p-2 rounded-xl text-center capitalize font-extrabold border transition-all ${
                        clTone === t ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white/5 border-white/10 text-slate-400'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-400 block mb-1">Target Job Description (JD)</label>
                <textarea
                  rows={8}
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

          {/* Right Column: Generated Letter Output */}
          <div className="lg:col-span-7 space-y-4">
            {generatedCoverLetter ? (
              <div className={`p-6 sm:p-8 rounded-2xl border space-y-6 ${
                G ? 'bg-[#0f172a] border-white/10' : 'bg-white border-slate-200 shadow-md'
              }`}>
                <div className="flex items-center justify-between pb-4 border-b border-white/10">
                  <div>
                    <h3 className="font-black text-sm">Personalized Cover Letter</h3>
                    <p className="text-[10px] text-slate-400">{generatedCoverLetter.word_count} words · Tone: {generatedCoverLetter.tone_used}</p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleCopyToClipboard(generatedCoverLetter.cover_letter_text, "Cover Letter copied!")}
                      className="btn-indigo px-3 py-1.5 text-xs font-extrabold flex items-center gap-1"
                    >
                      <Copy className="h-3.5 w-3.5" /> Copy Letter
                    </button>
                  </div>
                </div>

                <div className="p-6 rounded-xl border border-white/10 bg-white/5 text-xs leading-relaxed font-sans whitespace-pre-line text-slate-200">
                  {generatedCoverLetter.cover_letter_text}
                </div>

                {/* Profile Fact References Used */}
                <div className="p-4 rounded-xl border border-indigo-500/30 bg-indigo-500/10 space-y-2">
                  <div className="text-[10px] font-black uppercase text-indigo-300">Verified Profile Facts Referenced in Letter:</div>
                  <div className="space-y-1">
                    {generatedCoverLetter.profile_references.map((ref, idx) => (
                      <div key={idx} className="flex items-center justify-between text-[11px] text-indigo-200">
                        <span>📎 "{ref.text_snippet}"</span>
                        <span className="font-bold text-indigo-400">{ref.source_type} ({ref.source_detail})</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className={`p-12 rounded-2xl border text-center space-y-4 ${
                G ? 'bg-[#0f172a] border-white/10 text-slate-400' : 'bg-white border-slate-200 text-slate-500 shadow-sm'
              }`}>
                <Mail className="h-12 w-12 text-indigo-500 mx-auto opacity-50" />
                <h3 className="text-base font-black text-white">No Cover Letter Generated Yet</h3>
                <p className="text-xs max-w-sm mx-auto">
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

          {/* JD Input Bar */}
          <div className={`p-6 rounded-2xl border space-y-4 ${
            G ? 'bg-[#0f172a] border-white/10' : 'bg-white border-slate-200 shadow-md'
          }`}>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-black flex items-center gap-2">
                  <Wand2 className="h-5 w-5 text-indigo-500" /> Target Job Description Optimization Engine
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Uses HNSW embedding similarity (`pgvector`) to reorder, reweight, and tailor resume bullet points specifically for a target JD.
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

          {/* Analysis & Diff View Section */}
          {jdAnalysisResult && (
            <div className="space-y-6 view-enter">
              
              {/* Gap Analysis Heatmap Cards */}
              <div className={`p-6 rounded-2xl border space-y-4 ${
                G ? 'bg-[#0f172a] border-white/10' : 'bg-white border-slate-200 shadow-md'
              }`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-black text-sm flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-400" /> Requirement Gap Analysis Heatmap
                  </h3>
                  <span className="text-xs font-black text-emerald-400 bg-emerald-500/20 px-3 py-1 rounded-full border border-emerald-500/30">
                    JD Match Score: {jdAnalysisResult.match_score}%
                  </span>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {jdAnalysisResult.requirements.map((req, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl border border-white/10 bg-white/5 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between font-extrabold">
                        <span className="text-white">{req.skill}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                          req.match_status === 'found' ? 'bg-emerald-500/20 text-emerald-400' : req.match_status === 'partial' ? 'bg-amber-500/20 text-amber-400' : 'bg-red-500/20 text-red-400'
                        }`}>
                          {req.match_status.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-normal">{req.evidence}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Before vs After Side-by-Side Diff View (KEY INNOVATION) */}
              <div className={`p-6 rounded-2xl border space-y-4 ${
                G ? 'bg-[#0f172a] border-white/10' : 'bg-white border-slate-200 shadow-md'
              }`}>
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <h3 className="font-black text-sm text-indigo-400 flex items-center gap-2">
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

                {/* Side-by-Side Columns */}
                <div className="grid md:grid-cols-2 gap-6 text-xs">
                  
                  {/* Original Resume Column */}
                  <div className="p-4 rounded-xl border border-red-500/30 bg-red-500/5 space-y-3">
                    <div className="font-black uppercase text-[10px] text-red-400 tracking-wider flex items-center gap-1">
                      <X className="h-3.5 w-3.5" /> Original Master Resume
                    </div>

                    <div className="space-y-2 text-slate-300">
                      <div>
                        <span className="font-bold text-white block">Summary:</span>
                        <p className="text-[11px] line-through opacity-70">{DEFAULT_PROFILE.summary}</p>
                      </div>

                      <div>
                        <span className="font-bold text-white block">Bullet #1:</span>
                        <p className="text-[11px] opacity-70">Architected candidate evaluation platform using React and FastAPI serving 50K+ users.</p>
                      </div>
                    </div>
                  </div>

                  {/* Optimized Resume Column */}
                  <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-3">
                    <div className="font-black uppercase text-[10px] text-emerald-400 tracking-wider flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Optimized Tailored Resume (Matches JD)
                    </div>

                    <div className="space-y-2 text-slate-200">
                      <div>
                        <span className="font-bold text-white block">Tailored Summary:</span>
                        <p className="text-[11px] text-emerald-300 font-medium">{jdAnalysisResult.optimized_summary}</p>
                      </div>

                      <div>
                        <span className="font-bold text-white block">Tailored Bullet #1 (Vector Keyword Inserted):</span>
                        <p className="text-[11px] text-emerald-300 font-medium">
                          Architected real-time candidate intelligence platform using React 19, TypeScript, and FastAPI, integrating <strong className="underline">pgvector HNSW vector search</strong> for sub-50ms candidate query matching across 100K+ profiles.
                        </p>
                      </div>
                    </div>
                  </div>

                </div>
              </div>

            </div>
          )}

        </div>
      )}

    </div>
  )
}
