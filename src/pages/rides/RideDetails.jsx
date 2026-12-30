import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Car, Bike, Clock, Route as RouteIcon, ShieldCheck, Flag, Star } from 'lucide-react'
import Img from '../../components/Img'
import { RouteLine } from '../../components/RideCard'
import { Button, Badge, Card, Spinner, EmptyState, Alert, Stars } from '../../components/ui'
import { getRide, getDriverProfile } from '../../services/rideService'
import { useAuth } from '../../context/AuthContext'
import { formatMoney, formatDate, formatTime, formatDuration, relativeDate } from '../../utils/format'

export default function RideDetails() {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [notFound, setNotFound] = useState(false)
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    let alive = true
    getRide(id).then(async (ride) => {
      if (!alive) return
      if (!ride) { setNotFound(true); return }
      const profile = await getDriverProfile(ride.driverId)
      if (alive) setData({ ride, ...profile })
    })
    return () => { alive = false }
  }, [id])

  if (notFound) {
    return (
      <EmptyState
        title="Ride not found"
        body="This ride may have been cancelled by the driver."
        action={<Link to="/search"><Button>Back to search</Button></Link>}
      />
    )
  }
  if (!data) return <Spinner label="Loading ride" />

  const { ride, driver, reviews } = data
  const isBike = ride.kind === 'bikepool'
  const seatsLeft = ride.seatsTotal - ride.seatsBooked
  const isOwnRide = user?.id === ride.driverId
  const isPast = ride.status !== 'active' || ['cancelled', 'completed'].includes(ride.status)
  const canBook = user && !isOwnRide && !isPast && seatsLeft > 0
  const avgRating = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : null

  return (
    <div className="mx-auto max-w-5xl">
      <button onClick={() => navigate(-1)} className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-teal-900 hover:underline">
        <ArrowLeft size={15} aria-hidden="true" /> Back
      </button>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <div className="rounded-2xl border border-ink-900/10 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={isBike ? 'gold' : 'teal'}>{isBike ? <Bike size={12} /> : <Car size={12} />}{isBike ? 'Bikepool' : 'Carpool'}</Badge>
              <Badge tone={seatsLeft > 0 ? 'green' : 'red'}>{seatsLeft > 0 ? `${seatsLeft} seat${seatsLeft > 1 ? 's' : ''} left` : 'Full'}</Badge>
              {isPast && <Badge tone="gray">{ride.status === 'completed' ? 'Completed' : 'Cancelled'}</Badge>}
            </div>

            <div className="mt-5 flex gap-5">
              <div className="min-w-0 flex-1"><RouteLine ride={ride} /></div>
              <div className="hidden w-40 shrink-0 overflow-hidden rounded-xl sm:block">
                <Img
                  src={isBike
                    ? 'https://images.unsplash.com/photo-1558980664-10e7170b5df9?auto=format&fit=crop&w=500&q=60'
                    : 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=500&q=60'}
                  alt={isBike ? 'Bikepool' : 'Carpool'}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-ink-900/10 pt-4 text-center">
              <div>
                <p className="flex items-center justify-center gap-1 text-xs text-ink-400"><Clock size={12} aria-hidden="true" /> Date</p>
                <p className="mt-1 text-sm font-semibold">{formatDate(ride.date)}<span className="block text-xs font-normal text-ink-600">{relativeDate(ride.date)} · {formatTime(ride.time)}</span></p>
              </div>
              <div>
                <p className="flex items-center justify-center gap-1 text-xs text-ink-400"><RouteIcon size={12} aria-hidden="true" /> Distance</p>
                <p className="mt-1 text-sm font-semibold">{ride.distanceKm} km<span className="block text-xs font-normal text-ink-600">{formatDuration(ride.durationMins)}</span></p>
              </div>
              <div>
                <p className="flex items-center justify-center gap-1 text-xs text-ink-400"><Star size={12} aria-hidden="true" /> Seats</p>
                <p className="mt-1 text-sm font-semibold">{ride.seatsBooked}/{ride.seatsTotal} booked<span className="block text-xs font-normal text-ink-600">{isBike ? '1 pillion max' : 'car share'}</span></p>
              </div>
            </div>
          </div>

          <Card className="mt-4">
            <h2 className="font-display text-base font-semibold">About this ride</h2>
            <p className="mt-2 text-sm text-ink-600">{ride.note || 'The driver has not added a note for this ride.'}</p>
            {ride.amenities?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {ride.amenities.map((a) => <Badge key={a} tone="teal">{a}</Badge>)}
              </div>
            )}
          </Card>

          <Card className="mt-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold">Reviews of the driver</h2>
              {avgRating && <span className="inline-flex items-center gap-1 text-sm font-semibold"><Stars rating={Number(avgRating)} /> {avgRating}</span>}
            </div>
            {reviews.length === 0 ? (
              <p className="mt-2 text-sm text-ink-400">No reviews yet. Be the first to travel with this driver.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {reviews.slice(0, 5).map((r) => (
                  <li key={r.id} className="rounded-xl bg-teal-50/60 p-3">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">{r.author}</p>
                      <Stars rating={r.rating} />
                    </div>
                    <p className="mt-1 text-sm text-ink-600">{r.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Contribution per seat</p>
            <p className="mt-1 font-display text-3xl font-bold text-teal-900">{formatMoney(ride.pricePerSeat)}<span className="text-sm font-medium text-ink-400"> /seat</span></p>

            <div className="mt-4 flex items-center gap-3 rounded-xl bg-teal-50 p-3">
              <Img src={driver?.avatar} alt="" className="h-12 w-12 rounded-full object-cover" />
              <div className="min-w-0">
                <Link to={`/drivers/${ride.driverId}`} className="truncate font-semibold text-teal-900 hover:underline">{driver?.name || 'Driver'}</Link>
                <p className="flex items-center gap-1.5 text-xs text-ink-600">
                  <Stars rating={driver?.rating || 0} /> {driver?.rating || 'New'} · {driver?.trips || 0} trips
                </p>
              </div>
            </div>

            {isOwnRide ? (
              <Alert tone="info">This is your ride. Manage it from <Link to="/dashboard/rides" className="font-semibold underline">Published rides</Link>.</Alert>
            ) : !user ? (
              <div className="mt-4 space-y-2">
                <Link to="/login" state={{ from: `/rides/${ride.id}` }}><Button className="w-full">Log in to book</Button></Link>
              </div>
            ) : canBook ? (
              <div className="mt-4 space-y-2">
                <Button className="w-full" onClick={() => navigate(`/book/${ride.id}/review?seats=1`)}>Book a seat</Button>
                <p className="text-center text-xs text-ink-400">Demo booking. No real payment.</p>
              </div>
            ) : (
              <div className="mt-4">
                <Alert tone="warn">
                  {isOwnRide ? 'This is your own ride.' :
                   isPast ? 'This ride is not open for booking.' :
                   seatsLeft === 0 ? 'This ride is full. Check other rides on this route.' : null}
                </Alert>
                {seatsLeft === 0 && !isPast && <Link to="/search" className="mt-2 block text-center text-sm font-semibold text-teal-900 hover:underline">Find another ride</Link>}
              </div>
            )}

            <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-ink-400">
              <ShieldCheck size={13} aria-hidden="true" /> Driver documents verified by MULUKH
            </p>
          </Card>

          {!isOwnRide && (
            <Link to={`/rides/${ride.id}/report`} className="flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50">
              <Flag size={15} aria-hidden="true" /> Report this ride
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
