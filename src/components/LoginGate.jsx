import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

// Full-screen sign in / sign up gate. Rendered by App only when Supabase auth
// is configured (VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY) and there is no session.
export default function LoginGate({ onBack }) {
  const { signIn, signUp, signInWithGitHub } = useAuth()
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    setError(null)
    if (!email.trim() || !password) {
      setError('Email and password are required.')
      return
    }
    setBusy(true)
    try {
      const message = mode === 'signup' ? await signUp(email.trim(), password) : await signIn(email.trim(), password)
      if (message) setError(message)
    } catch (err) {
      setError(err?.message || 'Authentication failed. Please retry.')
    } finally {
      setBusy(false)
    }
  }

  const github = async () => {
    if (busy) return
    setError(null)
    setBusy(true)
    try {
      const message = await signInWithGitHub()
      if (message) setError(message)
    } catch (err) {
      setError(err?.message || 'GitHub sign-in failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#04080f] px-4 py-10 font-sans">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.03] p-8 shadow-2xl backdrop-blur-xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#085c3e] text-[12px] font-black text-[#c4dc16]">
            IQ
          </div>
          <div>
            <h1 className="text-lg font-extrabold leading-none text-white">Sign in to TalentIQ</h1>
            <p className="mt-1 text-[11px] text-slate-400">Applicant Portal & Recruiter Studio</p>
          </div>
        </div>

        <button
          type="button"
          onClick={github}
          disabled={busy}
          className="mb-5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white px-4 py-2.5 text-sm font-bold text-[#0f0f0f] transition hover:bg-slate-100 disabled:opacity-60"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4 fill-current">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A7.995 7.995 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
          </svg>
          Continue with GitHub
        </button>

        <div className="mb-5 flex items-center gap-3">
          <span className="h-px flex-1 bg-white/10" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">or</span>
          <span className="h-px flex-1 bg-white/10" />
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-emerald-500/50 focus:outline-none"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label htmlFor="login-password" className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-emerald-500/50 focus:outline-none"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] font-medium text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-[#085c3e] px-4 py-2.5 text-sm font-extrabold text-[#c4dc16] transition hover:bg-[#0a724e] disabled:opacity-60"
          >
            {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between text-[12px]">
          <button
            type="button"
            onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(null) }}
            className="font-bold text-emerald-400 hover:text-emerald-300"
          >
            {mode === 'signin' ? 'Need an account? Sign up' : 'Already registered? Sign in'}
          </button>
          {onBack && (
            <button type="button" onClick={onBack} className="font-bold text-slate-400 hover:text-slate-200">
              Back to home
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
