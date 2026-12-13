import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { UserPlus } from 'lucide-react'
import PageIntro from '../components/PageIntro.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleChange = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setBusy(true)
    const result = await register({
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      phone: form.phone,
      password: form.password,
    })
    setBusy(false)

    if (!result.ok) {
      setError(result.error)
      return
    }

    navigate('/dashboard', { replace: true })
  }

  return (
    <>
      <PageIntro
        eyebrow="Create an account"
        title="Join SKYWAY"
        description="Your password is salted and hashed with bcrypt on the server, and your session is secured with JSON Web Tokens (JWT)."
      />

      <section className="section">
        <div className="container-page max-w-lg">
          <div className="card p-6 md:p-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-first" className="field-label">
                    First name
                  </label>
                  <input
                    id="reg-first"
                    type="text"
                    required
                    value={form.firstName}
                    onChange={handleChange('firstName')}
                    className="field-control"
                  />
                </div>
                <div>
                  <label htmlFor="reg-last" className="field-label">
                    Last name
                  </label>
                  <input
                    id="reg-last"
                    type="text"
                    required
                    value={form.lastName}
                    onChange={handleChange('lastName')}
                    className="field-control"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-email" className="field-label">
                  Email address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  onChange={handleChange('email')}
                  className="field-control"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label htmlFor="reg-phone" className="field-label">
                  Mobile phone (optional)
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  value={form.phone}
                  onChange={handleChange('phone')}
                  className="field-control"
                  placeholder="+92 300 0000000"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-password" className="field-label">
                    Password (min 8 chars)
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={handleChange('password')}
                    className="field-control"
                  />
                </div>
                <div>
                  <label htmlFor="reg-confirm" className="field-label">
                    Confirm password
                  </label>
                  <input
                    id="reg-confirm"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={form.confirmPassword}
                    onChange={handleChange('confirmPassword')}
                    className="field-control"
                  />
                </div>
              </div>

              {error && (
                <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger">
                  {error}
                </p>
              )}

              <button type="submit" disabled={busy} className="btn btn-primary w-full">
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                {busy ? 'Creating account...' : 'Create account'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-muted">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-sky-brand-600 hover:underline">
                Log in
              </Link>
            </p>
          </div>
        </div>
      </section>
    </>
  )
}
