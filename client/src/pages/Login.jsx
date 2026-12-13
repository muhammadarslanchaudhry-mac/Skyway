import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LogIn, Shield, UserRound } from 'lucide-react'
import PageIntro from '../components/PageIntro.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from || '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    const result = await login({ email, password })
    setBusy(false)

    if (!result.ok) {
      setError(result.error)
      return
    }

    if (result.user?.role === 'admin' && redirectTo === '/dashboard') {
      navigate('/admin', { replace: true })
    } else {
      navigate(redirectTo, { replace: true })
    }
  }

  const fillDemo = (demoEmail, demoPassword) => {
    setEmail(demoEmail)
    setPassword(demoPassword)
    setError('')
  }

  return (
    <>
      <PageIntro
        eyebrow="Account"
        title="Welcome back"
        description="Sign in with your SKYWAY account to manage bookings, check in online, or access the Staff Operations Portal."
      />

      <section className="section">
        <div className="container-page max-w-md">
          <div className="card p-6 md:p-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="field-label">
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="field-control"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="field-label">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="field-control"
                  placeholder="Enter your password"
                />
              </div>

              {error && (
                <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger">
                  {error}
                </p>
              )}

              <button type="submit" disabled={busy} className="btn btn-primary w-full">
                <LogIn className="h-4 w-4" aria-hidden="true" />
                {busy ? 'Signing in...' : 'Log in'}
              </button>
            </form>

            {/* Quick demo account helpers */}
            <div className="mt-6 border-t border-line pt-5">
              <p className="text-xs font-semibold tracking-wide text-navy-600 uppercase">
                Quick-fill demonstration accounts
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => fillDemo('traveller@skyway.aero', 'Travel123!')}
                  className="btn btn-outline py-2 text-xs"
                >
                  <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                  Customer demo
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('admin@skyway.aero', 'Admin123!')}
                  className="btn btn-outline py-2 text-xs"
                >
                  <Shield className="h-3.5 w-3.5 text-sky-brand-600" aria-hidden="true" />
                  Staff Admin demo
                </button>
              </div>
            </div>

            <p className="mt-6 text-center text-sm text-muted">
              New to SKYWAY?{' '}
              <Link to="/register" className="font-semibold text-sky-brand-600 hover:underline">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </section>
    </>
  )
}
