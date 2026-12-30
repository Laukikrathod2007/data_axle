import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase, AUTH_ENABLED } from '../lib/supabaseClient'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(AUTH_ENABLED)

  useEffect(() => {
    if (!AUTH_ENABLED) return undefined
    let active = true
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) setSession(data?.session || null)
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    const { data: subscriptionData } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession || null)
    })
    return () => {
      active = false
      subscriptionData?.subscription?.unsubscribe?.()
    }
  }, [])

  const signIn = useCallback(async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error ? error.message : null
  }, [])

  const signUp = useCallback(async (email, password) => {
    const { error } = await supabase.auth.signUp({ email, password })
    return error ? error.message : null
  }, [])

  const signInWithGitHub = useCallback(async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'github',
      options: { redirectTo: window.location.origin },
    })
    return error ? error.message : null
  }, [])

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut()
    } finally {
      setSession(null)
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        authEnabled: AUTH_ENABLED,
        session,
        user: session?.user || null,
        loading,
        signIn,
        signUp,
        signInWithGitHub,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

const FALLBACK_AUTH = {
  authEnabled: false,
  session: null,
  user: null,
  loading: false,
  signIn: async () => null,
  signUp: async () => null,
  signInWithGitHub: async () => null,
  signOut: async () => {},
}

// Safe outside AuthProvider (component tests render Navbar/views standalone).
export function useAuth() {
  return useContext(AuthContext) || FALLBACK_AUTH
}
