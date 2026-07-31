/** Module 12 — Hiring Analytics API client. */

import { getJson, patchJson, postJson, query } from './api'

const A = '/analytics'

export function getCapabilities() {
  return getJson(`${A}/capabilities`)
}

export function getDashboard({ jobId } = {}) {
  return getJson(`${A}/dashboard${query({ job_id: jobId })}`)
}

export function getFunnel({ jobId } = {}) {
  return getJson(`${A}/funnel${query({ job_id: jobId })}`)
}

export function getQuality() {
  return getJson(`${A}/quality`)
}

export function getSources() {
  return getJson(`${A}/sources`)
}

export function getTrust() {
  return getJson(`${A}/trust`)
}

export function getSkillDemand({ limit = 15 } = {}) {
  return getJson(`${A}/skill-demand${query({ limit })}`)
}

export function listPipeline({ jobId, candidateId, stage, limit = 200 } = {}) {
  return getJson(
    `${A}/pipeline${query({ job_id: jobId, candidate_id: candidateId, stage, limit })}`
  )
}

export function addToPipeline({ candidateId, jobId, stage, source, submissionKey, changedBy }) {
  return postJson(`${A}/pipeline`, {
    candidate_id: candidateId,
    job_id: jobId,
    stage: stage || 'applied',
    source: source || null,
    submission_key: submissionKey || null,
    changed_by: changedBy || 'recruiter',
  })
}

export function moveStage(candidateId, jobId, stage, { changedBy } = {}) {
  return patchJson(`${A}/pipeline/${candidateId}/${jobId}`, {
    stage,
    changed_by: changedBy || 'recruiter',
  })
}

export function createSnapshot({ withNarrative = false, scope = 'global' } = {}) {
  return postJson(`${A}/snapshots${query({ with_narrative: withNarrative, scope })}`)
}

export function getLatestSnapshot({ scope = 'global' } = {}) {
  return getJson(`${A}/snapshots/latest${query({ scope })}`)
}

export const STAGES = [
  'applied',
  'shortlisted',
  'interview_scheduled',
  'interviewed',
  'offer',
  'hired',
]

export const TERMINAL_STAGES = ['rejected', 'withdrawn']

export const STAGE_LABELS = {
  applied: 'Applied',
  shortlisted: 'Shortlisted',
  interview_scheduled: 'Interview Scheduled',
  interviewed: 'Interviewed',
  offer: 'Offer',
  hired: 'Hired',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
}

export const STAGE_TONE = {
  applied: 'grey',
  shortlisted: 'blue',
  interview_scheduled: 'blue',
  interviewed: 'blue',
  offer: 'amber',
  hired: 'green',
  rejected: 'red',
  withdrawn: 'grey',
}
