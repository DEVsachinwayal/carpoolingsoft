import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Car, Bike, Menu, X, UserCircle, LogOut, ShieldCheck, Sparkles } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Button } from './ui'

const publicLinks = [
  { to: '/search', label: 'Find a ride' },
  { to: '/carpooling', label: 'Carpooling' },
  { to: '/bikepooling', label: 'Bikepooling' },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/safety', label: 'Safety' },
  { to: '/about', label: 'About' },
  { to: '/help', label: 'Help' },
]

export default function Layout() {
  const [open, setOpen] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    setOpen(false)
    navigate('/')
  }

  const linkClass = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive ? 'bg-teal-50 text-teal-900' : 'text-ink-600 hover:text-teal-900'}`

  const nav = (
    <nav className="flex flex-col gap-1 lg:flex-row lg:items-center">
      {publicLinks.map((l) => (
        <NavLink key={l.to} to={l.to} className={linkClass} onClick={() => setOpen(false)}>{l.label}</NavLink>
      ))}
      {user?.role === 'admin' && (
        <NavLink to="/admin" className={linkClass} onClick={() => setOpen(false)}>Admin</NavLink>
      )}
    </nav>
  )

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-ink-900/10 bg-cream/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2" aria-label="MULUKH home">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-900 text-white">
              <Car size={18} aria-hidden="true" />
            </span>
            <span className="font-display text-xl font-bold tracking-tight text-teal-900">MULUKH</span>
          </Link>

          <div className="ml-auto hidden lg:block">{nav}</div>

          <div className="ml-auto hidden items-center gap-2 lg:ml-4 lg:flex">
            <Link to="/ai-search" className="inline-flex items-center gap-1.5 rounded-xl border border-teal-900/20 px-3 py-2 text-sm font-medium text-teal-900 transition hover:bg-teal-50">
              <Sparkles size={15} aria-hidden="true" /> AI search
            </Link>
            {user ? (
              <>
                <Link to={user.role === 'admin' ? '/admin' : '/dashboard'} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-teal-900 transition hover:bg-teal-50">
                  <UserCircle size={17} aria-hidden="true" /> {user.name.split(' ')[0]}
                </Link>
                <Button variant="ghost" onClick={handleLogout} aria-label="Log out"><LogOut size={16} aria-hidden="true" /></Button>
              </>
            ) : (
              <>
                <Link to="/login"><Button variant="outline">Log in</Button></Link>
                <Link to="/register"><Button>Sign up</Button></Link>
              </>
            )}
          </div>

          <button
            className="ml-auto rounded-lg p-2 text-teal-900 lg:hidden"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {open && (
          <div className="border-t border-ink-900/10 bg-cream px-4 pb-4 pt-2 lg:hidden">
            {nav}
            <div className="mt-3 flex flex-col gap-2 border-t border-ink-900/10 pt-3">
              <Link to="/ai-search" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-teal-900" onClick={() => setOpen(false)}>
                <Sparkles size={15} aria-hidden="true" /> AI search (demo)
              </Link>
              {user ? (
                <>
                  <Link to={user.role === 'admin' ? '/admin' : '/dashboard'} className="rounded-lg px-3 py-2 text-sm font-medium text-teal-900" onClick={() => setOpen(false)}>Dashboard</Link>
                  <Button variant="outline" onClick={handleLogout}>Log out</Button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setOpen(false)}><Button variant="outline" className="w-full">Log in</Button></Link>
                  <Link to="/register" onClick={() => setOpen(false)}><Button className="w-full">Sign up</Button></Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{<Outlet />}</main>

      <footer className="mt-8 border-t border-ink-900/10 bg-teal-950 text-teal-100">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <Car size={18} aria-hidden="true" /> MULUKH
            </p>
            <p className="mt-2 text-sm text-teal-200/80">Share seats, split costs. Made for the way India travels.</p>
          </div>
          <div>
            <p className="font-display text-sm font-semibold text-white">Travel</p>
            <ul className="mt-2 space-y-1.5 text-sm">
              <li><Link to="/carpooling" className="hover:text-white">Carpooling</Link></li>
              <li><Link to="/bikepooling" className="hover:text-white">Bikepooling</Link></li>
              <li><Link to="/search" className="hover:text-white">Find a ride</Link></li>
              <li><Link to="/publish" className="hover:text-white">Publish a ride</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-display text-sm font-semibold text-white">Company</p>
            <ul className="mt-2 space-y-1.5 text-sm">
              <li><Link to="/about" className="hover:text-white">About</Link></li>
              <li><Link to="/safety" className="hover:text-white">Safety</Link></li>
              <li><Link to="/help" className="hover:text-white">Help & FAQs</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-display text-sm font-semibold text-white">Legal</p>
            <ul className="mt-2 space-y-1.5 text-sm">
              <li><Link to="/terms" className="hover:text-white">Terms</Link></li>
              <li><Link to="/privacy" className="hover:text-white">Privacy</Link></li>
            </ul>
            <p className="mt-4 flex items-center gap-1.5 text-xs text-teal-200/70">
              <Bike size={13} aria-hidden="true" /> No parcel or goods delivery. People only.
            </p>
          </div>
        </div>
        <div className="border-t border-teal-900/50 py-4 text-center text-xs text-teal-200/60">
          © {new Date().getFullYear()} MULUKH. Demo build. Login, payments, verification and AI search are simulations.
        </div>
      </footer>
    </div>
  )
}
