/** Module 9 — Pitch Intelligence API client. */

import { getJson, postForm, query, request } from './api'

const P = '/pitch'

export function getCapabilities() {
  return getJson(`${P}/capabilities`)
}

export function analyzeDeck(file, { submissionId, candidateId, eventId, contextNotes } = {}) {
  const form = new FormData()
  form.append('file', file)
  if (submissionId) form.append('submission_id', submissionId)
  if (candidateId) form.append('candidate_id', candidateId)
  if (eventId) form.append('event_id', eventId)
  if (contextNotes) form.append('context_notes', contextNotes)
  return postForm(`${P}/analyze`, form)
}

export function listAnalyses({ eventId, submissionId, limit = 20 } = {}) {
  return getJson(`${P}/analyses${query({ event_id: eventId, submission_id: submissionId, limit })}`)
}

export function getAnalysis(analysisId) {
  return getJson(`${P}/analyses/${analysisId}`)
}

export function reanalyzeDeck(deckId) {
  return request(`${P}/decks/${deckId}/reanalyze`, { method: 'POST', body: new FormData() })
}

export function getDeckSlides(deckId) {
  return getJson(`${P}/decks/${deckId}/slides`)
}

export function listSignals({ submissionId, eventId } = {}) {
  return getJson(`${P}/signals${query({ submission_id: submissionId, event_id: eventId })}`)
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
