import { useEffect, useState } from 'react'
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, LogOut, UserRound, Shield } from 'lucide-react'
import Logo from './Logo.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useSocket } from '../context/SocketContext.jsx'

const baseNavItems = [
  { to: '/', label: 'Home', end: true },
  { to: '/flights', label: 'Book Flights' },
  { to: '/dashboard', label: 'My Bookings' },
  { to: '/destinations', label: 'Destinations' },
  { to: '/about', label: 'About Us' },
]

function desktopLinkClass({ isActive }) {
  return [
    'rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150',
    isActive ? 'text-navy-900 bg-navy-50' : 'text-navy-600 hover:text-navy-900 hover:bg-navy-50',
  ].join(' ')
}

function mobileLinkClass({ isActive }) {
  return [
    'block rounded-lg px-3 py-3 text-base font-medium',
    isActive ? 'bg-navy-50 text-navy-900' : 'text-navy-700 hover:bg-navy-50',
  ].join(' ')
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, isAdmin, logout } = useAuth()
  const { connected, connectedClients } = useSocket()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  const navItems = isAdmin
    ? [...baseNavItems, { to: '/admin', label: 'Staff Portal' }]
    : baseNavItems

  const [lastPath, setLastPath] = useState(pathname)
  if (pathname !== lastPath) {
    setLastPath(pathname)
    setMenuOpen(false)
  }

  useEffect(() => {
    if (!menuOpen) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  const handleLogout = () => {
    logout()
    setMenuOpen(false)
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <nav className="container-page flex h-16 items-center justify-between gap-4 md:h-[72px]" aria-label="Main">
        <div className="flex items-center gap-3">
          <Logo onClick={() => setMenuOpen(false)} />
          <span
            title={connected ? `${connectedClients} live client(s) connected via WebSockets` : 'Offline'}
            className="hidden items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-navy-700 xl:inline-flex"
          >
            <span
              className={`h-2 w-2 rounded-full ${connected ? 'bg-emerald-500' : 'bg-navy-300'}`}
              aria-hidden="true"
            />
            {connected ? `Live · ${connectedClients} online` : 'Connecting'}
          </span>
        </div>

        <ul className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => (
            <li key={item.to}>
              <NavLink to={item.to} end={item.end} className={desktopLinkClass}>
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <>
              <Link to={isAdmin ? '/admin' : '/dashboard'} className="btn btn-ghost">
                {isAdmin ? (
                  <Shield className="h-4 w-4 text-sky-brand-600" aria-hidden="true" />
                ) : (
                  <UserRound className="h-4 w-4" aria-hidden="true" />
                )}
                {user.firstName}
              </Link>
              <button type="button" onClick={handleLogout} className="btn btn-outline">
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary">
                Sign Up
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-navy-900 hover:bg-navy-50 lg:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
        </button>
      </nav>

      {menuOpen && (
        <div id="mobile-menu" className="border-t border-line bg-white lg:hidden">
          <div className="container-page py-3">
            <ul className="space-y-1">
              {navItems.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} end={item.end} className={mobileLinkClass}>
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-4 pb-2">
              {user ? (
                <>
                  <Link to="/dashboard" className="btn btn-outline">
                    <UserRound className="h-4 w-4" aria-hidden="true" />
                    {user.firstName}
                  </Link>
                  <button type="button" onClick={handleLogout} className="btn btn-primary">
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn-outline">
                    Login
                  </Link>
                  <Link to="/register" className="btn btn-primary">
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
