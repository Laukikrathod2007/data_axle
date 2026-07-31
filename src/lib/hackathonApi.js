/** Module 11 — Hackathon-to-Hiring Pipeline API client. */

import { getJson, patchJson, postJson, query } from './api'

const H = '/hackathon'

export function getCapabilities() {
  return getJson(`${H}/capabilities`)
}

export function listEvents({ limit = 50 } = {}) {
  return getJson(`${H}/events${query({ limit })}`)
}

export function createEvent({ slug, name, organizer, description }) {
  return postJson(`${H}/events`, { slug, name, organizer: organizer || '', description: description || '' })
}

export function listSubmissions(eventRef) {
  return getJson(`${H}/events/${eventRef}/submissions`)
}

export function createSubmission(eventRef, payload) {
  return postJson(`${H}/events/${eventRef}/submissions`, {
    submission_key: payload.submissionKey,
    team_name: payload.teamName,
    project_title: payload.projectTitle || '',
    problem_statement: payload.problemStatement || '',
    solution_summary: payload.solutionSummary || '',
    tech_stack: payload.techStack || '',
    repo_url: payload.repoUrl || '',
    demo_url: payload.demoUrl || '',
  })
}

export function getSubmissionScore(submissionRef) {
  return getJson(`${H}/submissions/${submissionRef}/score`)
}

export function addMember(submissionRef, { candidateId, displayName, claimedRole, githubUsername, consent }) {
  return postJson(`${H}/submissions/${submissionRef}/members`, {
    candidate_id: candidateId,
    display_name: displayName || '',
    claimed_role: claimedRole || '',
    github_username: githubUsername || '',
    consent_to_share: Boolean(consent),
  })
}

export function setConsent(submissionRef, candidateId, consent) {
  return patchJson(`${H}/submissions/${submissionRef}/members/${candidateId}/consent`, {
    consent_to_share: consent,
  })
}

export function rankEvent(eventRef) {
  return postJson(`${H}/events/${eventRef}/rank`)
}

export function getLeaderboard(eventRef, { recruiterView = false } = {}) {
  return getJson(`${H}/events/${eventRef}/leaderboard${query({ recruiter_view: recruiterView })}`)
}

export function getTopPerformers(eventRef, { limit = 10 } = {}) {
  return getJson(`${H}/events/${eventRef}/top-performers${query({ limit })}`)
}

export function refreshAuthenticity(submissionRef) {
  return postJson(`${H}/submissions/${submissionRef}/refresh-authenticity`)
}

export function draftOffer(submissionRef, { candidateId, roleTitle, company, recruiterNotes }) {
  return postJson(`${H}/submissions/${submissionRef}/offer`, {
    candidate_id: candidateId,
    role_title: roleTitle,
    company,
    recruiter_notes: recruiterNotes || null,
  })
}

export function listOffers({ candidateId, status, limit = 50 } = {}) {
  return getJson(`${H}/offers${query({ candidate_id: candidateId, status, limit })}`)
}

export function updateOfferStatus(offerId, status) {
  return patchJson(`${H}/offers/${offerId}`, { status })
}

export const OFFER_STATUS_TONE = {
  draft: 'grey',
  approved: 'blue',
  sent: 'green',
  discarded: 'red',
}

export const COMPONENT_LABELS = {
  pitch: 'Pitch quality',
  technical_execution: 'Technical execution',
  verified_skills: 'Verified skills',
}
