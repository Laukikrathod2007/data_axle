/** Module 10 — Trust & Git-Forensics Fraud Guard API client. */

import { getJson, postForm, postJson, query } from './api'

const T = '/trust'

export function getCapabilities() {
  return getJson(`${T}/capabilities`)
}

export function runGitForensics({ repo, candidateId, submissionId, maxCommits }) {
  return postJson(`${T}/git-forensics`, {
    repo,
    candidate_id: candidateId || null,
    submission_id: submissionId || null,
    max_commits: maxCommits || null,
  })
}

export function listGitForensics({ candidateId, repo, limit = 20 } = {}) {
  return getJson(`${T}/git-forensics${query({ candidate_id: candidateId, repo, limit })}`)
}

export function verifyCertificate(file, { candidateId, issuer, credentialId, title, holder } = {}) {
  const form = new FormData()
  form.append('file', file)
  if (candidateId) form.append('candidate_id', candidateId)
  if (issuer) form.append('issuer', issuer)
  if (credentialId) form.append('credential_id', credentialId)
  if (title) form.append('title', title)
  if (holder) form.append('holder', holder)
  return postForm(`${T}/certificates`, form)
}

export function listCertificates({ candidateId, status, limit = 50 } = {}) {
  return getJson(`${T}/certificates${query({ candidate_id: candidateId, status, limit })}`)
}

export function listIssuers() {
  return getJson(`${T}/certificates/issuers`)
}

export function scanDuplicates({ candidateId, fullName, email, phone, githubUsername, resumeText }) {
  return postJson(`${T}/duplicate-scan`, {
    candidate_id: candidateId,
    full_name: fullName || null,
    email: email || null,
    phone: phone || null,
    github_username: githubUsername || null,
    resume_text: resumeText || null,
  })
}

export function recomputeAuthenticity(candidateId, { withSummary = false } = {}) {
  return postJson(`${T}/candidates/${candidateId}/authenticity${query({ with_summary: withSummary })}`)
}

export function getAuthenticity(candidateId) {
  return getJson(`${T}/candidates/${candidateId}/authenticity`)
}

export function listCandidateSignals(candidateId, { severity, module } = {}) {
  return getJson(`${T}/candidates/${candidateId}/signals${query({ severity, module })}`)
}

export function getOverview({ limit = 20 } = {}) {
  return getJson(`${T}/overview${query({ limit })}`)
}

/** Severity -> hr-badge modifier. */
export const SEVERITY_TONE = {
  critical: 'red',
  warning: 'amber',
  info: 'blue',
  ok: 'green',
}

export const RISK_TONE = {
  clear: 'green',
  low: 'blue',
  medium: 'amber',
  high: 'red',
}

export const CERT_STATUS_LABEL = {
  verified: 'Verified by issuer',
  contradicted: 'Not found at issuer',
  verifier_inconclusive: 'Inconclusive — manual review',
  verifier_unreachable: 'Verifier unreachable',
  unverifiable: 'No public verifier',
  duplicate_hash: 'Same file as another candidate',
}

export const CERT_STATUS_TONE = {
  verified: 'green',
  contradicted: 'red',
  duplicate_hash: 'red',
  verifier_inconclusive: 'amber',
  verifier_unreachable: 'grey',
  unverifiable: 'grey',
}
