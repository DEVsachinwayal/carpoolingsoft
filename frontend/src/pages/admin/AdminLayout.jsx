import { NavLink, Outlet } from 'react-router-dom'
import {
  LayoutDashboard, Users, Car, ShieldCheck, Route as RouteIcon, Ticket, Flag, MapPin,
} from 'lucide-react'
import { Badge } from '../../components/ui'

const ADMIN_LINKS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/vehicles', label: 'Vehicles', icon: Car },
  { to: '/admin/verification', label: 'Verification', icon: ShieldCheck },
  { to: '/admin/rides', label: 'Rides', icon: RouteIcon },
  { to: '/admin/bookings', label: 'Bookings', icon: Ticket },
  { to: '/admin/complaints', label: 'Complaints', icon: Flag },
  { to: '/admin/regions', label: 'Regions', icon: MapPin },
]

export default function AdminLayout() {
  const linkClass = ({ isActive }) =>
    `flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive ? 'bg-teal-900 text-white shadow-sm' : 'text-ink-600 hover:bg-teal-50 hover:text-teal-900'
    }`

  return (
    <div className="grid gap-6 lg:grid-cols-[230px_1fr]">
      <aside className="space-y-4">
        <div className="rounded-2xl border border-teal-900/15 bg-teal-950 p-4 text-white shadow-sm">
          <Badge tone="gold">Admin Console</Badge>
          <p className="mt-2 font-display text-lg font-bold">YATRIO Ops</p>
          <p className="mt-1 text-xs text-teal-200/80">Document verification, moderation and regional availability.</p>
        </div>

        <nav
          aria-label="Admin navigation"
          className="flex gap-1 overflow-x-auto rounded-2xl border border-ink-900/10 bg-white p-2 shadow-sm lg:flex-col"
        >
          {ADMIN_LINKS.map((item) => {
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
