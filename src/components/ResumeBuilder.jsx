import { useState, useRef } from 'react'
import {
  FileText, Sparkles, CheckCircle2, AlertTriangle, Download, Share2,
  Copy, RefreshCw, Upload, Plus, Trash2, ChevronDown, ChevronRight,
  Eye, Wand2, ShieldCheck, Github, Linkedin, ExternalLink, Code2,
  Award, FileCheck, Layers, ArrowRight, Zap, Check, X,
  Briefcase, GraduationCap, Globe, Mail, Phone, MapPin, User, FileEdit,
  History, Sliders, Star, Save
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

  // File upload ref
  const fileInputRef = useRef(null)

  // Version History — stores snapshots of the profile
  const [versions, setVersions] = useState([
    {
      id: 'v1',
      name: 'Version 1 — Master Resume',
      role: 'Full Stack Engineer',
      score: '95/100',
      status: 'Very Strong',
      date: 'Initial',
      snapshot: JSON.parse(JSON.stringify(DEFAULT_PROFILE))
    }
  ])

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

  // ──────────────────── Download Resume as PDF ────────────────────
  const handleDownloadPDF = () => {
    const printContent = document.getElementById('resume-print-content');
    if (!printContent) return;

    const printWindow = window.open('', '_blank', 'width=800,height=900');
    if (!printWindow) {
      showToast("⚠️ Pop-up blocked! Please allow pop-ups to print/download PDF.");
      return;
    }
    
    printWindow.document.write(`
      <html>
        <head>
          <title>${profile.name} - Resume</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700;900&display=swap" rel="stylesheet">
          <style>
            body {
              font-family: 'Inter', sans-serif;
              padding: 40px;
            }
            @media print {
              body {
                padding: 0;
              }
              @page {
                size: A4;
                margin: 20mm;
              }
            }
          </style>
        </head>
        <body class="bg-white text-slate-900">
          <div class="max-w-[750px] mx-auto space-y-4">
            ${printContent.innerHTML}
          </div>
          <script>
            // Let Tailwind style compile, then trigger print
            setTimeout(() => {
              window.print();
              window.close();
            }, 600);
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  }

  const handleCopyToClipboard = (text, label = "Copied to clipboard!") => {
    navigator.clipboard.writeText(text)
    showToast(label)
  }

  // ──────────────────── Create Resume from profile ────────────────────
  const handleCreateResume = () => {
    // Reset to default profile and open all editor sections
    setProfile(JSON.parse(JSON.stringify(DEFAULT_PROFILE)))
    setOpenSections({
      personal: true,
      summary: true,
      experience: true,
      projects: true,
      skills: true,
      education: true
    })
    setActiveTab('resume')
    showToast("New resume created from Master Identity profile!")
  }

  // ──────────────────── Import Resume (PDF/TXT upload) ────────────────────
  const handleImportResume = () => {
    // Trigger the hidden file input
    if (fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  const handleFileSelected = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    setLoading(true)
    setAiActionMessage(`Parsing "${file.name}" with Groq AI...`)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const res = await fetch('http://localhost:8000/api/resume/parse-pdf', {
        method: 'POST',
        body: formData
      })

      if (res.ok) {
        const data = await res.json()
        if (data.success && data.profile) {
          const parsed = data.profile
          // Merge parsed data into profile, preserving structure
          setProfile(prev => ({
            ...prev,
            name: parsed.name || prev.name,
            title: parsed.title || prev.title,
            email: parsed.email || prev.email,
            phone: parsed.phone || prev.phone,
            location: parsed.location || prev.location,
            summary: parsed.summary || prev.summary,
            skills: (parsed.skills && parsed.skills.length > 0)
              ? parsed.skills.map((s, i) => ({
                  name: s.name || s,
                  level: s.level || 70,
                  status: s.status || 'suggested'
                }))
              : prev.skills,
            experience: (parsed.experience && parsed.experience.length > 0)
              ? parsed.experience.map((exp, i) => ({
                  id: exp.id || `imp_exp_${i}`,
                  company: exp.company || '',
                  role: exp.role || '',
                  startDate: exp.startDate || exp.start_date || '',
                  endDate: exp.endDate || exp.end_date || '',
                  techStack: exp.techStack || exp.tech_stack || '',
                  highlights: exp.highlights || []
                }))
              : prev.experience,
            projects: (parsed.projects && parsed.projects.length > 0)
              ? parsed.projects.map((p, i) => ({
                  id: p.id || `imp_proj_${i}`,
                  name: p.name || '',
                  description: p.description || '',
                  tech: p.tech || [],
                  stars: p.stars || 0,
                  impact: p.impact || ''
                }))
              : prev.projects,
            education: (parsed.education && parsed.education.length > 0)
              ? parsed.education
              : prev.education,
            certifications: (parsed.certifications && parsed.certifications.length > 0)
              ? parsed.certifications
              : prev.certifications
          }))
          setOpenSections({
            personal: true, summary: true, experience: true,
            projects: true, skills: true, education: true
          })
          setActiveTab('resume')
          showToast(`✅ Resume imported from "${file.name}"!`)
        } else {
          showToast(`⚠️ ${data.error || 'Could not parse file'}`)
        }
      } else {
        showToast('⚠️ Upload failed — check backend connection')
      }
    } catch (err) {
      showToast('⚠️ Upload error — is the backend running?')
    } finally {
      setLoading(false)
      setAiActionMessage('')
      // Reset file input so same file can be re-selected
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  // ──────────────────── Save Version Snapshot ────────────────────
  const handleSaveVersion = (label = null) => {
    const versionNum = versions.length + 1
    const newVersion = {
      id: `v${Date.now()}`,
      name: label || `Version ${versionNum} — ${profile.title}`,
      role: profile.title,
      score: '—',
      status: 'Saved',
      date: new Date().toLocaleString(),
      snapshot: JSON.parse(JSON.stringify(profile))
    }
    setVersions(prev => [newVersion, ...prev])
    showToast(`✅ Version "${newVersion.name}" saved!`)
  }

  // ──────────────────── Load Version ────────────────────
  const handleLoadVersion = (ver) => {
    if (ver.snapshot) {
      setProfile(JSON.parse(JSON.stringify(ver.snapshot)))
      setVersionDrawerOpen(false)
      showToast(`✅ Loaded: ${ver.name}`)
    } else {
      showToast('⚠️ No snapshot data for this version')
    }
  }

  // ──────────────────── AI Enhance API call ────────────────────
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
        const enhancedText = data.enhanced_text || targetText
        if (targetType === 'summary') {
          setProfile(prev => ({ ...prev, summary: enhancedText }))
        } else if (targetType === 'bullet') {
          setProfile(prev => {
            const updatedExp = [...prev.experience]
            updatedExp[expIdx] = { ...updatedExp[expIdx], highlights: [...updatedExp[expIdx].highlights] }
            updatedExp[expIdx].highlights[bulletIdx] = enhancedText
            return { ...prev, experience: updatedExp }
          })
        }
        showToast(`${promptObj.label} applied!`)
      } else {
        throw new Error('API request failed')
      }
    } catch (err) {
      // Client-side fallback: just show a toast, don't modify the text with tags
      showToast(`⚠️ AI service unavailable — try again or check backend`)
    } finally {
      setLoading(false)
      setAiActionMessage('')
    }
  }

  // ──────────────────── Generate Cover Letter ────────────────────
  const handleGenerateCoverLetter = async () => {
    setLoading(true)
    setAiActionMessage('Groq Agent drafting personalized cover letter...')

    try {
      const res = await fetch('http://localhost:8000/api/cover-letter/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: clCompanyName,
          role_title: clRoleTitle,
          job_description: clJobDescription,
          tone: clTone,
          highlight_points: [
            profile.projects?.[0]?.name || "Key Project",
            profile.skills?.slice(0, 3).map(s => s.name).join(', ') || "Core Skills",
            profile.experience?.[0]?.company || "Work Experience"
          ]
        })
      })

      if (res.ok) {
        const data = await res.json()
        setGeneratedCoverLetter(data)
        showToast('✅ Cover letter generated!')
      } else {
        throw new Error('API failed')
      }
    } catch (err) {
      showToast('⚠️ Cover letter generation failed — check backend')
    } finally {
      setLoading(false)
      setAiActionMessage('')
    }
  }

  // ──────────────────── Analyze JD & Optimize Resume ────────────────────
  const handleAnalyzeJD = async () => {
    setLoading(true)
    setAiActionMessage('Analyzing JD requirements and matching against your profile...')

    try {
      const res = await fetch('http://localhost:8000/api/jd/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_description: jdInput })
      })

      if (res.ok) {
        const data = await res.json()
        setJdAnalysisResult(data)
        showToast('✅ JD Analysis complete!')
      } else {
        throw new Error('API error')
      }
    } catch (err) {
      showToast('⚠️ JD Analysis failed — check backend')
    } finally {
      setLoading(false)
      setAiActionMessage('')
    }
  }

  // ──────────────────── Apply JD Optimization to Resume ────────────────────
  const handleApplyOptimization = () => {
    if (jdAnalysisResult?.optimized_summary) {
      // Save current version before applying
      handleSaveVersion('Pre-Optimization Backup')
      // Apply the optimized summary
      setProfile(prev => ({ ...prev, summary: jdAnalysisResult.optimized_summary }))
      setActiveTab('resume')
      showToast('✅ JD-optimized summary applied to your resume!')
    } else {
      showToast('⚠️ No optimization data to apply')
    }
  }

  // ──────────────────── Share Portfolio URL ────────────────────
  const handleSharePortfolio = () => {
    // Generate the direct rendered HTML preview URL from local backend
    const portfolioUrl = `http://localhost:8000/api/portfolio/${profile.id || 'usr_jc_001'}/view`
    navigator.clipboard.writeText(portfolioUrl)
    showToast('✅ Portfolio URL copied! Paste in your browser to view the live website.')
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

      {/* Hidden File Input for Import Resume */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.txt,.doc,.docx"
        className="hidden"
        onChange={handleFileSelected}
      />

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
              onClick={handleCreateResume}
              className="btn-indigo px-5 py-2.5 text-xs font-extrabold flex items-center gap-2"
            >
              <Plus className="h-4 w-4" /> Create Resume
            </button>

            <button
              onClick={handleImportResume}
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
          { id: 'jd_optimizer', label: '4. Company-Specific Resume Optimization', icon: Wand2 },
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
                <button
                  onClick={() => handleSaveVersion()}
                  className="btn-slate px-3 py-1 text-[10px] font-bold flex items-center gap-1"
                >
                  <Save className="h-3 w-3" /> Save Version
                </button>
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
                                u[expIdx] = { ...u[expIdx], company: e.target.value }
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
                                u[expIdx] = { ...u[expIdx], role: e.target.value }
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
                                u[expIdx] = { ...u[expIdx], startDate: parts[0] ? parts[0].trim() : '', endDate: parts[1] ? parts[1].trim() : '' }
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
                                u[expIdx] = { ...u[expIdx], techStack: e.target.value }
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
                                u[expIdx] = { ...u[expIdx], highlights: [...u[expIdx].highlights, "Built new features improving overall performance."] }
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
                                    u[expIdx] = { ...u[expIdx], highlights: [...u[expIdx].highlights] }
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
                  <Eye className="h-3.5 w-3.5 text-indigo-600" /> ATS Preview
                </span>
                
                <button
                  onClick={handleDownloadPDF}
                  className="btn-indigo px-3 py-1 text-[10px] font-extrabold flex items-center gap-1"
                >
                  <Download className="h-3 w-3" /> Download PDF
                </button>
              </div>

              {/* Clean Single-Column Resume Document Body */}
              <div id="resume-print-content" className="space-y-4 text-left">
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
                onClick={handleSharePortfolio}
                className="btn-indigo px-4 py-2 text-xs font-extrabold flex items-center gap-1.5"
              >
              <Share2 className="h-3.5 w-3.5" /> Share Portfolio URL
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
                      <span>{s.status === 'verified' ? '🟢 Verified GitHub Code' : s.status === 'suggested' ? '🔵 Suggested Skill' : '⚪ Not Verified'}</span>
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

                {generatedCoverLetter.profile_references && generatedCoverLetter.profile_references.length > 0 && (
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
                )}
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
                  <Wand2 className="h-5 w-5 text-indigo-500" /> Company-Specific Resume Optimization
                </h2>
                <p className={`text-xs ${textMuted} mt-0.5`}>
                  Paste a job description below to analyze skill gaps, get a tailored summary, and see before/after optimizations.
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
              <Sparkles className="h-4 w-4" /> Analyze JD Requirements & Generate Optimization
            </button>
          </div>

          {jdAnalysisResult && (
            <div className="space-y-6 view-enter">
              
              {/* Requirement Gap Analysis */}
              <div className={`p-6 rounded-2xl border space-y-4 ${cardBg}`}>
                <div className="flex items-center justify-between">
                  <h3 className={`font-black text-sm flex items-center gap-2 ${textTitle}`}>
                    <ShieldCheck className="h-4 w-4 text-emerald-500" /> Requirement Gap Analysis
                  </h3>
                  <span className="text-xs font-black text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                    JD Match Score: {jdAnalysisResult.match_score}%
                  </span>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(jdAnalysisResult.requirements || []).map((req, idx) => {
                    const statusColor = req.match_status === 'found'
                      ? { bg: 'bg-emerald-100 text-emerald-800', bar: 'bg-emerald-500', barBg: 'bg-emerald-100' }
                      : req.match_status === 'partial'
                        ? { bg: 'bg-amber-100 text-amber-800', bar: 'bg-amber-500', barBg: 'bg-amber-100' }
                        : { bg: 'bg-rose-100 text-rose-800', bar: 'bg-rose-500', barBg: 'bg-rose-100' }
                    const matchPercent = req.match_status === 'found' ? 100 : req.match_status === 'partial' ? 50 : 0
                    
                    return (
                      <div key={idx} className={`p-3.5 rounded-xl border ${innerCard} space-y-2 text-xs`}>
                        <div className="flex items-center justify-between font-extrabold">
                          <span className={textTitle}>{req.skill}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${statusColor.bg}`}>
                            {(req.match_status || 'unknown').toUpperCase()}
                          </span>
                        </div>
                        {/* Visual heatmap bar */}
                        <div className={`h-2 rounded-full ${statusColor.barBg} overflow-hidden`}>
                          <div className={`h-full rounded-full ${statusColor.bar} transition-all`} style={{ width: `${matchPercent}%` }} />
                        </div>
                        <p className={`text-[10px] ${textSub} leading-normal`}>{req.evidence}</p>
                        <div className={`text-[10px] font-semibold ${textMuted}`}>
                          Importance: {req.importance}
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Gaps & Suggestions */}
                {jdAnalysisResult.gaps && jdAnalysisResult.gaps.length > 0 && (
                  <div className="space-y-2 pt-3">
                    <div className="text-xs font-black uppercase text-amber-600 flex items-center gap-1">
                      <AlertTriangle className="h-3.5 w-3.5" /> Skill Gaps & Recommendations
                    </div>
                    {jdAnalysisResult.gaps.map((gap, i) => (
                      <div key={i} className={`p-3 rounded-xl ${G ? 'bg-amber-500/10 border border-amber-500/20 text-amber-200' : 'bg-amber-50 border border-amber-200 text-amber-900'} text-xs`}>
                        <span className="font-bold">{gap.skill}:</span> {gap.suggestion}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Before vs After Diff View */}
              <div className={`p-6 rounded-2xl border space-y-4 ${cardBg}`}>
                <div className={`flex items-center justify-between pb-3 border-b ${G ? 'border-white/10' : 'border-slate-200'}`}>
                  <h3 className="font-black text-sm text-indigo-600 flex items-center gap-2">
                    <Layers className="h-4 w-4" /> Before vs After — Tailored Summary
                  </h3>
                  
                  <button
                    onClick={handleApplyOptimization}
                    className="btn-indigo px-4 py-2 text-xs font-black flex items-center gap-1.5"
                  >
                    <Check className="h-4 w-4" /> Apply Optimization to Resume
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-6 text-xs">
                  <div className={`p-4 rounded-xl border ${G ? 'border-red-500/30 bg-red-500/5 text-slate-300' : 'border-rose-200 bg-rose-50 text-rose-950'} space-y-3`}>
                    <div className="font-black uppercase text-[10px] text-rose-600 tracking-wider flex items-center gap-1">
                      <X className="h-3.5 w-3.5" /> Current Resume Summary
                    </div>

                    <div className="space-y-2">
                      <p className="text-[11px] leading-relaxed opacity-80">{profile.summary}</p>
                    </div>
                  </div>

                  <div className={`p-4 rounded-xl border ${G ? 'border-emerald-500/30 bg-emerald-500/5 text-slate-200' : 'border-emerald-200 bg-emerald-50 text-emerald-950'} space-y-3`}>
                    <div className="font-black uppercase text-[10px] text-emerald-600 tracking-wider flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> JD-Optimized Summary
                    </div>

                    <div className="space-y-2">
                      <p className="text-[11px] leading-relaxed font-medium">{jdAnalysisResult.optimized_summary || 'No optimized summary generated.'}</p>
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
                <div key={i} className={`p-3 rounded-xl ${G ? 'bg-amber-500/10 border border-amber-500/20 text-amber-200' : 'bg-amber-50 border border-amber-200 text-amber-900'} text-xs flex items-start gap-2`}>
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>

            {/* Suggestions */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">Recommended Improvements</div>
              {atsInsights.suggestions.map((sug, i) => (
                <div key={i} className={`p-3 rounded-xl ${G ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-200' : 'bg-indigo-50 border border-indigo-200 text-indigo-900'} text-xs font-medium`}>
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
                      onClick={() => handleLoadVersion(ver)}
                      className="btn-indigo flex-1 py-1.5 text-xs font-bold"
                    >
                      Load Version
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
