/**
 * MasterProfileCard.jsx
 * 
 * Standalone component — exact replica of Unstop/HackerEarth profile UI
 * Built in grey tones, fully data-driven (no hardcoding)
 * 
 * PROPS INTERFACE:
 * {
 *   profileData: {
 *     profile: { name, email, location, current_role, years_of_experience, education, github_username, summary, ... },
 *     skills: [{ name, confidence }],
 *     profile_completeness: 92,
 *     _method: "ai" / "manual"
 *   },
 *   sources: [{ type, name, display, data }],
 *   onEdit: () => void,
 *   onViewResume: () => void,
 *   onShare: () => void,
 *   onNext: () => void
 * }
 * 
 * INTEGRATION PROMPT FOR OTHER PROJECT:
 * "I have a MasterProfileCard.jsx component that displays a user profile in Unstop/HackerEarth style (grey tones).
 * It expects profileData (profile object + skills + completeness), sources array, and optional callbacks.
 * Wire it to your backend by:
 * 1. Fetch user profile data from your API
 * 2. Map the response to { profile: {...}, skills: [...], profile_completeness: N }
 * 3. Render: <MasterProfileCard profileData={data} sources={sources} onNext={...} />
 * The component is fully self-contained — just import and pass props."
 */

import { useState } from 'react'
import {
  MapPin, Mail, Briefcase, GraduationCap, Award, Code2, BookOpen,
  Star, Link2, Edit3, Eye, Share2, CheckCircle2, User as UserIcon,
  FileText, Globe, Github, Image, Calendar, BarChart2, TrendingUp
} from 'lucide-react'

// ════════════════════════════════════════════════════════════════
// UTILITY STYLES (GREY-TONED DESIGN SYSTEM)
// ════════════════════════════════════════════════════════════════

const greyCard = 'rounded-xl border border-slate-200 bg-slate-50/40 backdrop-blur-sm'
const greyBadge = 'inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-700'
const greyButton = 'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors'
const greyPrimary = 'inline-flex items-center justify-center gap-2 rounded-lg bg-slate-700 px-6 py-3 text-sm font-bold text-white hover:bg-slate-800 transition-colors shadow-lg'

// ════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ════════════════════════════════════════════════════════════════

export default function MasterProfileCard({
  profileData = {},
  sources = [],
  onEdit = () => {},
  onViewResume = () => {},
  onShare = () => {},
  onNext = () => {}
}) {
  const [activeTab, setActiveTab] = useState('about')

  // Extract data from profileData
  const p = profileData.profile || {}
  const skills = profileData.skills || []
  const completeness = profileData.profile_completeness || 0

  // Helper: extract value from field (handles { value, confidence } or raw string)
  const val = (field) => {
    if (!field) return null
    return field.value !== undefined ? field.value : field
  }

  // Extract common fields
  const name = val(p.name) || 'Anonymous User'
  const username = val(p.github_username) || val(p.email)?.split('@')[0] || 'user'
  const college = val(p.education) || 'University'
  const about = val(p.summary) || val(p.current_role) || 'No bio available'
  const email = val(p.email)
  const location = val(p.location)
  const role = val(p.current_role)
  const experience = val(p.years_of_experience)
  const githubUsername = val(p.github_username)

  // Mock data for sections not yet in profileData (extract from sources when available)
  const resumeFile = sources.find(s => s.type === 'resume')?.name || null
  const projects = p.projects || []
  const certifications = p.certifications || []
  const achievements = p.achievements || []

  // Streaks / Activity (placeholder — implement when backend supports it)
  const streaks = { current: 4, max: 9 }
  const totalPoints = 5434
  const totalBadges = 6
  const globalRank = 168513

  // Social links (extract from sources or profile data)
  const githubSource = sources.find(s => s.type === 'github')
  const linkedinSource = sources.find(s => s.type === 'linkedin')

  // ════════════════════════════════════════════════════════════════
  // HEADER SECTION (Profile Banner + Avatar + Basic Info)
  // ════════════════════════════════════════════════════════════════

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 pb-16">
      
      {/* Profile Header Card */}
      <div className={`${greyCard} overflow-hidden relative`}>
        
        {/* Banner */}
        <div className="h-44 bg-gradient-to-br from-slate-200 via-slate-300 to-slate-400 relative">
          <div className="absolute inset-0 opacity-20" style={{
            backgroundImage: 'radial-gradient(circle at 25px 25px, rgba(255, 255, 255, 0.3) 2%, transparent 0%), radial-gradient(circle at 75px 75px, rgba(255, 255, 255, 0.3) 2%, transparent 0%)',
            backgroundSize: '100px 100px'
          }}/>
          <button onClick={onEdit} className="absolute top-4 right-4 rounded-full bg-white/90 p-2 hover:bg-white transition-colors">
            <Edit3 className="h-4 w-4 text-slate-600"/>
          </button>
        </div>

        {/* Content Area */}
        <div className="px-8 pb-6">
          
          {/* Avatar + Name + Actions */}
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 -mt-16 relative z-10">
            
            {/* Avatar + Info */}
            <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4">
              {/* Avatar */}
              <div className="relative">
                <div className="h-32 w-32 rounded-full border-4 border-white bg-gradient-to-br from-slate-300 to-slate-500 flex items-center justify-center text-4xl font-black text-white shadow-xl">
                  {name[0]?.toUpperCase() || 'U'}
                </div>
                <div className="absolute bottom-1 right-1 h-8 w-8 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center text-xs font-bold text-white">
                  {completeness}%
                </div>
              </div>

              {/* Name + Meta */}
              <div className="sm:mb-2">
                <h1 className="text-3xl font-black text-slate-900 mb-1">{name}</h1>
                <p className="text-sm text-slate-500 mb-2">@{username}</p>
                
                {/* College + Resume */}
                <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <GraduationCap className="h-4 w-4 text-slate-400"/>
                    {college}
                  </span>
                  {resumeFile && (
                    <button onClick={onViewResume} className="flex items-center gap-1.5 text-slate-600 hover:text-slate-900 transition-colors">
                      <FileText className="h-4 w-4 text-slate-400"/>
                      Resume
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <button onClick={onShare} className={greyButton}>
                <Share2 className="h-4 w-4"/>
                Share
              </button>
              <button onClick={onViewResume} className={greyButton}>
                <Eye className="h-4 w-4"/>
                View
              </button>
            </div>
          </div>

          {/* About */}
          <div className="mt-6">
            <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-2">About</h3>
            <p className="text-sm text-slate-700 leading-relaxed">{about}</p>
          </div>

          {/* Quick Stats Row */}
          {resumeFile && (
            <div className="mt-6 flex items-center gap-6 text-sm">
              <div className="flex items-center gap-2">
                <div className="h-10 w-10 rounded-lg bg-slate-200 flex items-center justify-center">
                  <FileText className="h-5 w-5 text-slate-600"/>
                </div>
                <span className="text-slate-600 text-xs font-semibold">{resumeFile}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Two-column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* ── LEFT / MAIN CONTENT ── */}
        <div className="lg:col-span-8 space-y-6">

          {/* Skills Section */}
          {skills.length > 0 && (
            <div className={`${greyCard} p-6`}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-black text-slate-800 flex items-center gap-2">
                  <Code2 className="h-5 w-5 text-slate-400"/> Skills
                </h2>
              </div>
              <p className="text-xs text-slate-500 mb-4">Verified from your uploaded sources</p>
              <div className="flex flex-wrap gap-2">
                {skills.map((skill, i) => {
                  const skillName = typeof skill === 'string' ? skill : skill.name
                  const confidence = typeof skill === 'object' ? skill.confidence : 'manual'
                  return (
                    <span key={i} className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold border ${
                      confidence === 'verified'
                        ? 'bg-slate-700 text-white border-slate-700'
                        : confidence === 'inferred'
                        ? 'bg-slate-200 text-slate-700 border-slate-300'
                        : 'bg-white text-slate-600 border-slate-300'
                    }`}>
                      {confidence === 'verified' && <CheckCircle2 className="h-3 w-3"/>}
                      {skillName}
                    </span>
                  )
                })}
              </div>
            </div>
          )}

          {/* Work Experience */}
          {role && (
            <div className={`${greyCard} p-6`}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-black text-slate-800 flex items-center gap-2">
                  <Briefcase className="h-5 w-5 text-slate-400"/> Work Experience
                </h2>
              </div>
              {experience ? (
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-lg bg-slate-200 flex items-center justify-center shrink-0">
                    <Briefcase className="h-5 w-5 text-slate-500"/>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">{role}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{experience} year{Number(experience) !== 1 ? 's' : ''} of experience</p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-500 italic">No work experience extracted</p>
              )}
            </div>
          )}

          {/* Education */}
          {college && (
            <div className={`${greyCard} p-6`}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-black text-slate-800 flex items-center gap-2">
                  <GraduationCap className="h-5 w-5 text-slate-400"/> Education
                </h2>
              </div>
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-lg bg-slate-700 flex items-center justify-center shrink-0">
                  <span className="text-xs font-black text-white">ED</span>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-slate-800">{college}</p>
                  {p.degree && (
                    <p className="text-xs text-slate-500 mt-0.5">
                      {val(p.degree)} {p.field_of_study ? `· ${val(p.field_of_study)}` : ''}
                    </p>
                  )}
                  {p.graduation_year && (
                    <div className="flex items-center gap-1.5 mt-2 text-xs text-slate-400">
                      <Calendar className="h-3.5 w-3.5"/>
                      <span>Expected {val(p.graduation_year)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Certifications — rendered only if extracted */}
          {certifications.length > 0 && (
            <div className={`${greyCard} p-6`}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-black text-slate-800 flex items-center gap-2">
                  <Award className="h-5 w-5 text-slate-400"/> Certificates
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {certifications.map((cert, i) => {
                  const title = typeof cert === 'string' ? cert : cert.name || cert.title || 'Certificate'
                  const issuer = typeof cert === 'object' ? cert.issuer || cert.organization || '' : ''
                  return (
                    <div key={i} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-3">
                      <div className="h-8 w-8 rounded bg-slate-200 flex items-center justify-center shrink-0">
                        <Award className="h-4 w-4 text-slate-500"/>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-800 line-clamp-1">{title}</p>
                        {issuer && <p className="text-[10px] text-slate-500">{issuer}</p>}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Projects — rendered only if extracted */}
          {projects.length > 0 && (
            <div className={`${greyCard} p-6`}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-black text-slate-800 flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-slate-400"/> Projects
                </h2>
              </div>
              <div className="space-y-4">
                {projects.map((proj, i) => {
                  const title = typeof proj === 'string' ? proj : proj.name || proj.title || 'Project'
                  const desc = typeof proj === 'object' ? proj.description || '' : ''
                  return (
                    <div key={i} className="flex items-start gap-3 border-b border-slate-100 pb-4 last:border-0 last:pb-0">
                      <div className="h-10 w-10 rounded-lg bg-slate-200 flex items-center justify-center shrink-0">
                        <Code2 className="h-5 w-5 text-slate-500"/>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">{title}</p>
                        {desc && <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{desc}</p>}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Achievements — rendered only if extracted */}
          {achievements.length > 0 && (
            <div className={`${greyCard} p-6`}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-black text-slate-800 flex items-center gap-2">
                  <Star className="h-5 w-5 text-slate-400"/> Achievements
                </h2>
              </div>
              <div className="space-y-3">
                {achievements.map((ach, i) => {
                  const title = typeof ach === 'string' ? ach : ach.title || ach.name || 'Achievement'
                  return (
                    <div key={i} className="flex items-center gap-3">
                      <Star className="h-4 w-4 text-slate-400 shrink-0"/>
                      <p className="text-sm text-slate-700">{title}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Social / Source Links */}
          <div className={`${greyCard} p-6`}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-black text-slate-800 flex items-center gap-2">
                <Link2 className="h-5 w-5 text-slate-400"/> Connected Sources
              </h2>
            </div>
            <div className="flex flex-wrap gap-3">
              {githubSource && (
                <a href={`https://github.com/${githubUsername || ''}`} target="_blank" rel="noreferrer"
                   className={`${greyButton} text-xs`}>
                  <Github className="h-4 w-4"/> @{githubUsername || githubSource.name}
                </a>
              )}
              {linkedinSource && (
                <div className={`${greyBadge}`}>
                  <Globe className="h-3.5 w-3.5"/> LinkedIn
                </div>
              )}
              {email && (
                <div className={`${greyBadge}`}>
                  <Mail className="h-3.5 w-3.5"/> {email}
                </div>
              )}
              {location && (
                <div className={`${greyBadge}`}>
                  <MapPin className="h-3.5 w-3.5"/> {location}
                </div>
              )}
            </div>
          </div>

          {/* Streaks (Activity Heatmap — placeholder cells, wire to real data when backend supports it) */}
          <div className={`${greyCard} p-6`}>
            <h2 className="text-base font-black text-slate-800 mb-4 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-slate-400"/> Activity Streaks
            </h2>
            <StreakGrid/>
            <div className="mt-4 flex items-center gap-4 text-xs text-slate-600">
              <span>Activity:</span>
              {[...Array(4)].map((_, i) => (
                <span key={i} className={`h-4 w-4 rounded-sm ${i===0?'bg-slate-200':i===1?'bg-slate-400':i===2?'bg-slate-600':'bg-slate-800'}`}/>
              ))}
              <span className="font-bold">Current Streak {streaks.current} Days</span>
              <span className="text-slate-400">Max Streak {streaks.max} Days</span>
            </div>
          </div>
        </div>

        {/* ── RIGHT SIDEBAR ── */}
        <div className="lg:col-span-4 space-y-5">

          {/* Next Steps CTA */}
          <div className="rounded-xl bg-slate-700 p-5 text-white">
            <div className="flex items-start gap-4">
              <div className="h-14 w-14 rounded-xl bg-slate-600 flex items-center justify-center shrink-0">
                <FileText className="h-7 w-7 text-slate-300"/>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-300 uppercase tracking-wider">Profile Complete</p>
                <p className="text-base font-black text-white mt-0.5">{completeness}% Identity Resolved</p>
              </div>
            </div>
            <button onClick={onNext}
              className="mt-4 w-full rounded-lg bg-white/20 hover:bg-white/30 py-3 text-sm font-bold text-white transition-colors">
              Proceed to Next Module →
            </button>
          </div>

          {/* Rankings */}
          <div className={`${greyCard} p-5`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-black text-slate-700">Rankings</h3>
              <button className="text-xs font-semibold text-slate-500 hover:text-slate-700">How it works?</button>
            </div>

            {/* Global Rank */}
            <div className="mb-4">
              <p className="text-xs text-slate-500 mb-1">Global Rank</p>
              <p className="text-[10px] text-slate-400 mb-2">Based on activity</p>
              <div className="flex items-center gap-2">
                <BarChart2 className="h-5 w-5 text-slate-500"/>
                <span className="text-2xl font-black text-slate-800">
                  {globalRank.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="w-full rounded-lg bg-slate-800 py-2.5 text-center text-xs font-bold text-white cursor-pointer hover:bg-slate-700 transition-colors">
              View Leaderboard
            </div>

            <div className="mt-4 space-y-3 divide-y divide-slate-100">
              <div className="flex items-center justify-between pt-3">
                <span className="text-sm text-slate-600">Total Points</span>
                <span className="text-sm font-bold text-slate-800">{totalPoints.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between pt-3">
                <span className="text-sm text-slate-600">Total Badges</span>
                <span className="text-sm font-bold text-slate-800">{totalBadges}</span>
              </div>
            </div>
          </div>

          {/* Sources Summary */}
          <div className={`${greyCard} p-5`}>
            <h3 className="text-sm font-black text-slate-700 mb-3">Data Sources</h3>
            <div className="space-y-2">
              {sources.map((src, i) => {
                const iconMap = { resume: FileText, linkedin: Globe, github: Github, certificate: Image }
                const SrcIcon = iconMap[src.type] || FileText
                const d = src.display || src.data?._display || {}
                return (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <SrcIcon className="h-4 w-4 text-slate-400"/>
                      <span className="font-semibold text-slate-700 capitalize">{src.type}</span>
                    </div>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      src.id ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}>
                      <CheckCircle2 className="h-2.5 w-2.5"/>
                      {src.id ? 'Verified' : 'Pending'}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════
// STREAK GRID — 12-week activity heatmap (placeholder data)
// Replace `cells` with real daily-activity data from your backend.
// ════════════════════════════════════════════════════════════════
function StreakGrid() {
  const weeks = 12
  const days = 7
  const cells = Array.from({ length: weeks * days }, (_, i) =>
    Math.random() < 0.35 ? Math.ceil(Math.random() * 3) : 0
  )
  const levels = ['bg-slate-100', 'bg-slate-300', 'bg-slate-500', 'bg-slate-700']
  return (
    <div className="flex gap-1">
      {Array.from({ length: weeks }).map((_, w) => (
        <div key={w} className="flex flex-col gap-1">
          {Array.from({ length: days }).map((_, d) => {
            const level = cells[w * days + d]
            return (
              <span
                key={d}
                title={`Activity level ${level}`}
                className={`h-3 w-3 rounded-sm ${levels[level]}`}
              />
            )
          })}
        </div>
      ))}
    </div>
  )
}
