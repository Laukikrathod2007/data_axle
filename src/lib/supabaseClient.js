// Supabase client — single source of truth for app-wide authentication.
// Auth is ENABLED only when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are set,
// so local development, tests, and the anonymous demo flow keep working unchanged.
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim()
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()

const PLACEHOLDER_MARKERS = ['your-project', 'your-project-ref', 'your_anon_key', 'your-anon-key']

function looksConfigured(url, key) {
  if (!url || !key) return false
  if (!/^https?:\/\//.test(url)) return false
  return !PLACEHOLDER_MARKERS.some((marker) => url.includes(marker) || key.includes(marker))
}

export const AUTH_ENABLED = looksConfigured(SUPABASE_URL, SUPABASE_ANON_KEY)

export const supabase = AUTH_ENABLED
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null
