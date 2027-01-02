import { NavLink, Outlet, Link } from 'react-router-dom'
import {
  Ticket, Car, ShieldCheck, Bell, Star, User, Settings, HelpCircle, PlusCircle,
} from 'lucide-react'
import Img from '../../components/Img'
import { Badge, Button } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'

const NAV_ITEMS = [
  { to: '/dashboard/bookings', label: 'My bookings', icon: Ticket },
  { to: '/dashboard/rides', label: 'My rides', icon: Car },
  { to: '/dashboard/vehicles', label: 'Vehicles & docs', icon: ShieldCheck },
  { to: '/dashboard/verification', label: 'Verification status', icon: ShieldCheck },
  { to: '/dashboard/notifications', label: 'Notifications', icon: Bell },
  { to: '/dashboard/reviews', label: 'Ratings & reviews', icon: Star },
  { to: '/dashboard/profile', label: 'Profile', icon: User },
  { to: '/dashboard/settings', label: 'Account settings', icon: Settings },
  { to: '/help', label: 'Help & support', icon: HelpCircle },
]

export default function DashboardLayout() {
  const { user } = useAuth()

  const linkClass = ({ isActive }) =>
    `flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive ? 'bg-teal-900 text-white shadow-sm' : 'text-ink-600 hover:bg-teal-50 hover:text-teal-900'
    }`

  return (
    <div className="grid gap-6 lg:grid-cols-[248px_1fr]">
      <aside className="space-y-4">
        <div className="rounded-2xl border border-ink-900/10 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <Img src={user?.avatar} alt="" className="h-12 w-12 rounded-full object-cover" />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-ink-900">{user?.name}</p>
              <p className="truncate text-xs text-ink-400">{user?.email}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <Badge tone={user?.verified ? 'green' : 'gold'}>
              {user?.verified ? 'Verified member' : 'Unverified'}
            </Badge>
            <span className="text-xs font-medium text-ink-400">{user?.trips || 0} trips</span>
          </div>
          <Link to="/offer-ride" className="mt-3 block">
            <Button className="w-full"><PlusCircle size={15} /> Offer a ride</Button>
          </Link>
        </div>

        <nav
          aria-label="Account navigation"
          className="flex gap-1 overflow-x-auto rounded-2xl border border-ink-900/10 bg-white p-2 shadow-sm lg:flex-col"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
                <Icon size={16} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>
      </aside>

      <section className="min-w-0">
        <Outlet />
      </section>
    </div>
  )
}
