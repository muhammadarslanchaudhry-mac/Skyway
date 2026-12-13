import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Radio, X } from 'lucide-react'
import Navbar from './Navbar.jsx'
import Footer from './Footer.jsx'
import LiveSupportDrawer from './LiveSupportDrawer.jsx'
import { useSocket } from '../context/SocketContext.jsx'

function ScrollManager() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView()
    } else {
      window.scrollTo(0, 0)
    }
  }, [pathname, hash])

  return null
}

function LiveToastStack() {
  const { liveAlerts, dismissAlert } = useSocket()
  if (liveAlerts.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="fixed top-20 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
    >
      {liveAlerts.map((alert) => (
        <div
          key={alert.id}
          className="flex items-start gap-3 rounded-lg border border-sky-brand-200 bg-white p-3.5 text-sm shadow-raised"
        >
          <Radio className="mt-0.5 h-4 w-4 shrink-0 text-sky-brand-500" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-navy-900">{alert.title}</p>
            <p className="mt-0.5 text-xs text-muted">{alert.message}</p>
          </div>
          <button
            type="button"
            onClick={() => dismissAlert(alert.id)}
            aria-label="Dismiss notification"
            className="text-navy-400 hover:text-navy-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  )
}

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-navy-900 focus:shadow-raised"
      >
        Skip to main content
      </a>
      <ScrollManager />
      <Navbar />
      <LiveToastStack />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <LiveSupportDrawer />
    </div>
  )
}
