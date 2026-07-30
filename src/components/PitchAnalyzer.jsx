import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Upload, FileText, Sparkles, AlertCircle, RefreshCw, History, Loader2, Info,
} from 'lucide-react'
import AnalysisResult from './pitch/AnalysisResult'
import {
  analyzeDeck, getAnalysis, getCapabilities, listAnalyses, reanalyzeDeck, MAX_UPLOAD_BYTES,
} from '../lib/pitchApi'

const EVENT_ID = 'logic-loop-2026'
const ACCEPTED = ['.pdf', '.ppt', '.pptx']

const isAccepted = (name = '') => ACCEPTED.some(ext => name.toLowerCase().endsWith(ext))

export default function PitchAnalyzer({ darkMode }) {
  const G = darkMode

  const [capabilities, setCapabilities] = useState(null)
  const [analysis, setAnalysis] = useState(null)
  const [history, setHistory] = useState([])
  const [dragOver, setDragOver] = useState(false)
  const [busy, setBusy] = useState(null)      // 'analyzing' | 'loading' | 'reanalyzing'
  const [error, setError] = useState(null)
  const [fileName, setFileName] = useState(null)
  const [submissionId, setSubmissionId] = useState('')
  const inputRef = useRef(null)

  const refreshHistory = useCallback(async () => {
    try {
      setHistory(await listAnalyses({ eventId: EVENT_ID, limit: 8 }))
    } catch {
      // History is supplementary; a failure here should not mask the main view.
    }
  }, [])

  useEffect(() => {
    getCapabilities().then(setCapabilities).catch(err => setError(err.message))
    refreshHistory()
  }, [refreshHistory])

  const runAnalysis = useCallback(async (file) => {
    setError(null)

    if (!isAccepted(file.name)) {
      setError(`Unsupported file type. Upload one of: ${ACCEPTED.join(', ')}`)
      return
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError(`"${file.name}" is ${(file.size / 1024 / 1024).toFixed(1)}MB — the limit is 25MB.`)
      return
    }

    setFileName(file.name)
    setBusy('analyzing')
    setAnalysis(null)
    try {
      const result = await analyzeDeck(file, {
        eventId: EVENT_ID,
        submissionId: submissionId.trim() || undefined,
      })
      setAnalysis(result)
      refreshHistory()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(null)
    }
  }, [submissionId, refreshHistory])

  const loadFromHistory = useCallback(async (analysisId) => {
    setError(null)
    setBusy('loading')
    try {
      const result = await getAnalysis(analysisId)
      setAnalysis(result)
      setFileName(result.deck?.filename ?? null)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(null)
    }
  }, [])

  const rerun = useCallback(async () => {
    if (!analysis?.deck_id) return
    setError(null)
    setBusy('reanalyzing')
    try {
      const result = await reanalyzeDeck(analysis.deck_id)
      setAnalysis(result)
      refreshHistory()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(null)
    }
  }, [analysis, refreshHistory])

  const handleDrop = useCallback((event) => {
    event.preventDefault()
    setDragOver(false)
    const file = event.dataTransfer.files?.[0]
    if (file) runAnalysis(file)
  }, [runAnalysis])

  const handleSelect = (event) => {
    const file = event.target.files?.[0]
    if (file) runAnalysis(file)
    event.target.value = ''  // allow re-selecting the same file
  }

  const textOnlyMode = capabilities && !capabilities.pptx_to_pdf_conversion

  return (
    <div className="view-enter space-y-6">
      {/* Upload panel */}
      <div className={`rounded-2xl border p-6 ${
        G ? 'bg-[#0f172a] text-white border-white/10 shadow-xl' : 'bg-white text-slate-900 border-slate-200 shadow-md'
      }`}>
        <h2 className="mb-1 text-xl font-black">AI Pitch Deck Analyzer</h2>
        <p className={`mb-4 text-xs ${G ? 'text-slate-300' : 'font-medium text-slate-600'}`}>
          Multimodal deck analysis with anchored-rubric scoring, problem-solution drift detection and
          template plagiarism auditing.
        </p>

        <div
          className={`relative rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
            busy === 'analyzing' ? 'cursor-wait opacity-70' : 'cursor-pointer'
          } ${
            dragOver
              ? 'border-indigo-500 bg-indigo-500/10'
              : G ? 'border-white/20 bg-white/5 hover:border-indigo-400' : 'border-slate-300 bg-slate-50 hover:border-indigo-500'
          }`}
          onDragOver={e => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => busy !== 'analyzing' && inputRef.current?.click()}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click() }}
          role="button"
          tabIndex={0}
          aria-label="Upload a pitch deck for analysis"
          aria-busy={busy === 'analyzing'}
        >
          {busy === 'analyzing' ? (
            <>
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-indigo-400" />
              <p className="mt-2 text-xs font-bold text-indigo-400">Analyzing {fileName}…</p>
              <p className="mt-1 text-[11px] text-slate-400">
                Converting, extracting layout, then one multimodal pass. Usually 15–40 seconds.
              </p>
            </>
          ) : (
            <>
              <Upload className="mx-auto h-8 w-8 text-indigo-400" />
              <p className={`mt-2 text-xs font-bold ${G ? 'text-white' : 'text-slate-900'}`}>
                Drop a deck here or click to browse
              </p>
              <p className="mt-1 text-[11px] text-slate-400">Max 25MB · .pdf, .ppt, .pptx</p>
              {fileName && !analysis && (
                <p className="mt-2 flex items-center justify-center gap-1 text-xs font-bold text-indigo-400">
                  <FileText className="h-4 w-4" /> {fileName}
                </p>
              )}
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED.join(',')}
            onChange={handleSelect}
            className="hidden"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="flex-1 min-w-[200px]">
            <span className="mb-1.5 block text-[10px] font-extrabold uppercase text-slate-400">
              Submission ID (optional)
            </span>
            <input
              type="text"
              value={submissionId}
              onChange={e => setSubmissionId(e.target.value)}
              placeholder="e.g. team-midnight-ciphers"
              className={`w-full rounded-xl border p-2.5 text-xs font-medium outline-none focus:border-indigo-500 ${
                G ? 'border-white/15 bg-white/5 text-white placeholder:text-slate-500'
                  : 'border-slate-300 bg-slate-50 text-slate-900 placeholder:text-slate-400'
              }`}
            />
          </label>
          {analysis && (
            <button
              onClick={rerun}
              disabled={busy !== null}
              className="btn-solid-white flex items-center gap-2 px-4 py-2.5 text-xs font-extrabold"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busy === 'reanalyzing' ? 'animate-spin' : ''}`} />
              {busy === 'reanalyzing' ? 'Re-scoring…' : 'Re-run scoring'}
            </button>
          )}
        </div>

        {capabilities && (
          <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-slate-500">
            <Info className="mt-px h-3 w-3 shrink-0" />
            {textOnlyMode
              ? 'LibreOffice not detected: PowerPoint decks are analysed from extracted text and layout metadata, not rendered visuals.'
              : 'PowerPoint decks are converted to PDF, so slide layout and diagrams are analysed alongside the text.'}
          </p>
        )}

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-600">
            <AlertCircle className="mt-px h-4 w-4 shrink-0" />
            <div>
              <p className="font-extrabold">Analysis failed</p>
              <p className="mt-0.5 leading-relaxed">{error}</p>
            </div>
          </div>
        )}

        {/* Previously analysed decks */}
        {history.length > 0 && (
          <div className="mt-5 border-t border-slate-500/20 pt-4">
            <p className="mb-2 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              <History className="h-3.5 w-3.5" /> Previously analysed
            </p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {history.map(item => (
                <button
                  key={item.id}
                  onClick={() => loadFromHistory(item.id)}
                  disabled={busy !== null}
                  className={`rounded-xl border p-3 text-left transition-all disabled:opacity-50 ${
                    analysis?.id === item.id
                      ? 'border-indigo-500 bg-indigo-500/15'
                      : G ? 'border-white/10 bg-white/5 hover:bg-white/10' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[11px] font-extrabold text-indigo-500">
                      {item.submission_id || 'unlinked'}
                    </span>
                    <span className="shrink-0 text-xs font-black">{item.overall_score}</span>
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-500">
                    {item.flag_count} flag{item.flag_count === 1 ? '' : 's'} ·{' '}
                    {new Date(item.analyzed_at).toLocaleString()}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {busy === 'loading' && (
        <div className="flex items-center justify-center gap-2 py-8 text-xs font-bold text-indigo-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading analysis…
        </div>
      )}

      {analysis && busy !== 'analyzing' && <AnalysisResult analysis={analysis} darkMode={G} />}

      {!analysis && !busy && !error && (
        <div className={`rounded-2xl border border-dashed p-10 text-center ${
          G ? 'border-white/10 text-slate-400' : 'border-slate-300 text-slate-500'
        }`}>
          <Sparkles className="mx-auto h-6 w-6 text-indigo-400" />
          <p className="mt-2 text-xs font-bold">No analysis loaded</p>
          <p className="mt-1 text-[11px]">Upload a deck above, or open one you analysed earlier.</p>
        </div>
      )}
    </div>
  )
}
