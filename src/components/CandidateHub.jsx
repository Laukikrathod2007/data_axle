import { useState, useRef } from 'react'
import {
  Upload, CheckCircle2, Phone, Linkedin, FileText, Briefcase,
  X, Sparkles, ShieldCheck, Star, ChevronRight, ChevronDown, User,
  Github, ExternalLink, Code2, Award, Zap, Download, Layers, Compass, ArrowRight, Share2, MapPin, File, Check, RefreshCw
} from 'lucide-react'

export default function CandidateHub({ darkMode, onEnter, activeTab = 'profile' }) {
  const [currentTab, setCurrentTab] = useState('resume') // resume, location, availability, preferences, communications, account
  const [viewMode, setViewMode] = useState(activeTab) // 'home' or 'profile'

  // Form States (Matching Image 1)
  const [legalName, setLegalName] = useState('James Clear')
  const [email, setEmail] = useState('jamesckear226@gmail.com')
  const [phone, setPhone] = useState('+1 987 654 3210')
  const [linkedinUrl, setLinkedinUrl] = useState('https://www.linkedin.com/in/james-clear-dev')
  
  // Real-Time Resume File Upload State
  const [resumeData, setResumeData] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [linkedInConnected, setLinkedInConnected] = useState(true)
  const fileInputRef = useRef(null)

  const G = darkMode

  // Handle Real-Time Resume Upload
  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    setTimeout(() => {
      setUploading(false)
      const fakeHash = 'a7f3b2c8d9e1f4a6b5c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8'
      setResumeData({
        name: file.name,
        size: (file.size / 1024).toFixed(1) + ' KB',
        type: file.type || 'PDF Document',
        uploadedAt: 'Just now',
        hash: fakeHash,
        skillsExtracted: ['React 19', 'TypeScript', 'Node.js', 'Python FastAPI', 'PyTorch']
      })
    }, 800)
  }

  // ── HOME VIEW (Matching Image 3) ──
  if (viewMode === 'home') {
    return (
      <div className="view-enter space-y-6">
        {/* Banner Hello, James! */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-950 via-[#0a0f1d] to-purple-950 p-8 border border-white/10 shadow-2xl text-white">
          <div className="absolute top-0 right-0 h-full w-1/2 opacity-30 pointer-events-none bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-500 via-indigo-500 to-transparent" />
          
          <div className="relative z-10 space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-white font-black text-xl border border-white/20 shadow-md">
                JC
              </div>
              <div>
                <h1 className="text-3xl font-black">Hello, {legalName.split(' ')[0]}!</h1>
                <p className="text-xs text-slate-300">Welcome to your TalentForge Applicant Portal.</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
                <Briefcase className="h-3.5 w-3.5" /> Role missing <button onClick={() => setViewMode('profile')} className="ml-1 underline">Add role</button>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/40 bg-indigo-500/10 px-3 py-1 text-xs font-bold text-indigo-300">
                <MapPin className="h-3.5 w-3.5" /> Location missing <button onClick={() => setViewMode('profile')} className="ml-1 underline">Add location</button>
              </span>
            </div>

            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed pt-1">
              Welcome to the Talent Portal—your gateway to exciting careers in tech, AI, and beyond. No matter your background or experience, we help you find roles that align with your unique skills and aspirations.
            </p>
          </div>
        </div>

        {/* Action Cards (Matching Image 3) */}
        <div className="space-y-4">
          <div className={`p-6 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
            G ? 'bg-[#0f172a] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-md'
          }`}>
            <span className="text-xs font-medium text-slate-500">You can find all the available jobs at the Jobs tab</span>
            <button
              onClick={() => onEnter && onEnter('mercor')}
              className="btn-indigo px-5 py-3 text-xs font-extrabold shrink-0"
            >
              Explore the Jobs tab ↗
            </button>
          </div>

          <div className={`p-6 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all bg-gradient-to-r from-indigo-500/10 via-purple-500/5 to-transparent ${
            G ? 'border-indigo-500/25 text-white' : 'border-indigo-100 text-slate-900 shadow-md'
          }`}>
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400 shrink-0">
                <Sparkles className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-black text-sm">AI Career Guidance System</h3>
                <p className="text-xs text-slate-500">Benchmark your verified skills, discover certifications, analyze salary projections, and view your step-by-step career path.</p>
              </div>
            </div>
            <button
              onClick={() => onEnter && onEnter('career')}
              className="btn-indigo px-5 py-3 text-xs font-extrabold shrink-0"
            >
              Open Career Guidance AI →
            </button>
          </div>

          <div className={`p-6 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
            G ? 'bg-[#0f172a] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-md'
          }`}>
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/20 text-blue-400 shrink-0">
                <Share2 className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-black text-sm">Share exciting jobs with your network!</h3>
                <p className="text-xs text-slate-500">Know someone who would be a great fit? Share job opportunities directly.</p>
              </div>
            </div>
            <button
              onClick={() => onEnter && onEnter('mercor')}
              className="btn-solid-white px-5 py-3 text-xs font-extrabold shrink-0"
            >
              Explore open jobs now
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── PROFILE VIEW (Matching Image 1) ──
  return (
    <div className="view-enter space-y-6">

      {/* Top Stepper Header (Matching Image 1) */}
      <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 transition-all ${
        G ? 'bg-[#0f172a] text-white border-white/10' : 'bg-white text-slate-900 border-slate-200 shadow-sm'
      }`}>
        <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
          <span className="text-slate-500">Get Instant work offers ⓘ</span>
        </div>

        <div className="flex items-center gap-3 text-xs font-bold">
          <span className="flex items-center gap-1.5 text-indigo-600">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white text-[10px]">1</span>
            Resume
          </span>
          <span className="text-slate-400">—</span>
          <span className="flex items-center gap-1.5 text-slate-400">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-slate-600 text-[10px]">2</span>
            Location
          </span>
          <span className="text-slate-400">—</span>
          <span className="flex items-center gap-1.5 text-slate-400">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-slate-600 text-[10px]">3</span>
            Assessment
          </span>
        </div>

        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".pdf,.docx,.doc"
          className="hidden"
        />

        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="btn-indigo px-4 py-2 text-xs font-extrabold flex items-center gap-2"
        >
          {uploading ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
          {uploading ? 'Uploading...' : 'Upload resume'}
        </button>
      </div>

      {/* Profile Section Header & Sub-Tabs */}
      <div className={`p-6 sm:p-8 rounded-2xl border space-y-6 transition-all ${
        G ? 'bg-[#0f172a] text-white border-white/10 shadow-xl' : 'bg-white text-slate-900 border-slate-200 shadow-md'
      }`}>
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-black">Profile</h1>
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode('home')}
              className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100"
            >
              ← Portal Home
            </button>
          </div>
        </div>

        {/* Horizontal Navigation Tabs (Matching Image 1) */}
        <div className="flex border-b border-slate-200 overflow-x-auto gap-6 text-xs font-bold">
          {[
            { id: 'resume', label: 'Resume' },
            { id: 'location', label: 'Location & work authorization' },
            { id: 'availability', label: 'Availability' },
            { id: 'preferences', label: 'Work preferences' },
            { id: 'communications', label: 'Communications' },
            { id: 'account', label: 'Account' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setCurrentTab(tab.id)}
              className={`pb-3 transition-all whitespace-nowrap border-b-2 ${
                currentTab === tab.id
                  ? 'border-indigo-600 text-indigo-600 font-black'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content: Resume & Form Fields (Matching Image 1) */}
        {currentTab === 'resume' && (
          <div className="grid gap-8 lg:grid-cols-12 items-start pt-2 view-enter">
            {/* Left side description */}
            <div className="lg:col-span-4 space-y-4">
              <div>
                <h3 className="text-base font-extrabold">Resume</h3>
                <p className="text-xs text-slate-500 leading-relaxed mt-1">
                  This will be shown to companies to find you opportunities.
                </p>
              </div>

              {/* Real-time Resume Card if uploaded */}
              {resumeData && (
                <div className="p-4 rounded-2xl border border-emerald-300 bg-emerald-50 text-emerald-900 space-y-2 view-enter">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-xs flex items-center gap-1.5">
                      <File className="h-4 w-4 text-emerald-600" /> {resumeData.name}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-700">{resumeData.size}</span>
                  </div>
                  <div className="text-[10px] text-emerald-700 font-mono break-all">
                    SHA-256: {resumeData.hash.slice(0, 24)}...
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {resumeData.skillsExtracted.map(s => (
                      <span key={s} className="rounded bg-emerald-200/60 px-1.5 py-0.5 text-[9px] font-bold text-emerald-900">
                        ✓ {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right side form fields (Matching Image 1) */}
            <div className="lg:col-span-8 space-y-5">
              <div>
                <label className="font-extrabold text-xs text-slate-500 block mb-1.5">Full legal name *</label>
                <input
                  type="text"
                  value={legalName}
                  onChange={e => setLegalName(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 text-xs font-medium outline-none focus:border-indigo-600"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="font-extrabold text-xs text-slate-500 block mb-1.5">Email ⓘ</label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 text-xs font-medium outline-none focus:border-indigo-600"
                  />
                </div>

                <div>
                  <label className="font-extrabold text-xs text-slate-500 block mb-1.5">Phone ⚠️</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 text-xs font-medium outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div>
                <label className="font-extrabold text-xs text-slate-500 block mb-1.5">LinkedIn URL *</label>
                <input
                  type="text"
                  value={linkedinUrl}
                  onChange={e => setLinkedinUrl(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 text-xs font-medium outline-none focus:border-indigo-600"
                />
                <p className="text-[11px] text-slate-500 mt-1">We use this public profile URL for your application.</p>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setLinkedInConnected(true)}
                  className={`px-5 py-3 text-xs font-extrabold rounded-xl transition-all ${
                    linkedInConnected
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'btn-solid-white'
                  }`}
                >
                  {linkedInConnected ? '✓ Connect LinkedIn (Verified)' : 'Connect LinkedIn'}
                </button>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Verified LinkedIn profiles have 6x higher chances for getting an offer.
                </p>
              </div>
            </div>
          </div>
        )}

        {currentTab !== 'resume' && (
          <div className="py-8 text-center text-xs text-slate-500 font-medium view-enter">
            {currentTab.toUpperCase()} settings are configured and up to date.
          </div>
        )}
      </div>
    </div>
  )
}
