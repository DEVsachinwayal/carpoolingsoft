import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Users, Car, ShieldCheck, Route as RouteIcon, Ticket, Flag, ArrowRight } from 'lucide-react'
import { Card, Spinner, PageHeading } from '../../components/ui'
import { getAdminStats } from '../../services/rideService'
import { getAllBookings } from '../../services/bookingService'

export default function AdminOverview() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    let alive = true
    Promise.all([getAdminStats(), getAllBookings()]).then(([s, allBookings]) => {
      if (!alive) return
      setStats({ ...s, totalBookings: allBookings.length })
    })
    return () => { alive = false }
  }, [])

  if (!stats) return <Spinner label="Loading platform metrics" />

  const cards = [
    { label: 'Members', value: stats.totalUsers, icon: Users, to: '/admin/users', tone: 'text-teal-900 bg-teal-50' },
    { label: 'Active rides', value: stats.totalRides, icon: RouteIcon, to: '/admin/rides', tone: 'text-teal-900 bg-teal-50' },
    { label: 'Total bookings', value: stats.totalBookings, icon: Ticket, to: '/admin/bookings', tone: 'text-green-800 bg-green-50' },
    { label: 'Pending verification', value: stats.pendingVehicles, icon: Car, to: '/admin/vehicles', tone: 'text-ink-900 bg-marigold-100' },
    { label: 'Pending docs', value: stats.pendingDocs, icon: ShieldCheck, to: '/admin/verification', tone: 'text-ink-900 bg-marigold-100' },
    { label: 'Open complaints', value: stats.openComplaints, icon: Flag, to: '/admin/complaints', tone: 'text-red-700 bg-red-50' },
  ]

  return (
    <div>
      <PageHeading
        title="Admin overview"
        subtitle="Snapshot of YATRIO platform activity and queues needing review."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon
          return (
            <Link key={c.label} to={c.to} className="group block">
              <Card className="transition hover:border-teal-700/40 hover:shadow-md">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{c.label}</p>
                    <p className="mt-2 font-display text-3xl font-bold text-ink-900">{c.value}</p>
                  </div>
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${c.tone}`}>
                    <Icon size={18} aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-teal-900 group-hover:underline">
                  Manage <ArrowRight size={12} />
                </p>
              </Card>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
