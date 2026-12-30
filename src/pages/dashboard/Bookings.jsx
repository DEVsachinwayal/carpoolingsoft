import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Ticket, Car, Bike, Calendar, ExternalLink } from 'lucide-react'
import { Button, Card, Badge, Spinner, EmptyState, PageHeading } from '../../components/ui'
import { getMyBookings } from '../../services/bookingService'
import { useAuth } from '../../context/AuthContext'
import { formatMoney, formatDate, formatTime } from '../../utils/format'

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
        subtitle="Track upcoming seats, view demo receipts or cancel before departure."
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {[
          { id: 'all', label: `All (${bookings.length})` },
          { id: 'confirmed', label: `Confirmed (${bookings.filter((b) => b.status === 'confirmed').length})` },
          { id: 'cancelled', label: `Cancelled (${bookings.filter((b) => b.status === 'cancelled').length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === t.id ? 'bg-teal-900 text-white' : 'border border-ink-900/15 bg-white text-ink-600 hover:bg-teal-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Ticket size={32} />}
          title="No bookings here"
          body="Search for carpool or bikepool rides going your way."
          action={<Link to="/search"><Button>Find a ride</Button></Link>}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => {
            const isBike = b.ride?.kind === 'bikepool'
            return (
              <Card key={b.id} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={b.status === 'confirmed' ? 'green' : 'gray'}>{b.status}</Badge>
                    <Badge tone={b.paymentStatus === 'refunded' ? 'gold' : 'teal'}>
                      Payment: {b.paymentStatus}
                    </Badge>
                    {b.ride && (
                      <Badge tone={isBike ? 'gold' : 'teal'}>
                        {isBike ? <Bike size={12} /> : <Car size={12} />}
                        {isBike ? 'Bikepool' : 'Carpool'}
                      </Badge>
                    )}
                    <span className="text-xs text-ink-400">#{b.id}</span>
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
                    <span>Booked {formatDate(b.createdAt)}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end">
                  <p className="font-display text-xl font-bold text-teal-900">{formatMoney(b.total)}</p>
                  <div className="flex flex-wrap gap-2">
                    {b.ride && (
                      <Link to={`/rides/${b.rideId}`}>
                        <Button variant="outline" className="px-3 py-1.5 text-xs">
                          <ExternalLink size={13} /> View ride
                        </Button>
                      </Link>
                    )}
                    {b.status === 'confirmed' && (
                      <Link to={`/bookings/${b.id}/cancel`}>
                        <Button variant="danger" className="px-3 py-1.5 text-xs">Cancel</Button>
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
