/**
 * Shared API plumbing for every module client.
 *
 * In dev, Vite proxies /api to the FastAPI backend. In production set
 * VITE_API_BASE_URL to the deployed backend origin.
 */

const BASE = import.meta.env.VITE_API_BASE_URL ?? ''
export const API_ROOT = `${BASE}/api/v1`

/** Unwraps the backend's { error: { code, message, details } } envelope. */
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
    err.details = error?.details ?? null
    throw err
  }
  return payload
}

export async function request(path, options = {}) {
  try {
    return await unwrap(await fetch(`${API_ROOT}${path}`, options))
  } catch (err) {
    // fetch rejects with TypeError when it cannot reach the host at all.
    if (err instanceof TypeError) {
      const offline = new Error('Cannot reach the backend. Is it running on port 8000?')
      offline.code = 'backend_unreachable'
      throw offline
    }
    throw err
  }
}

export function getJson(path) {
  return request(path)
}

export function postJson(path, body) {
  return request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  })
}

export function patchJson(path, body) {
  return request(path, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  })
}

export function postForm(path, formData) {
  return request(path, { method: 'POST', body: formData })
}

export function query(params = {}) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value))
  })
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}
