import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Ticket, Car, Bike, Calendar, ExternalLink } from 'lucide-react'
import { Button, Card, Badge, Spinner, EmptyState, PageHeading } from '../../components/ui'
import { getMyBookings } from '../../services/bookingService'
import { getVehicleSync } from '../../services/rideService'
import { useAuth } from '../../context/AuthContext'
import { formatMoney, formatDate, formatTime } from '../../utils/format'

const STATUS_META = {
  pending: { label: 'Pending', tone: 'gold' },
  confirmed: { label: 'Confirmed', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
  cancelled: { label: 'Cancelled', tone: 'gray' },
  completed: { label: 'Completed', tone: 'teal' },
}

const TABS = ['all', 'pending', 'confirmed', 'rejected', 'cancelled', 'completed']

export default function Bookings() {
  const { user } = useAuth()
  const [bookings, setBookings] = useState(null)
  const [tab, setTab] = useState('all')

  useEffect(() => {
    let alive = true
    getMyBookings(user.id).then((list) => alive && setBookings(list))
    return () => { alive = false }
  }, [user.id])

  if (!bookings) return <Spinner label="Loading your bookings" />

  const filtered = bookings.filter((b) => (tab === 'all' ? true : b.status === tab))

  return (
    <div>
      <PageHeading
        title="My bookings"
        subtitle="Track your seat requests across Pending, Confirmed, Rejected, Cancelled and Completed trips."
      />

      {/* Status Tabs */}
      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map((t) => {
          const count = t === 'all' ? bookings.length : bookings.filter((b) => b.status === t).length
          const label = t === 'all' ? 'All' : STATUS_META[t].label
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === t ? 'bg-teal-900 text-white shadow-sm' : 'border border-ink-900/15 bg-white text-ink-600 hover:bg-teal-50'
              }`}
            >
              {label} ({count})
            </button>
          )
        })}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Ticket size={32} />}
          title={tab === 'all' ? 'No booking requests yet' : `No ${tab} bookings`}
          body="Search carpool or bikepool rides heading your way and request a seat."
          action={<Link to="/search"><Button>Find a ride</Button></Link>}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => {
            const isBike = b.ride?.kind === 'bikepool'
            const vehicle = b.ride ? getVehicleSync(b.ride.vehicleId) : null
            const meta = STATUS_META[b.status] || { label: b.status, tone: 'gray' }
            const canCancel = b.status === 'pending' || b.status === 'confirmed'
            return (
              <Card key={b.id} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                    {b.ride && (
                      <Badge tone={isBike ? 'orange' : 'teal'}>
                        {isBike ? <Bike size={12} /> : <Car size={12} />}
                        {isBike ? 'Bikepool' : 'Carpool'}
                      </Badge>
                    )}
                    <span className="font-mono text-xs text-ink-400">#{b.id}</span>
                  </div>

                  <h2 className="mt-2 font-display text-lg font-bold text-ink-900">
                    {b.ride ? `${b.ride.from} → ${b.ride.to}` : `Ride ${b.rideId}`}
                  </h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-600">
                    {b.ride && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={12} /> {formatDate(b.ride.date)} · {formatTime(b.ride.time)}
                      </span>
                    )}
                    <span>{b.seats} seat{b.seats > 1 ? 's' : ''}</span>
                    {vehicle && <span>{vehicle.name}</span>}
                    <span>Requested {formatDate(b.createdAt)}</span>
                  </p>
                  {b.note && (
                    <p className="mt-2 rounded-lg bg-cream px-3 py-1.5 text-xs italic text-ink-600">
                      &ldquo;{b.note}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end">
                  <div className="sm:text-right">
                    <p className="font-display text-xl font-bold text-teal-900">{formatMoney(b.total)}</p>
                    <p className="text-[11px] text-ink-400">Direct share</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {b.ride && (
                      <Link to={`/rides/${b.rideId}`}>
                        <Button variant="outline" className="px-3 py-1.5 text-xs">
                          <ExternalLink size={13} /> Ride
                        </Button>
                      </Link>
                    )}
                    {canCancel && (
                      <Link to={`/bookings/${b.id}/cancel`}>
                        <Button variant="danger" className="px-3 py-1.5 text-xs">
                          {b.status === 'pending' ? 'Withdraw' : 'Cancel'}
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
