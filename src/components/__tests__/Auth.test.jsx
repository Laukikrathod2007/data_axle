import '@testing-library/jest-dom'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import LoginGate from '../LoginGate'
import Navbar from '../Navbar'
import { AuthProvider, useAuth } from '../../context/AuthContext'

describe('LoginGate', () => {
  it('renders email, password and GitHub sign-in affordances', () => {
    render(<LoginGate onBack={vi.fn()} />)
    expect(screen.getByText('Sign in to TalentIQ')).toBeInTheDocument()
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Password/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Continue with GitHub/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Sign in$/ })).toBeInTheDocument()
  })

  it('toggles between sign-in and sign-up modes', () => {
    render(<LoginGate onBack={vi.fn()} />)
    fireEvent.click(screen.getByText(/Need an account\? Sign up/))
    expect(screen.getByRole('button', { name: /Create account/i })).toBeInTheDocument()
  })

  it('blocks submit when fields are empty', () => {
    render(<LoginGate onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/ }))
    expect(screen.getByRole('alert')).toHaveTextContent(/required/i)
  })
})

describe('AuthContext', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.history.replaceState(null, '', '/')
  })

  afterEach(() => {
    window.history.replaceState(null, '', '/')
  })

  it('is disabled and renders children when Supabase env vars are absent', () => {
    function Probe() {
      const { authEnabled, user, loading } = useAuth()
      return <div data-testid="probe">{`${authEnabled}|${Boolean(user)}|${loading}`}</div>
    }
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>
    )
    expect(screen.getByTestId('probe')).toHaveTextContent('false|false|false')
  })

  it('keeps the Navbar anonymous (demo mode) without a session', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ status: 'healthy', service: 'TalentIQ' }) })
    )
    render(
      <AuthProvider>
        <Navbar activeView="profile" setActiveView={vi.fn()} roleMode="applicant" darkMode={false} />
      </AuthProvider>
    )
    expect(screen.getByText('TalentIQ')).toBeInTheDocument()
    expect(screen.queryByTitle('Sign out')).not.toBeInTheDocument()
    vi.unstubAllGlobals()
  })
})
