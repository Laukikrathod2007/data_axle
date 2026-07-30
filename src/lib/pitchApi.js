/**
 * Module 9 — Pitch Intelligence API client.
 *
 * In dev, Vite proxies /api to the FastAPI backend. In production set
 * VITE_API_BASE_URL to the deployed backend origin.
 */

const BASE = import.meta.env.VITE_API_BASE_URL ?? ''
const PREFIX = `${BASE}/api/v1/pitch`

/** Unwraps the backend's { error: { code, message } } envelope. */
async function unwrap(response) {
  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    const error = payload?.error
    const err = new Error(error?.message || `Request failed with status ${response.status}`)
    err.code = error?.code || 'http_error'
    err.status = response.status
    throw err
  }
  return payload
}

async function request(path, options = {}) {
  try {
    return await unwrap(await fetch(`${PREFIX}${path}`, options))
  } catch (err) {
    if (err instanceof TypeError) {
      const offline = new Error('Cannot reach the analysis backend. Is it running on port 8000?')
      offline.code = 'backend_unreachable'
      throw offline
    }
    throw err
  }
}

export function getCapabilities() {
  return request('/capabilities')
}

export function analyzeDeck(file, { submissionId, candidateId, eventId, contextNotes } = {}) {
  const form = new FormData()
  form.append('file', file)
  if (submissionId) form.append('submission_id', submissionId)
  if (candidateId) form.append('candidate_id', candidateId)
  if (eventId) form.append('event_id', eventId)
  if (contextNotes) form.append('context_notes', contextNotes)

  return request('/analyze', { method: 'POST', body: form })
}

export function listAnalyses({ eventId, submissionId, limit = 20 } = {}) {
  const params = new URLSearchParams({ limit: String(limit) })
  if (eventId) params.set('event_id', eventId)
  if (submissionId) params.set('submission_id', submissionId)
  return request(`/analyses?${params}`)
}

export function getAnalysis(analysisId) {
  return request(`/analyses/${analysisId}`)
}

export function reanalyzeDeck(deckId) {
  return request(`/decks/${deckId}/reanalyze`, { method: 'POST', body: new FormData() })
}

export function getDeckSlides(deckId) {
  return request(`/decks/${deckId}/slides`)
}

export function listSignals({ submissionId, eventId } = {}) {
  const params = new URLSearchParams()
  if (submissionId) params.set('submission_id', submissionId)
  if (eventId) params.set('event_id', eventId)
  return request(`/signals?${params}`)
}

export const AXIS_LABELS = {
  problem_understanding: 'Problem Understanding',
  solution_clarity: 'Solution Clarity',
  business_impact: 'Business Impact',
  innovation: 'Innovation',
  technical_depth: 'Technical Depth',
  feasibility: 'Feasibility',
  presentation_quality: 'Presentation Quality',
}

export const AXIS_SHORT = {
  problem_understanding: 'Problem',
  solution_clarity: 'Solution',
  business_impact: 'Business',
  innovation: 'Innovation',
  technical_depth: 'Technical',
  feasibility: 'Feasibility',
  presentation_quality: 'Delivery',
}

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024
