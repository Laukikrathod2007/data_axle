import { supabase, AUTH_ENABLED } from './supabaseClient'

export const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')

export function apiUrl(path) {
  return `${API_ORIGIN}${path}`
}

function targetsTalentIQApi(url) {
  if (!url) return false
  if (API_ORIGIN) return url.startsWith(API_ORIGIN)
  // Same-origin dev/prod deployments (Vite proxy / SPA rewrites).
  return url.startsWith('/api/') || url.startsWith(`${window.location.origin}/api/`)
}

// Attach the Supabase session bearer token to every TalentIQ API request.
// Installed once from src/main.jsx; no component needs to change its fetch calls.
export function installAuthFetch() {
  if (!AUTH_ENABLED || typeof window === 'undefined' || window.__talentiqAuthFetchInstalled) return
  window.__talentiqAuthFetchInstalled = true

  const nativeFetch = window.fetch.bind(window)

  window.fetch = async (input, init) => {
    try {
      const url = typeof input === 'string' ? input : (input && input.url) ? input.url : String(input)
      if (targetsTalentIQApi(url)) {
        const { data } = await supabase.auth.getSession()
        const token = data?.session?.access_token
        if (token) {
          const headers = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined))
          headers.set('Authorization', `Bearer ${token}`)
          if (input instanceof Request) {
            return nativeFetch(new Request(input, { headers }), init)
          }
          return nativeFetch(input, { ...(init || {}), headers })
        }
      }
    } catch {
      // Never let auth header injection break an API call.
    }
    return nativeFetch(input, init)
  }
}
