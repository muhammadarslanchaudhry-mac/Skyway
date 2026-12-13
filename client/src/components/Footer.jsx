import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CircleAlert, CircleCheck, Mail, MapPin, Phone } from 'lucide-react'
import Logo from './Logo.jsx'

const linkGroups = [
  {
    title: 'Book',
    links: [
      { to: '/flights', label: 'Search flights' },
      { to: '/#offers', label: 'Featured offers' },
      { to: '/destinations', label: 'Destinations' },
    ],
  },
  {
    title: 'Your account',
    links: [
      { to: '/login', label: 'Log in' },
      { to: '/register', label: 'Create an account' },
      { to: '/dashboard', label: 'My bookings' },
    ],
  },
  {
    title: 'Company',
    links: [
      { to: '/about', label: 'About us' },
      { to: '/#why-skyway', label: 'Why SKYWAY' },
    ],
  },
]

// Read once when the module loads; the year does not need to update mid-visit.
const YEAR = new Date().getFullYear()

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function NewsletterForm() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState({ type: 'idle', message: '' })

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!EMAIL_PATTERN.test(email.trim())) {
      setStatus({ type: 'error', message: 'Enter a valid email address, like name@example.com.' })
      return
    }
    // Demo only: the address stays in the browser and no email is sent.
    setStatus({ type: 'success', message: `Thanks. Fare alerts will go to ${email.trim()} (demo, no emails are sent).` })
    setEmail('')
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-4">
      <label htmlFor="newsletter-email" className="sr-only">
        Email address
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="newsletter-email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            if (status.type === 'error') setStatus({ type: 'idle', message: '' })
          }}
          aria-invalid={status.type === 'error'}
          aria-describedby="newsletter-status"
          className="h-11 min-w-0 flex-1 rounded-lg border border-navy-700 bg-navy-800 px-3 text-sm text-white placeholder:text-navy-400 focus:border-sky-brand-500 focus:ring-2 focus:ring-sky-brand-500/30 focus:outline-none aria-[invalid=true]:border-red-400"
        />
        <button type="submit" className="btn btn-accent h-11">
          Subscribe
        </button>
      </div>
      <p id="newsletter-status" role="status" className="mt-2 min-h-5 text-xs">
        {status.type === 'error' && (
          <span className="flex items-start gap-1 text-red-300">
            <CircleAlert className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {status.message}
          </span>
        )}
        {status.type === 'success' && (
          <span className="flex items-start gap-1 text-emerald-300">
            <CircleCheck className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {status.message}
          </span>
        )}
      </p>
    </form>
  )
}

export default function Footer() {
  return (
    <footer className="bg-navy-900 text-navy-200">
      <div className="container-page grid gap-10 py-14 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo tone="light" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-navy-300">
            Search fares, compare cabins and keep every trip in one account.
          </p>
          <ul className="mt-6 space-y-3 text-sm">
            <li>
              <a href="mailto:support@skyway.example" className="flex items-center gap-2.5 hover:text-white">
                <Mail className="h-4 w-4 text-sky-brand-200" aria-hidden="true" />
                support@skyway.example
              </a>
            </li>
            <li>
              <a href="tel:+924200000000" className="flex items-center gap-2.5 hover:text-white">
                <Phone className="h-4 w-4 text-sky-brand-200" aria-hidden="true" />
                +92 42 0000 0000
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 text-sky-brand-200" aria-hidden="true" />
              Lahore, Pakistan
            </li>
          </ul>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-4">
          {linkGroups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="text-sm font-semibold text-white">{group.title}</h2>
              <ul className="mt-4 space-y-3 text-sm">
                {group.links.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="lg:col-span-4">
          <h2 className="text-sm font-semibold text-white">Fare alerts</h2>
          <p className="mt-2 text-sm text-navy-300">Get an email when prices drop on popular routes.</p>
          <NewsletterForm />
        </div>
      </div>

      <div className="border-t border-navy-800">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-navy-400 md:flex-row md:items-center md:justify-between">
          <p>
            © {YEAR} SKYWAY. University project by M. Arsalan (70209131). Demonstration only: no real bookings or
            payments are made.
          </p>
          <p>
            Photos from{' '}
            <a href="https://unsplash.com" target="_blank" rel="noreferrer" className="underline hover:text-white">
              Unsplash
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}
