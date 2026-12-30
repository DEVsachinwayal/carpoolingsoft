import { useState, useEffect } from 'react'
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Car, Bike, ShieldCheck, Users } from 'lucide-react'
import { RouteLine } from '../../components/RideCard'
import Img from '../../components/Img'
import { Button, Card, Badge, Alert, Spinner, EmptyState, PageHeading } from '../../components/ui'
import { reviewBooking } from '../../services/bookingService'
import { getUser } from '../../services/authService'
import { useAuth } from '../../context/AuthContext'
import { formatMoney, formatDate, formatTime } from '../../utils/format'

export default function ReviewBooking() {
  const { rideId } = useParams()
  const [params] = useSearchParams()
  const initialSeats = Math.max(1, Number(params.get('seats') || 1))
  const { user } = useAuth()
  const navigate = useNavigate()

  const [seats, setSeats] = useState(initialSeats)
  const [ride, setRide] = useState(null)
  const [driver, setDriver] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError('')
    reviewBooking(user.id, rideId, seats)
      .then(async (res) => {
        if (!alive) return
        setRide(res.ride)
        const d = await getUser(res.ride.driverId)
        if (alive) {
          setDriver(d)
          setLoading(false)
        }
      })
      .catch((err) => {
        if (alive) {
          setError(err.message)
          setLoading(false)
        }
      })
    return () => { alive = false }
  }, [user.id, rideId, seats])

  if (loading && !ride) return <Spinner label="Checking seat availability" />
  if (error && !ride) {
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState
          title="Cannot book this ride"
          body={error}
          action={<Link to={`/rides/${rideId}`}><Button variant="outline">Back to ride</Button></Link>}
        />
      </div>
    )
  }

  const seatsLeft = ride.seatsTotal - ride.seatsBooked
  const isBike = ride.kind === 'bikepool'
  const total = ride.pricePerSeat * seats

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeading
        title="Review your booking"
        subtitle="Check your route, seat count and cost share before continuing to demo payment."
        back={<Link to={`/rides/${rideId}`} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-teal-900 hover:underline"><ArrowLeft size={15} /> Back to ride</Link>}
      />

      {error && <div className="mb-4"><Alert tone="error">{error}</Alert></div>}

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <Card>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Badge tone={isBike ? 'gold' : 'teal'}>
                {isBike ? <Bike size={12} /> : <Car size={12} />}
                {isBike ? 'Bikepool' : 'Carpool'}
              </Badge>
              <span className="text-xs text-ink-600">{formatDate(ride.date)} · {formatTime(ride.time)}</span>
            </div>
            <RouteLine ride={ride} />
          </Card>

          <Card>
            <h2 className="font-display text-base font-semibold text-ink-900">Your driver</h2>
            <div className="mt-3 flex items-center gap-3">
              <Img src={driver?.avatar} alt="" className="h-12 w-12 rounded-full object-cover" />
              <div>
                <p className="font-semibold text-ink-900">{driver?.name || 'Driver'}</p>
                <p className="text-xs text-ink-600">{driver?.city || 'India'} · {driver?.trips || 0} trips</p>
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="font-display text-base font-semibold text-ink-900">How many seats?</h2>
            <p className="mt-1 text-xs text-ink-600">{seatsLeft} seat{seatsLeft === 1 ? '' : 's'} currently available.</p>
            <div className="mt-3 flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={seats <= 1}
                onClick={() => setSeats((s) => Math.max(1, s - 1))}
                aria-label="Decrease seats"
              >
                −
              </Button>
              <span className="inline-flex min-w-12 items-center justify-center gap-1 font-display text-lg font-bold text-teal-900">
                <Users size={16} /> {seats}
              </span>
              <Button
                type="button"
                variant="outline"
                disabled={seats >= seatsLeft || isBike}
                onClick={() => setSeats((s) => Math.min(seatsLeft, s + 1))}
                aria-label="Increase seats"
              >
                +
              </Button>
            </div>
            {isBike && <p className="mt-2 text-xs text-ink-400">Bikepool rides have 1 pillion seat only.</p>}
          </Card>
        </div>

        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card>
            <h2 className="font-display text-base font-semibold text-ink-900">Cost summary</h2>
            <div className="mt-4 space-y-2 border-b border-ink-900/10 pb-3 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-600">{formatMoney(ride.pricePerSeat)} × {seats} seat{seats > 1 ? 's' : ''}</span>
                <span className="font-medium">{formatMoney(total)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-600">Platform fee</span>
                <span className="font-medium text-green-700">₹0</span>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="font-display font-semibold text-ink-900">Total</span>
              <span className="font-display text-2xl font-bold text-teal-900">{formatMoney(total)}</span>
            </div>

            <Button
              className="mt-5 w-full py-3"
              disabled={!!error || loading}
              onClick={() => navigate(`/book/${rideId}/pay?seats=${seats}`)}
            >
              Continue to demo payment
            </Button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-ink-400">
              <ShieldCheck size={13} /> Demo flow · No real money charged
            </p>
          </Card>

          <Alert tone="info">People only — parcels, packages and goods are not allowed on MULUKH rides.</Alert>
        </div>
      </div>
    </div>
  )
}
