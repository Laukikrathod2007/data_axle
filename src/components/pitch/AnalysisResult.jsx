import {
  AlertTriangle, CheckCircle2, Sparkles, ShieldAlert, Cpu, Calculator,
  FileSearch, TrendingUp, Info, XCircle,
} from 'lucide-react'
import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer,
} from 'recharts'
import { AXIS_LABELS, AXIS_SHORT } from '../../lib/pitchApi'

const SEVERITY_STYLES = {
  critical: { box: 'border-rose-500/40 bg-rose-500/10 text-rose-600', icon: XCircle },
  warning:  { box: 'border-amber-500/40 bg-amber-500/10 text-amber-700', icon: AlertTriangle },
  info:     { box: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-600', icon: Info },
  ok:       { box: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700', icon: CheckCircle2 },
}

const PRIORITY_STYLES = {
  high:   'bg-rose-500/15 text-rose-600 border-rose-500/30',
  medium: 'bg-amber-500/15 text-amber-700 border-amber-500/30',
  low:    'bg-slate-500/15 text-slate-500 border-slate-400/30',
}

const RISK_STYLES = {
  high:    'text-rose-600 border-rose-500/40 bg-rose-500/10',
  medium:  'text-amber-700 border-amber-500/40 bg-amber-500/10',
  low:     'text-indigo-600 border-indigo-500/40 bg-indigo-500/10',
  minimal: 'text-emerald-700 border-emerald-500/40 bg-emerald-500/10',
}

const scoreColor = (score) =>
  score >= 75 ? 'text-emerald-500' : score >= 50 ? 'text-indigo-500' : score >= 30 ? 'text-amber-500' : 'text-rose-500'

const barColor = (score) =>
  score >= 75 ? 'from-emerald-500 to-emerald-400'
    : score >= 50 ? 'from-indigo-500 to-purple-500'
      : score >= 30 ? 'from-amber-500 to-amber-400'
        : 'from-rose-500 to-rose-400'

function Card({ G, className = '', children }) {
  return (
    <div className={`rounded-2xl border p-6 ${
      G ? 'bg-[#0f172a] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-md'
    } ${className}`}>
      {children}
    </div>
  )
}

export default function AnalysisResult({ analysis, darkMode: G }) {
  const axes = analysis.scores?.axes ?? {}
  const axisKeys = Object.keys(AXIS_LABELS).filter(key => axes[key])
  const radarData = axisKeys.map(key => ({
    subject: AXIS_SHORT[key],
    value: axes[key].score,
    fullMark: 100,
  }))

  const drift = analysis.drift ?? {}
  const genericness = analysis.genericness ?? {}
  const plagiarism = analysis.template_plagiarism ?? {}
  const flags = analysis.flags ?? []
  const riskLevel = plagiarism.risk_level ?? 'minimal'

  return (
    <div className="space-y-6 view-enter">
      {/* Headline: overall score + provenance */}
      <Card G={G}>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-5">
            <div className="shrink-0 text-center">
              <div className={`text-5xl font-black leading-none ${scoreColor(analysis.overall_score)}`}>
                {analysis.overall_score}
              </div>
              <div className="mt-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Pitch Score
              </div>
            </div>
            <div className="space-y-2">
              <h2 className="text-lg font-black">
                {analysis.scores?.deck_title || analysis.deck?.filename || 'Pitch deck analysis'}
              </h2>
              <p className={`max-w-2xl text-xs leading-relaxed ${G ? 'text-slate-300' : 'text-slate-600'}`}>
                {analysis.summary}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2 text-[10px] font-bold">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-indigo-500">
              <Cpu className="h-3.5 w-3.5" /> {analysis.model_used}
            </span>
            <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 ${
              analysis.analysis_mode === 'native_pdf'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-700'
            }`}>
              <FileSearch className="h-3.5 w-3.5" />
              {analysis.analysis_mode === 'native_pdf' ? 'Visual + text analysis' : 'Text-only analysis'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-400/30 bg-slate-500/10 px-2.5 py-1 text-slate-500">
              {analysis.deck?.slide_count} slides · {analysis.deck?.source_kind?.toUpperCase()}
            </span>
          </div>
        </div>
      </Card>

      {/* Axis scorecards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {axisKeys.map(key => {
          const axis = axes[key]
          return (
            <div key={key} className={`rounded-2xl border p-4 ${
              G ? 'glass border-white/10 text-white' : 'glass-light border-slate-200 bg-white/95 text-slate-900'
            }`}>
              <div className="flex items-start justify-between gap-2">
                <span className="text-[10px] font-extrabold uppercase leading-tight text-slate-400">
                  {AXIS_LABELS[key]}
                </span>
                <span
                  className="shrink-0 rounded bg-slate-500/15 px-1.5 py-0.5 text-[9px] font-bold text-slate-500"
                  title="Anchored rubric level: 0 = no evidence, 3 = strongest"
                >
                  L{axis.level}
                </span>
              </div>
              <div className={`mt-1 text-3xl font-black ${scoreColor(axis.score)}`}>
                {axis.score}<span className="text-sm text-slate-400">/100</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-500/20">
                <div className={`h-full rounded-full bg-gradient-to-r ${barColor(axis.score)}`} style={{ width: `${axis.score}%` }} />
              </div>
              <p className={`mt-2 text-[11px] leading-relaxed ${G ? 'text-slate-400' : 'text-slate-500'}`}>
                {axis.evidence}
              </p>
              {axis.slide_refs?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {axis.slide_refs.slice(0, 5).map((ref, i) => (
                    <span key={i} className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[9px] font-bold text-indigo-500">
                      {ref}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Radar + integrity */}
        <Card G={G} className="lg:col-span-5">
          <h3 className="mb-2 flex items-center gap-2 text-base font-black">
            <TrendingUp className="h-5 w-5 text-indigo-400" /> Rubric Profile
          </h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="72%">
                <PolarGrid stroke={G ? 'rgba(255,255,255,0.12)' : '#e2e8f0'} />
                <PolarAngleAxis dataKey="subject" tick={{ fill: G ? '#94a3b8' : '#64748b', fontSize: 10 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar dataKey="value" stroke="#6366f1" fill="#6366f1" fillOpacity={0.35} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 space-y-3 border-t border-slate-500/20 pt-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-extrabold uppercase text-slate-400">Genericness</div>
                <p className="text-[10px] text-slate-500">Buzzword density &amp; unsupported claims</p>
              </div>
              <span className={`text-xl font-black ${scoreColor(100 - (genericness.genericness_score ?? 0))}`}>
                {genericness.genericness_score ?? 0}<span className="text-xs text-slate-400">/100</span>
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-extrabold uppercase text-slate-400">Template Plagiarism Risk</div>
                <p className="text-[10px] text-slate-500">
                  vs {plagiarism.compared_against ?? 0} other submission{plagiarism.compared_against === 1 ? '' : 's'}
                </p>
              </div>
              <span className={`rounded-full border px-2.5 py-1 text-xs font-extrabold ${RISK_STYLES[riskLevel]}`}>
                {riskLevel} ({plagiarism.risk_pct ?? 0}%)
              </span>
            </div>
            {genericness.quantified_claims !== undefined && (
              <p className="flex items-center gap-1.5 text-[10px] text-slate-500">
                <Calculator className="h-3 w-3" />
                {genericness.quantified_claims} quantified claims across {genericness.word_count} words · deterministic, not an AI-authorship check
              </p>
            )}
          </div>
        </Card>

        {/* Drift detector */}
        <Card G={G} className="lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-500/20 pb-3">
            <h3 className="flex items-center gap-2 text-base font-black">
              <AlertTriangle className="h-5 w-5 text-amber-400" /> Problem-Solution Drift
            </h3>
            <div className="flex gap-2 text-[10px] font-extrabold">
              <span className={`rounded-full border px-2.5 py-1 ${
                drift.verdict === 'aligned'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700'
                  : drift.verdict === 'minor_drift'
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-700'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-600'
              }`}>
                {String(drift.verdict || '').replace('_', ' ')} · {drift.drift_score ?? 0}%
              </span>
              <span className="rounded-full border border-slate-400/30 bg-slate-500/10 px-2.5 py-1 text-slate-500">
                stack: {String(drift.tech_stack_alignment || 'not_stated').replace(/_/g, ' ')}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            {(drift.findings ?? []).length === 0 && (
              <p className="text-xs text-slate-500">No drift findings returned for this deck.</p>
            )}
            {(drift.findings ?? []).map((finding, i) => {
              const style = SEVERITY_STYLES[finding.severity] ?? SEVERITY_STYLES.info
              const Icon = style.icon
              return (
                <div key={i} className={`rounded-xl border p-3.5 text-xs ${style.box}`}>
                  <div className="flex items-center justify-between gap-2 font-extrabold">
                    <span className="flex items-center gap-1.5">
                      <Icon className="h-3.5 w-3.5 shrink-0" /> {finding.slides}
                    </span>
                    <span className="rounded bg-black/10 px-2 py-0.5 text-[9px] uppercase">{finding.severity}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed">{finding.issue}</p>
                </div>
              )
            })}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Suggestions */}
        <Card G={G} className="lg:col-span-7">
          <h3 className="mb-3 flex items-center gap-2 text-base font-black">
            <Sparkles className="h-5 w-5 text-purple-400" /> Improvement Suggestions
          </h3>
          <ul className="space-y-2.5">
            {(analysis.suggestions ?? []).map((item, i) => (
              <li key={i} className="flex items-start gap-2.5 text-xs leading-relaxed">
                <span className={`mt-0.5 shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${
                  PRIORITY_STYLES[item.priority] ?? PRIORITY_STYLES.low
                }`}>
                  {item.priority}
                </span>
                <span className={G ? 'text-slate-200' : 'text-slate-700'}>
                  <span className="font-bold text-indigo-500">Slide {String(item.slide_ref).replace(/^slide\s*/i, '')}: </span>
                  {item.suggestion}
                </span>
              </li>
            ))}
          </ul>

          {(analysis.scores?.strengths?.length > 0 || analysis.scores?.risks?.length > 0) && (
            <div className="mt-5 grid gap-4 border-t border-slate-500/20 pt-4 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 text-[10px] font-extrabold uppercase text-emerald-600">Strengths</div>
                <ul className="space-y-1 text-[11px] text-slate-500">
                  {(analysis.scores.strengths ?? []).map((s, i) => <li key={i}>• {s}</li>)}
                </ul>
              </div>
              <div>
                <div className="mb-1.5 text-[10px] font-extrabold uppercase text-amber-600">Risks</div>
                <ul className="space-y-1 text-[11px] text-slate-500">
                  {(analysis.scores.risks ?? []).map((r, i) => <li key={i}>• {r}</li>)}
                </ul>
              </div>
            </div>
          )}
        </Card>

        {/* Trust signals */}
        <Card G={G} className="lg:col-span-5">
          <h3 className="mb-1 flex items-center gap-2 text-base font-black">
            <ShieldAlert className="h-5 w-5 text-rose-400" /> Trust Signals
          </h3>
          <p className="mb-3 text-[10px] text-slate-500">
            Advisory risk signals published to Fraud Guard. Never an automatic rejection.
          </p>
          <div className="space-y-2">
            {flags.length === 0 && <p className="text-xs text-slate-500">No risk signals raised.</p>}
            {flags.map((flag, i) => {
              const style = SEVERITY_STYLES[flag.severity] ?? SEVERITY_STYLES.info
              return (
                <div key={i} className={`rounded-xl border p-3 text-[11px] ${style.box}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold">{flag.type.replace(/_/g, ' ')}</span>
                    <span className="shrink-0 rounded bg-black/10 px-1.5 py-0.5 text-[9px] font-bold uppercase">
                      {flag.source === 'ai' ? 'AI' : 'computed'}
                    </span>
                  </div>
                  <p className="mt-1 leading-relaxed">{flag.detail}</p>
                </div>
              )
            })}
          </div>
        </Card>
      </div>

      {/* Slide breakdown */}
      <Card G={G}>
        <h3 className="mb-4 text-base font-black">Slide-by-Slide Breakdown</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(analysis.slide_summaries ?? []).map((slide, i) => (
            <div key={i} className={`rounded-xl border p-4 ${G ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
              <span className="text-[10px] font-extrabold text-indigo-500">{slide.slide_range}</span>
              <h4 className="mt-1 text-xs font-extrabold">{slide.title}</h4>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{slide.summary}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
