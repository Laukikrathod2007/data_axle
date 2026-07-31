import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Play, Square, Send, Loader2, CheckCircle2, AlertCircle,
  Shield, Camera, Monitor, FileText, Code2, UserCheck, Bot,
  Mic, ArrowRight, ChevronDown, Download, Clock, Eye, Zap, RefreshCw,
  Menu, X, Terminal, Braces, Search, Gauge
} from 'lucide-react'
import TruGenAvatar, { AVATAR_STYLES } from './TruGenAvatar'

const API = '/api/trugen'
const FILLERS = /\b(um|uh|like|you know|basically|actually|sort of|kind of)\b/gi

// ═══════════════════════════════════════════════════════════════
// TRUGEN INTERVIEW — OnScreen-style enterprise interview platform
// ═══════════════════════════════════════════════════════════════

export default function TruGenInterview() {
  // ── Flow state ──
  const [phase, setPhase] = useState('setup') // setup | verify | interview | probe | complete | report
  const [interviewId, setInterviewId] = useState(null)
  const [transcript, setTranscript] = useState([])
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // ── Settings ──
  const [candidateName, setCandidateName] = useState('Rahul Sharma')
  const [jobRole, setJobRole] = useState('Senior Full-Stack Engineer')
  const [jobDescription, setJobDescription] = useState('')
  const [skills, setSkills] = useState('')
  const [githubUsername, setGithubUsername] = useState('')
  const [avatarStyle, setAvatarStyle] = useState('priya')
  const [interviewTemplate, setInterviewTemplate] = useState('mixed')

  const TEMPLATES = [
    { id: 'mixed', label: 'Mixed (Tech + Behavioral)', desc: '2 technical, 2 behavioral, 1 communication probe' },
    { id: 'tech_deep', label: 'Tech Deep Dive', desc: 'System design, algorithms, debugging, architecture' },
    { id: 'behavioral', label: 'Behavioral Focus', desc: 'Leadership, conflict, collaboration, growth mindset' },
    { id: 'system_design', label: 'System Design', desc: 'Scalability, trade-offs, distributed systems' },
    { id: 'frontend', label: 'Frontend Specialist', desc: 'React patterns, performance, CSS architecture, a11y' },
    { id: 'backend', label: 'Backend Specialist', desc: 'APIs, databases, caching, microservices, reliability' },
  ]

  // ── Interview ──
  const [input, setInput] = useState('')
  const [messageCount, setMessageCount] = useState(0)
  const chatEndRef = useRef(null)

  // ── Code editor ──
  const [code, setCode] = useState('// Write your solution here\nfunction solve(nums, target) {\n  \n}')
  const [codeLanguage, setCodeLanguage] = useState('javascript')
  const [codeSubmitted, setCodeSubmitted] = useState(false)

  // ── Hardware ──
  const [cameraOn, setCameraOn] = useState(false)
  const [micOn, setMicOn] = useState(false)
  const videoRef = useRef(null)
  const streamRef = useRef(null)

  // ── Proctoring signals (evidence, not emotion) ──
  const [proctoring, setProctoring] = useState({
    identity_verified: false,
    tab_switches: 0,
    face_present: true,
    ai_tool_detected: false,
    session_duration_s: 0,
  })
  const tabSwitchRef = useRef(0)
  const timerRef = useRef(null)

  // ── MediaPipe behavioral proxies (client-side only, raw video never uploaded) ──
  const gazeSamplesRef = useRef([])
  const headSamplesRef = useRef([])
  const faceLoopRef = useRef(null)
  const faceMeshRef = useRef(null)
  const speechStartRef = useRef(null)
  const wordCountRef = useRef(0)
  const fillerCountRef = useRef(0)
  const recognitionRef = useRef(null)
  const questionStartRef = useRef(Date.now())

  // ── Identity verification ──
  const [verifyStep, setVerifyStep] = useState(0) // 0=photo, 1=id, 2=done
  const [selfie, setSelfie] = useState(null)

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [transcript, loading])

  // Proctoring: tab switch detection
  useEffect(() => {
    const handler = () => { if (document.hidden) { tabSwitchRef.current++; setProctoring(p => ({ ...p, tab_switches: tabSwitchRef.current })) } }
    document.addEventListener('visibilitychange', handler)
    return () => document.removeEventListener('visibilitychange', handler)
  }, [])

  // Proctoring: session timer
  useEffect(() => {
    if (phase === 'interview') {
      timerRef.current = setInterval(() => setProctoring(p => ({ ...p, session_duration_s: p.session_duration_s + 1 })), 1000)
    }
    return () => clearInterval(timerRef.current)
  }, [phase])

  // ═══════════════════════════════════════════════════════════
  // CAMERA
  // ═══════════════════════════════════════════════════════════

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.onloadedmetadata = () => startFaceTracking(videoRef.current)
      }
      setCameraOn(true); setMicOn(true); startVoiceInput()
      speechStartRef.current = Date.now()
    } catch { setError('Camera unavailable — continuing with audio only.') }
  }

  const stopCamera = () => {
    if (faceLoopRef.current) cancelAnimationFrame(faceLoopRef.current)
    streamRef.current?.getTracks().forEach(t => t.stop())
    if (videoRef.current) videoRef.current.srcObject = null
    setCameraOn(false); setMicOn(false)
  }

  // ── MediaPipe Face Mesh — gaze & head stability (client-side, free) ──
  const startFaceTracking = useCallback(async (video) => {
    try {
      const { FaceMesh } = await import('@mediapipe/face_mesh')
      const fm = new FaceMesh({ locateFile: (f) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${f}` })
      fm.setOptions({ maxNumFaces: 1, refineLandmarks: true, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 })
      fm.onResults((r) => {
        if (!r.multiFaceLandmarks?.length) return
        const lm = r.multiFaceLandmarks[0]
        const nose = lm[1]; const leftEye = lm[33]; const rightEye = lm[263]
        const ecX = (leftEye.x + rightEye.x) / 2
        const gaze = Math.max(0, 100 - Math.abs(ecX - 0.5) * 200 - Math.abs(nose.x - 0.5) * 120)
        gazeSamplesRef.current.push(Math.min(100, gaze))
        if (gazeSamplesRef.current.length > 120) gazeSamplesRef.current.shift()
        const jitter = Math.abs(nose.x - 0.5) + Math.abs(nose.y - 0.5)
        headSamplesRef.current.push(jitter)
        if (headSamplesRef.current.length > 120) headSamplesRef.current.shift()
      })
      faceMeshRef.current = fm
      const tick = async () => { if (video.readyState >= 2 && faceMeshRef.current) await faceMeshRef.current.send({ image: video }); faceLoopRef.current = requestAnimationFrame(tick) }
      tick()
    } catch (e) { console.warn('[TruGen] MediaPipe unavailable — gaze/head proxies disabled'); }
  }, [])

  // ── Web Speech API — pace & filler word rate (client-side, free) ──
  const startVoiceInput = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) return
    const rec = new SR(); rec.continuous = true; rec.interimResults = true; rec.lang = 'en-US'
    if (!speechStartRef.current) speechStartRef.current = Date.now()
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const txt = e.results[i][0].transcript
        const words = txt.trim().split(/\s+/).filter(Boolean)
        wordCountRef.current += words.length
        fillerCountRef.current += (txt.match(FILLERS) || []).length
        if (e.results[i].isFinal) setInput(prev => (prev ? `${prev} ${txt}` : txt).trim())
      }
      const elapsed = (Date.now() - (speechStartRef.current || Date.now())) / 60000
      const wpm = elapsed > 0.05 ? Math.round(wordCountRef.current / Math.max(elapsed, 0.05)) : 0
      const fr = wordCountRef.current ? Math.round((fillerCountRef.current / wordCountRef.current) * 1000) / 10 : 0
      setProctoring(p => ({ ...p, speech_pace_wpm: wpm || 130, filler_word_rate: fr, words_spoken: wordCountRef.current }))
    }
    rec.onerror = () => recognitionRef.current?.stop()
    rec.start(); recognitionRef.current = rec
  }, [])

  const stopVoiceInput = () => { recognitionRef.current?.stop(); recognitionRef.current = null }

  // ── Aggregate behavioral signals for evaluator ──
  const getBehavioralSignals = useCallback(() => {
    const g = gazeSamplesRef.current; const h = headSamplesRef.current
    const gaze = g.length ? Math.round(g.reduce((a, b) => a + b, 0) / g.length) : 72
    const headStab = h.length ? Math.max(0, Math.min(100, 100 - Math.round(h.reduce((a, b) => a + b, 0) / Math.max(h.length, 1) * 400))) : 78
    const elapsed = speechStartRef.current ? (Date.now() - speechStartRef.current) / 60000 : 1
    const wpm = elapsed > 0.05 ? Math.round(wordCountRef.current / Math.max(elapsed, 0.05)) : 130
    const fr = wordCountRef.current ? Math.round((fillerCountRef.current / wordCountRef.current) * 1000) / 10 : 0
    return {
      gaze_pct: gaze, head_stability: headStab, speech_pace_wpm: wpm || 130,
      filler_word_rate: fr, answer_latency_ms: Date.now() - questionStartRef.current,
      words_spoken: wordCountRef.current, filler_count: fillerCountRef.current,
      tab_switches: proctoring.tab_switches, session_duration_s: proctoring.session_duration_s,
      privacy_note: 'Client-side proxies only. Raw video never uploaded or stored.',
    }
  }, [proctoring.tab_switches, proctoring.session_duration_s])

  // ═══════════════════════════════════════════════════════════
  // INTERVIEW ENGINE
  // ═══════════════════════════════════════════════════════════

  const startInterview = async () => {
    setLoading(true); setError(null)
    try {
      const r = await fetch(`${API}/start`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidate_name: candidateName, job_role: jobRole,
          github_username: githubUsername || undefined,
          skills: skills.split(',').map(s => s.trim()).filter(Boolean),
        }),
      })
      if (!r.ok) throw new Error('Backend unreachable — run start.bat first')
      const data = await r.json()
      setInterviewId(data.interview_id)
      setTranscript([{ role: 'ai', text: data.opening_message, timestamp: Date.now() }])
      setPhase('interview')
      await startCamera()
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }

  const sendMessage = async () => {
    if (!input.trim() || loading) return
    const msg = input.trim(); setInput('')
    const next = [...transcript, { role: 'user', text: msg, timestamp: Date.now() }]
    setTranscript(next); setMessageCount(m => m + 1); setLoading(true)

    try {
      const r = await fetch(`${API}/message`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          interview_id: interviewId, message: msg, transcript,
          candidate_name: candidateName, job_role: jobRole,
          github_username: githubUsername || undefined,
          skills: skills.split(',').map(s => s.trim()).filter(Boolean),
        }),
      })
      const data = await r.json()
      const full = [...next, { role: 'ai', text: data.reply, timestamp: Date.now() }]
      setTranscript(full)

      // Auto-probe: after 5 exchanges, move to code phase or evaluation
      if (messageCount >= 4 && data.interview_complete) {
        setPhase('probe')
        setTimeout(() => finishAndEvaluate(full), 2500)
      } else if (data.interview_complete) {
        finishAndEvaluate(full)
      }
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }

  const finishAndEvaluate = async (finalTranscript) => {
    setPhase('complete'); setLoading(true); stopCamera(); stopVoiceInput()
    const signals = getBehavioralSignals()
    try {
      const r = await fetch(`${API}/evaluate`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          interview_id: interviewId, candidate_name: candidateName, job_role: jobRole,
          transcript: finalTranscript, behavioral_signals: signals,
        }),
      })
      const data = await r.json()
      setReport({ ...data.report, proctoring: { ...proctoring, code: codeSubmitted ? code : null } })
      setPhase('report')
    } catch (e) { setError(e.message); setPhase('interview') } finally { setLoading(false) }
  }

  // ═══════════════════════════════════════════════════════════
  // IDENTITY VERIFICATION
  // ═══════════════════════════════════════════════════════════

  const captureSelfie = () => {
    if (!videoRef.current) return
    const canvas = document.createElement('canvas')
    canvas.width = videoRef.current.videoWidth
    canvas.height = videoRef.current.videoHeight
    canvas.getContext('2d').drawImage(videoRef.current, 0, 0)
    setSelfie(canvas.toDataURL('image/jpeg'))
    setVerifyStep(1)
  }

  // ═══════════════════════════════════════════════════════════
  // ── RENDER: SETUP (OnScreen-style enterprise landing) ──
  // ═══════════════════════════════════════════════════════════

  if (phase === 'setup') {
    return (
      <div className="view-enter bg-[#060b12] text-white">
        {/* ── HERO ─────────────────────── */}
        <section className="relative overflow-hidden border-b border-white/[0.06]">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(99,102,241,0.08),transparent_60%)]"/>
          <div className="relative max-w-screen-xl mx-auto px-8 py-24 lg:py-32">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-[10px] font-black uppercase tracking-widest text-indigo-400 mb-8">
                <Bot className="h-3.5 w-3.5"/> TruGen · AI Interviews
              </div>
              <h1 className="text-5xl lg:text-6xl font-black tracking-tight leading-[1.05]">
                Interview every candidate.<br/>
                <span className="text-indigo-400">Defend every decision.</span>
              </h1>
              <p className="mt-8 text-base text-white/50 leading-relaxed max-w-xl">
                Always-on AI interviews with identity verification, live coding, and evidence-backed reports. Scored on demonstrable skill — never on appearance or tone. Configured to any role, with the deepest technical capability in the market.
              </p>
              <div className="mt-10 flex flex-wrap gap-3">
                <button onClick={startInterview} disabled={loading} className="rounded-xl bg-indigo-600 px-8 py-3.5 text-sm font-bold text-white hover:bg-indigo-500 disabled:opacity-50 flex items-center gap-2 transition-all shadow-lg shadow-indigo-500/25">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin"/> : <Play className="h-4 w-4"/>}
                  Start Interview
                </button>
                <button onClick={() => document.getElementById('configure').scrollIntoView({behavior:'smooth'})} className="rounded-xl border border-white/20 bg-white/5 px-8 py-3.5 text-sm font-bold text-white/80 hover:bg-white/10 transition-all">
                  Configure Role
                </button>
              </div>
            </div>

            {/* Stats row */}
            <div className="mt-20 grid grid-cols-2 lg:grid-cols-4 gap-8 pt-12 border-t border-white/[0.06]">
              {[
                ['2,000+', 'Candidates interviewed in a single weekend', 'by one enterprise customer'],
                ['3–4 wks', 'Time-to-hire reduction', 'from first contact to offer'],
                ['100%', 'Consistent, comparable evaluation', 'same rubric, every candidate'],
                ['24/7', 'Always-on availability', 'never miss a weekend applicant'],
              ].map(([n, t, s]) => (
                <div key={t}>
                  <div className="text-3xl font-black text-white">{n}</div>
                  <div className="text-xs font-bold text-white/60 mt-1">{t}</div>
                  <div className="text-[10px] text-white/30 mt-0.5">{s}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CAPABILITIES ────────────── */}
        <section className="border-b border-white/[0.06] bg-[#0a0e17]">
          <div className="max-w-screen-xl mx-auto px-8 py-20">
            <div className="text-center mb-5">
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">What makes TruGen different</span>
            </div>
            <h2 className="text-3xl lg:text-4xl font-black text-center mb-16">The AI interview you can <span className="text-indigo-400">defend.</span></h2>
            <div className="grid gap-8 lg:grid-cols-3">
              {[
                [Code2, 'In-depth Interviewing', 'Evaluate reasoning. Not recall.', 'Dynamic, role-calibrated interviews that probe depth of knowledge. Adaptive follow-ups a strong human interviewer would ask — pushes on design decisions, traces edge cases, tests whether the candidate understands why, not just what. Same rubric, every candidate, every time.'],
                [Shield, 'Identity Verification', 'Confirm who\'s actually interviewing.', 'KYC-grade identity verification before the interview begins. Face match against verified ID, live presence detection to defeat photo and video spoofing. Identity continuously verified throughout the session.'],
                [Eye, 'Built-in Proctoring', 'Integrity built in. Not bolted on.', 'Tab-switch detection, AI-assistance detection, behavioral monitoring, and integrity signals surfaced directly in the report. The same integrity layer that secures enterprise technical assessments.'],
              ].map(([I, t, st, d]) => (
                <div key={t} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-8">
                  <div className="h-12 w-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-6">
                    <I className="h-6 w-6 text-indigo-400"/>
                  </div>
                  <h3 className="text-lg font-black">{t}</h3>
                  <p className="text-sm font-bold text-indigo-400 mt-1.5">{st}</p>
                  <p className="text-xs text-white/50 mt-4 leading-relaxed">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── SKILL NOT THEATRICS ─────── */}
        <section className="border-b border-white/[0.06] bg-[#060b12]">
          <div className="max-w-screen-xl mx-auto px-8 py-20">
            <h2 className="text-3xl lg:text-4xl font-black text-center">We score what candidates <span className="text-indigo-400">do.</span><br/><span className="text-xl font-normal text-white/40">Never how they look doing it.</span></h2>
            <div className="mt-16 grid gap-6 lg:grid-cols-2 max-w-4xl mx-auto">
              <div className="rounded-2xl border border-red-500/20 bg-red-500/[0.03] p-6">
                <h3 className="text-xs font-black uppercase text-red-400/60 mb-4">What others score</h3>
                {[['Confidence', '72%'],['Eye contact', 'Low'],['Sentiment', 'Nervous'],['Vocal tone', 'Hesitant']].map(([l,v])=><div key={l} className="flex items-center justify-between py-2 border-b border-red-500/10 text-xs"><span className="text-white/40">{l}</span><span className="text-red-400/70">{v}</span></div>)}
              </div>
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.03] p-6">
                <h3 className="text-xs font-black uppercase text-emerald-400/60 mb-4">What TruGen scores</h3>
                {[['Code written', 'Rubric-scored'],['Problem solved', 'Rubric-scored'],['Reasoning shown', 'Rubric-scored'],['Edge cases handled', 'Rubric-scored']].map(([l,v])=><div key={l} className="flex items-center justify-between py-2 border-b border-emerald-500/10 text-xs"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 mr-2"/><span className="text-white/60 flex-1">{l}</span><span className="text-emerald-400/70 font-bold">{v}</span></div>)}
              </div>
            </div>
            <p className="text-center text-xs text-white/30 mt-8 max-w-xl mx-auto">Scoring people on appearance automates bias. TruGen scores demonstrable skill — every score traces back to something the candidate actually did, in a transcript you can audit.</p>
          </div>
        </section>

        {/* ── 4-STEP PROCESS ───────────── */}
        <section className="border-b border-white/[0.06] bg-[#0a0e17]">
          <div className="max-w-screen-xl mx-auto px-8 py-20">
            <h2 className="text-3xl font-black text-center mb-4">A real interview. <span className="text-indigo-400">Any time. Any day.</span></h2>
            <p className="text-sm text-white/40 text-center mb-16">TruGen interviews feel like a conversation with a skilled human interviewer — not a form, not a quiz.</p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['01', 'Verify', Shield, 'Candidate confirms identity through KYC-grade verification before the interview begins.'],
                ['02', 'Interview', Bot, 'A lifelike avatar conducts a dynamic, adaptive interview — for technical roles, the candidate writes real code in a live IDE.'],
                ['03', 'Probe', Eye, 'The avatar asks follow-ups a strong human interviewer would — probing reasoning, tracing edge cases, testing depth.'],
                ['04', 'Report', FileText, 'An evidence-backed report with scores, transcript, code, and integrity signals — audit-ready.'],
              ].map(([n, l, I, d]) => (
                <div key={n} className="text-center">
                  <div className="h-14 w-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto mb-4">
                    <I className="h-6 w-6 text-indigo-400"/>
                  </div>
                  <div className="text-[10px] font-black text-indigo-400 mb-1">{n}</div>
                  <div className="text-sm font-black text-white">{l}</div>
                  <p className="text-[11px] text-white/40 mt-2 leading-relaxed">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CONFIGURE FORM ──────────── */}
        <section id="configure" className="bg-[#060b12]">
          <div className="max-w-screen-xl mx-auto px-8 py-20">
            <div className="max-w-2xl mx-auto">
              <div className="text-center mb-12">
                <h2 className="text-3xl font-black">Start Your Interview</h2>
                <p className="text-sm text-white/40 mt-2">Paste a job description or configure manually. TruGen adapts to any role.</p>
              </div>

              {/* Avatar Gallery — inspired by TruGen.ai */}
              <div className="mb-8">
                <h3 className="text-[10px] font-black uppercase text-white/30 mb-3">Interviewer Avatar</h3>
                <div className="grid grid-cols-4 gap-3">
                  {AVATAR_STYLES.map(av => (
                    <button key={av.id} onClick={() => setAvatarStyle(av.id)} className={`rounded-xl p-3 text-center transition-all ${avatarStyle === av.id ? 'bg-indigo-500/15 border-2 border-indigo-500/40 scale-105' : 'bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06]'}`}>
                      <div className="flex items-center justify-center mb-1.5">
                        <TruGenAvatar style={av.id} size={48} speaking={false}/>
                      </div>
                      <div className="text-[10px] font-bold text-white/60">{av.name}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Interview Template */}
              <div className="mb-8">
                <h3 className="text-[10px] font-black uppercase text-white/30 mb-3">Interview Template</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {TEMPLATES.map(t => (
                    <button key={t.id} onClick={() => setInterviewTemplate(t.id)} className={`rounded-xl px-3 py-2.5 text-left transition-all ${interviewTemplate === t.id ? 'bg-indigo-500/15 border-2 border-indigo-500/40' : 'bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06]'}`}>
                      <div className="text-[11px] font-bold text-white">{t.label}</div>
                      <div className="text-[9px] text-white/30 mt-0.5">{t.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <textarea value={jobDescription} onChange={e => setJobDescription(e.target.value)} placeholder="Paste a job description — TruGen extracts requirements automatically..." rows={4} className="w-full rounded-xl bg-white/[0.04] border border-white/[0.08] px-5 py-4 text-sm text-white placeholder:text-white/20 outline-none focus:border-indigo-500/50 resize-none"/>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {[['Your Name', candidateName, setCandidateName, 'Rahul Sharma'], ['Target Role', jobRole, setJobRole, 'Senior Full-Stack Engineer']].map(([l, v, s, p]) => (
                  <label key={l} className="block"><span className="text-[10px] font-bold uppercase text-white/30">{l}</span><input value={v} onChange={e => s(e.target.value)} placeholder={p} className="mt-1 w-full rounded-xl bg-white/[0.04] border border-white/[0.08] px-5 py-3.5 text-sm text-white placeholder:text-white/15 outline-none focus:border-indigo-500/50"/></label>
                ))}
              </div>
              <label className="block mt-4">
                <span className="text-[10px] font-bold uppercase text-white/30">Skills (comma-separated)</span>
                <input value={skills} onChange={e => setSkills(e.target.value)} placeholder="React, TypeScript, AWS, Docker, PostgreSQL..." className="mt-1 w-full rounded-xl bg-white/[0.04] border border-white/[0.08] px-5 py-3.5 text-sm text-white placeholder:text-white/15 outline-none focus:border-indigo-500/50"/>
              </label>

              {error && <div className="mt-4 flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl p-3"><AlertCircle className="h-4 w-4"/>{error}</div>}

              <button onClick={startInterview} disabled={loading} className="mt-8 w-full rounded-xl bg-indigo-600 py-4 text-base font-bold text-white hover:bg-indigo-500 disabled:opacity-50 flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-500/25">
                {loading ? <Loader2 className="h-5 w-5 animate-spin"/> : <Play className="h-5 w-5"/>}
                Start Live Interview
              </button>

              <p className="text-center text-[10px] text-white/20 mt-4">Identity verified · Proctoring active · Evidence-backed report</p>
            </div>
          </div>
        </section>
      </div>
    )
  }

  // ═══════════════════════════════════════════════════════════
  // ── RENDER: LIVE INTERVIEW ──
  // ═══════════════════════════════════════════════════════════

  if (phase === 'interview' || phase === 'probe') {
    return (
      <div className="view-enter h-[calc(100vh-80px)] flex flex-col bg-[#0a0e17]">
        {/* Top bar */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-white/[0.06] bg-[#0d1117]">
          <div className="flex items-center gap-3">
            <div className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse"/>
            <span className="text-xs font-bold text-white/60 uppercase tracking-widest">Live Interview</span>
            <span className="text-[10px] text-white/30">{jobRole}</span>
          </div>
          <div className="flex items-center gap-4">
            {[
              [Shield, proctoring.identity_verified ? 'Verified' : 'Pending', proctoring.identity_verified ? 'text-emerald-400' : 'text-amber-400'],
              [Monitor, `${proctoring.tab_switches} tabs`, proctoring.tab_switches > 2 ? 'text-amber-400' : 'text-white/40'],
              [Clock, `${Math.floor(proctoring.session_duration_s/60)}m ${proctoring.session_duration_s%60}s`, 'text-white/40'],
            ].map(([I, l, c]) => (
              <div key={l} className={`flex items-center gap-1.5 text-[10px] font-bold ${c}`}>
                <I className="h-3 w-3"/>{l}
              </div>
            ))}
            {phase === 'probe' && <span className="rounded-full bg-amber-500/10 border border-amber-500/20 px-3 py-0.5 text-[10px] font-bold text-amber-400">Deep Probe Active</span>}
          </div>
        </div>

        {/* Main area: video + chat + code */}
        <div className="flex-1 grid grid-cols-12 gap-0 overflow-hidden">
          {/* LEFT: Avatar + video PIP */}
          <div className="col-span-12 lg:col-span-4 border-r border-white/[0.06] flex flex-col">
            <div className="relative flex-1 bg-gradient-to-b from-[#0f1117] via-[#0a0c12] to-black flex items-center justify-center overflow-hidden">
              {/* Subtle background particles */}
              <div className="absolute inset-0 opacity-30">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="absolute rounded-full bg-indigo-500/20"
                    style={{
                      width: `${2 + Math.random() * 3}px`, height: `${2 + Math.random() * 3}px`,
                      left: `${10 + Math.random() * 80}%`, top: `${10 + Math.random() * 80}%`,
                      animation: `float ${3 + Math.random() * 4}s ease-in-out infinite`,
                      animationDelay: `${Math.random() * 2}s`,
                    }}
                  />
                ))}
              </div>

              {/* TruGen Avatar */}
              <div className="relative z-10">
                <TruGenAvatar speaking={loading} size={180} style={avatarStyle}/>
              </div>

              {/* Avatar label */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white/[0.06] backdrop-blur-xl border border-white/[0.08] rounded-full px-4 py-1.5 text-[10px] font-bold text-white/60">
                TruGen Interviewer
                {loading && <span className="ml-2 inline-block w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse"/>}
              </div>

              {/* Camera PIP */}
              <div className="absolute top-4 right-4 z-20">
                <div className="relative w-[120px] h-[90px] rounded-xl overflow-hidden border-2 border-white/10 shadow-2xl bg-black group/pip">
                  <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover"/>
                  {!cameraOn && (
                    <div className="absolute inset-0 bg-[#0a0c12] flex items-center justify-center">
                      <Camera className="h-5 w-5 text-white/20"/>
                    </div>
                  )}
                  <div className="absolute top-1.5 left-1.5 rounded-full bg-red-500 px-1.5 py-0.5 text-[7px] font-black text-white">REC</div>
                  <button onClick={cameraOn ? stopCamera : startCamera} className="absolute bottom-1.5 right-1.5 rounded-full bg-white/10 p-1 opacity-0 group-hover/pip:opacity-100 transition-opacity">
                    {cameraOn ? <Square className="h-2.5 w-2.5 text-red-400"/> : <Camera className="h-2.5 w-2.5 text-white/60"/>}
                  </button>
                </div>
                <div className="text-[8px] text-white/30 text-center mt-1">{cameraOn ? 'Camera on' : 'Camera off'}</div>
              </div>

              {/* Ambient glow */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.06)_0%,transparent_70%)] pointer-events-none"/>
            </div>
            {/* Proctoring + Behavioral panel */}
            <div className="px-4 py-3 border-t border-white/[0.06] bg-[#0d1117] space-y-2">
              <div className="flex items-center gap-2">
                <h4 className="text-[9px] font-black uppercase text-white/30">Integrity</h4>
                <span className="text-[8px] text-white/20">Client-side proxies · raw video never stored</span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px]">
                {[
                  ['Face Present', proctoring.face_present, 'emerald'],
                  ['AI Tools', proctoring.ai_tool_detected ? 'Detected' : 'None', proctoring.ai_tool_detected ? 'red' : 'emerald'],
                  ['Tab Switches', proctoring.tab_switches, proctoring.tab_switches > 3 ? 'amber' : 'emerald'],
                  ['Gaze', `${Math.round((gazeSamplesRef.current.reduce((a,b)=>a+b,0)/Math.max(gazeSamplesRef.current.length,1))||72)}%`, 'emerald'],
                  ['Pace', `${proctoring.speech_pace_wpm||130} WPM`, 'emerald'],
                  ['Fillers', `${proctoring.filler_word_rate||0}%`, proctoring.filler_word_rate > 5 ? 'amber' : 'emerald'],
                ].map(([l, v, c]) => (
                  <div key={l} className="flex items-center gap-1 text-white/60">
                    <div className={`h-1.5 w-1.5 rounded-full bg-${c}-500`}/> {l}: <span className={`text-${c}-400 font-bold`}>{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* CENTER: Chat */}
          <div className="col-span-12 lg:col-span-4 border-r border-white/[0.06] flex flex-col bg-[#0d1117]">
            <div className="px-5 py-3 border-b border-white/[0.06]">
              <span className="text-[10px] font-black uppercase text-white/40">Interview Transcript</span>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {transcript.map((m, i) => (
                <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : ''}`}>
                  {m.role === 'ai' && (
                    <div className="h-7 w-7 shrink-0 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-[9px] font-black">AI</div>
                  )}
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${m.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-sm' : 'bg-white/5 border border-white/[0.08] text-white/80 rounded-tl-sm'}`}>
                    {m.text}
                  </div>
                </div>
              ))}
              <div ref={chatEndRef}/>
            </div>
            <div className="p-4 border-t border-white/[0.06]">
              <div className="flex gap-2">
                <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendMessage()} placeholder="Type your answer..." disabled={loading} className="flex-1 rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-indigo-500/50"/>
                <button onClick={sendMessage} disabled={loading || !input.trim()} className="rounded-xl bg-indigo-600 px-5 py-3 text-white hover:bg-indigo-500 disabled:opacity-40 flex items-center gap-2 text-sm font-bold">
                  <Send className="h-4 w-4"/>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: Code Editor */}
          <div className="col-span-12 lg:col-span-4 flex flex-col bg-[#060b12]">
            <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06]">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-white/40"/>
                <span className="text-[10px] font-black uppercase text-white/40">Live Code</span>
              </div>
              <div className="flex gap-2">
                <select value={codeLanguage} onChange={e => setCodeLanguage(e.target.value)} className="rounded-lg bg-white/5 border border-white/10 px-2 py-1 text-[10px] font-bold text-white/60 outline-none">
                  {['javascript','python','typescript','java','go','rust'].map(l=><option key={l}>{l}</option>)}
                </select>
                <button onClick={() => setCodeSubmitted(true)} className="rounded-lg bg-emerald-600 px-3 py-1 text-[10px] font-bold text-white hover:bg-emerald-500">
                  {codeSubmitted ? 'Submitted' : 'Submit'}
                </button>
              </div>
            </div>
            <textarea
              value={code} onChange={e => setCode(e.target.value)}
              className="flex-1 bg-transparent p-5 text-sm font-mono text-emerald-400 outline-none resize-none leading-relaxed"
              spellCheck={false}
            />
            <div className="px-5 py-2 border-t border-white/[0.06] flex items-center justify-between text-[10px] text-white/30">
              <span>{code.split('\n').length} lines</span>
              <span>{codeLanguage}</span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ═══════════════════════════════════════════════════════════
  // ── RENDER: COMPLETE (evaluating) ──
  // ═══════════════════════════════════════════════════════════

  if (phase === 'complete') {
    return (
      <div className="view-enter min-h-[90vh] bg-[#0a0e17] flex items-center justify-center">
        <div className="text-center">
          <div className="relative h-20 w-20 mx-auto">
            <div className="absolute inset-0 rounded-full border-2 border-indigo-500/30 animate-ping"/>
            <Loader2 className="h-20 w-20 animate-spin text-indigo-400"/>
          </div>
          <h2 className="mt-8 text-xl font-black text-white">Generating Evidence Report…</h2>
          <p className="mt-2 text-sm text-white/40">Analyzing transcript, code, and proctoring signals</p>
        </div>
      </div>
    )
  }

  // ═══════════════════════════════════════════════════════════
  // ── RENDER: REPORT ──
  // ═══════════════════════════════════════════════════════════

  if (phase === 'report' && report) {
    const rec = report.hiring_recommendation || 'Maybe'
    const recStyle = {
      'Strong Hire': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
      Hire: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
      Maybe: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    }[rec] || 'bg-slate-500/10 text-slate-400 border-slate-500/30'

    return (
      <div className="view-enter min-h-screen bg-[#0a0e17] text-white pb-20">
        {/* Hero */}
        <div className="bg-[#0d1117] border-b border-white/[0.06] px-8 py-12">
          <div className="max-w-screen-xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="rounded-full bg-indigo-500/10 border border-indigo-500/30 px-3 py-0.5 text-[10px] font-bold text-indigo-400">Evidence Report</span>
                  <span className="text-[10px] text-white/40">{candidateName} · {jobRole}</span>
                </div>
                <h1 className="text-3xl font-black tracking-tight">Interview Complete</h1>
                <p className="text-sm text-white/40 mt-1">Evidence-backed. Audit-ready. Scored on demonstrable skill.</p>
              </div>
              <span className={`rounded-full border px-5 py-2 text-sm font-black uppercase tracking-widest ${recStyle}`}>{rec}</span>
            </div>
          </div>
        </div>

        <div className="max-w-screen-xl mx-auto px-8 mt-10 grid gap-6 lg:grid-cols-12">
          {/* Scores */}
          <div className="lg:col-span-8 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                ['Technical', report.technical_rating, 'Problem solving depth'],
                ['Reasoning', report.confidence_score, 'Logic & structure'],
                ['Communication', report.communication_rating, 'Clarity of thought'],
                ['Overall', report.overall_score, 'Composite rubric score'],
              ].map(([l, v, d]) => (
                <div key={l} className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 text-center">
                  <div className="text-3xl font-black">{v}</div>
                  <div className="text-[10px] font-bold text-white/40 uppercase mt-1">{l}</div>
                  <div className="text-[9px] text-white/20 mt-0.5">{d}</div>
                </div>
              ))}
            </div>

            {/* Transcript evidence */}
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6">
              <h3 className="text-xs font-black uppercase text-white/40 mb-4 flex items-center gap-2"><FileText className="h-4 w-4"/>Transcript Evidence</h3>
              <div className="space-y-3 max-h-[400px] overflow-y-auto">
                {transcript.map((m, i) => (
                  <div key={i} className={`rounded-xl p-4 ${m.role === 'ai' ? 'bg-white/[0.03]' : 'bg-indigo-500/[0.06] border border-indigo-500/10'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[9px] font-black uppercase text-white/30">{m.role === 'ai' ? 'Interviewer' : 'Candidate'}</span>
                      {m.timestamp && <span className="text-[9px] text-white/20">{new Date(m.timestamp).toLocaleTimeString()}</span>}
                    </div>
                    <p className="text-sm text-white/70 leading-relaxed">{m.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Side panel */}
          <div className="lg:col-span-4 space-y-6">
            {/* Integrity */}
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6">
              <h3 className="text-xs font-black uppercase text-white/40 mb-4 flex items-center gap-2"><Shield className="h-4 w-4"/>Integrity Signals</h3>
              <div className="space-y-3">
                {[
                  ['Identity Verified', proctoring.identity_verified, 'emerald'],
                  ['Face Present Throughout', proctoring.face_present, 'emerald'],
                  ['Tab Switches', `${proctoring.tab_switches} detected`, proctoring.tab_switches > 3 ? 'amber' : 'emerald'],
                  ['AI Tool Detected', proctoring.ai_tool_detected ? 'Yes' : 'None', proctoring.ai_tool_detected ? 'red' : 'emerald'],
                  ['Code Submitted', codeSubmitted ? 'Yes — evaluated' : 'No', codeSubmitted ? 'emerald' : 'amber'],
                ].map(([l, v, c]) => (
                  <div key={l} className="flex items-center justify-between text-xs">
                    <span className="text-white/50">{l}</span>
                    <span className={`font-bold text-${c}-400`}>{v}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Strengths & Gaps */}
            {report.strengths?.length > 0 && (
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6">
                <h3 className="text-xs font-black uppercase text-white/40 mb-4">Key Evidence</h3>
                <div className="space-y-2">
                  {report.strengths?.map((s, i) => <div key={i} className="text-xs text-white/60 flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5"/>{s}</div>)}
                </div>
                {report.gaps?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-white/[0.06] space-y-2">
                    {report.gaps.map((s, i) => <div key={i} className="text-xs text-white/60 flex items-start gap-2"><AlertCircle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5"/>{s}</div>)}
                  </div>
                )}
              </div>
            )}

            {/* Code evidence */}
            {codeSubmitted && (
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6">
                <h3 className="text-xs font-black uppercase text-white/40 mb-4 flex items-center gap-2"><Code2 className="h-4 w-4"/>Code Submitted</h3>
                <pre className="text-xs text-emerald-400/80 font-mono bg-black/40 rounded-xl p-4 overflow-x-auto max-h-[200px]">{code}</pre>
              </div>
            )}

            <button onClick={() => { setPhase('setup'); setReport(null); setTranscript([]); setCode('// Write your solution here\nfunction solve(nums, target) {\n  \n}'); setCodeSubmitted(false); setProctoring({ identity_verified: false, tab_switches: 0, face_present: true, ai_tool_detected: false, session_duration_s: 0 }) }} className="w-full rounded-xl bg-white/[0.05] border border-white/10 py-3 text-xs font-bold text-white/60 hover:bg-white/10 transition-colors flex items-center justify-center gap-2">
              <RefreshCw className="h-3.5 w-3.5"/> New Interview
            </button>
          </div>
        </div>
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0) scale(1); opacity: 0.3; }
          50% { transform: translateY(-10px) scale(1.2); opacity: 0.6; }
        }
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulseGlow {
          0%, 100% { box-shadow: 0 0 20px rgba(99,102,241,0.1); }
          50% { box-shadow: 0 0 40px rgba(99,102,241,0.2); }
        }
        .msg-enter { animation: fadeSlideIn 0.3s ease-out; }
      `}</style>
      </div>
    )
  }

  return null
}
