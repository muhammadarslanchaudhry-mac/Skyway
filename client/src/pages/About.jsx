import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Container, Database, Globe, Radio, ShieldCheck, Server } from 'lucide-react'
import PageIntro from '../components/PageIntro.jsx'
import { healthApi } from '../services/api.js'
import { useSocket } from '../context/SocketContext.jsx'

const pillars = [
  {
    icon: Globe,
    title: 'React 19 Single-Page Client',
    text: 'Responsive HTML5, Tailwind CSS v4 and JavaScript frontend communicating strictly via REST APIs and WebSockets.',
  },
  {
    icon: Server,
    title: 'Node.js & Express API Server',
    text: 'Layered MVC backend with Zod payload validation, centralized error handling, and full CRUD across 5 domain entities.',
  },
  {
    icon: Database,
    title: 'MongoDB Persistence',
    text: 'Mongoose schemas for Users, Flights, Bookings, Destinations, Reviews and Support Messages with atomic seat tracking.',
  },
  {
    icon: Radio,
    title: 'Real-Time Socket.IO Engine',
    text: 'Synchronises live cabin seat holds, flight status/gate updates, online presence and Customer ↔ Staff chat across clients.',
  },
  {
    icon: ShieldCheck,
    title: 'Security & RBAC',
    text: 'Salted bcrypt password hashing, signed JWT authentication, rate-limited auth endpoints, Helmet headers and Admin RBAC.',
  },
  {
    icon: Container,
    title: 'Distributed Docker & CI/CD',
    text: 'Multi-container Docker Compose deployment (Nginx client, Node.js API, MongoDB) verified automatically in GitHub Actions.',
  },
]

export default function About() {
  const { connected, connectedClients } = useSocket()
  const [health, setHealth] = useState(null)

  useEffect(() => {
    healthApi
      .check()
      .then((res) => setHealth(res))
      .catch(() => setHealth({ status: 'unreachable', database: 'disconnected' }))
  }, [])

  return (
    <>
      <PageIntro
        eyebrow="About SKYWAY"
        title="Full-Stack Air Travel Booking System"
        description="Designed and built by M. Arsalan (Student ID 70209131) as a distributed full-stack web engineering project."
      />

      <section className="section">
        <div className="container-page space-y-12">
          {/* Live System Telemetry */}
          <div className="card grid gap-4 p-6 sm:grid-cols-3">
            <div className="rounded-lg bg-surface p-4">
              <p className="text-xs font-semibold text-navy-600 uppercase">API Service</p>
              <p className="mt-1 text-lg font-bold text-navy-900">
                {health?.status === 'healthy' ? 'Healthy (Online)' : 'Checking...'}
              </p>
            </div>
            <div className="rounded-lg bg-surface p-4">
              <p className="text-xs font-semibold text-navy-600 uppercase">MongoDB Status</p>
              <p className="mt-1 text-lg font-bold text-navy-900 capitalize">
                {health?.database || 'Checking...'}
              </p>
            </div>
            <div className="rounded-lg bg-surface p-4">
              <p className="text-xs font-semibold text-navy-600 uppercase">WebSocket Clients</p>
              <p className="mt-1 text-lg font-bold text-navy-900">
                {connected ? `${connectedClients} live session${connectedClients === 1 ? '' : 's'}` : 'Disconnected'}
              </p>
            </div>
          </div>

          {/* Architecture Pillars */}
          <div>
            <p className="eyebrow">Architecture</p>
            <h2 className="section-title">How SKYWAY is engineered</h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {pillars.map(({ icon: Icon, title, text }) => (
                <article key={title} className="card p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-navy-900 text-sky-brand-200">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold">{title}</h3>
                  <p className="mt-2 text-sm text-muted">{text}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="card flex flex-wrap items-center justify-between gap-4 bg-navy-900 p-8 text-white">
            <div>
              <h2 className="text-2xl font-semibold text-white">Ready to test the full booking journey?</h2>
              <p className="mt-2 text-sm text-navy-200">
                Search live flights, pick seats alongside a second tab, or sign in as Staff Admin to broadcast live
                flight status updates.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/flights" className="btn btn-accent">
                Browse flights
              </Link>
              <Link to="/login" className="btn bg-white text-navy-900 hover:bg-navy-50">
                Try demo accounts
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
