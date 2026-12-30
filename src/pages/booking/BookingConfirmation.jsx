import { useState, useEffect } from 'react'
import { useParams, useSearchParams, useLocation, Link } from 'react-router-dom'
import { CheckCircle2, Calendar, Users, Receipt } from 'lucide-react'
import { RouteLine } from '../../components/RideCard'
import { Button, Card, Badge, Spinner, EmptyState } from '../../components/ui'
import { getMyBookings } from '../../services/bookingService'
import { getRide } from '../../services/rideService'
import { useAuth } from '../../context/AuthContext'
import { formatMoney, formatDate, formatTime } from '../../utils/format'

export default function BookingConfirmation() {
  const { rideId } = useParams()
  const [params] = useSearchParams()
  const location = useLocation()
  const { user } = useAuth()

  const [booking, setBooking] = useState(location.state?.booking || null)
  const [ride, setRide] = useState(location.state?.ride || null)
  const [loading, setLoading] = useState(!location.state?.booking || !location.state?.ride)

  useEffect(() => {
    if (booking && ride) return
    let alive = true
    const bookingId = params.get('bookingId')
    Promise.all([getRide(rideId), getMyBookings(user.id)]).then(([r, list]) => {
      if (!alive) return
      setRide(r)
      const found = bookingId ? list.find((b) => b.id === bookingId) : list.find((b) => b.rideId === rideId)
      setBooking(found || null)
      setLoading(false)
    })
    return () => { alive = false }
  }, [rideId, user.id, params, booking, ride])

  if (loading) return <Spinner label="Loading confirmation" />
  if (!booking || !ride) {
    return (
      <div className="mx-auto max-w-xl">
        <EmptyState
          title="Booking details not found"
          body="Check your dashboard to see all confirmed bookings."
          action={<Link to="/dashboard"><Button>Go to my bookings</Button></Link>}
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Card className="p-6 text-center sm:p-8">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-700">
          <CheckCircle2 size={32} aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-bold text-ink-900 sm:text-3xl">Your seat is confirmed!</h1>
        <p className="mt-1 text-sm text-ink-600">
          Demo booking <span className="font-semibold text-teal-900">#{booking.id}</span> is saved in your account.
        </p>

        <div className="mt-6 rounded-2xl border border-ink-900/10 bg-cream p-4 text-left">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge tone="green">Confirmed</Badge>
            <Badge tone="teal">Demo payment: {booking.paymentStatus}</Badge>
          </div>
          <RouteLine ride={ride} compact />

          <div className="mt-4 grid grid-cols-3 gap-3 border-t border-ink-900/10 pt-3 text-xs">
            <div>
              <p className="flex items-center gap-1 text-ink-400"><Calendar size={12} /> Departure</p>
              <p className="mt-0.5 font-semibold text-ink-900">{formatDate(ride.date)} · {formatTime(ride.time)}</p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-ink-400"><Users size={12} /> Seats</p>
              <p className="mt-0.5 font-semibold text-ink-900">{booking.seats} seat{booking.seats > 1 ? 's' : ''}</p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-ink-400"><Receipt size={12} /> Total paid</p>
              <p className="mt-0.5 font-semibold text-teal-900">{formatMoney(booking.total)}</p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link to="/dashboard"><Button>View my bookings</Button></Link>
          <Link to="/search"><Button variant="outline">Find another ride</Button></Link>
        </div>
      </Card>
    </div>
  )
}
