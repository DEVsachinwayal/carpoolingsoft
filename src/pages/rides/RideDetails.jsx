import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Car, Bike, Clock, Route as RouteIcon, ShieldCheck, Flag, BadgeCheck, Star } from 'lucide-react'
import Img from '../../components/Img'
import RouteMap from '../../components/RouteMap'
import { RouteLine } from '../../components/RideCard'
import { Button, Badge, Card, Spinner, EmptyState, Alert } from '../../components/ui'
import { getRide, getDriverProfile, getVehicleSync } from '../../services/rideService'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { formatMoney, formatDate, formatTime, formatDuration } from '../../utils/format'

export default function RideDetails() {
  const { id } = useParams()
  const { t } = useLanguage()
  const [data, setData] = useState(null)
  const [notFound, setNotFound] = useState(false)
  const [seats, setSeats] = useState(1)
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    let alive = true
    getRide(id).then(async (ride) => {
      if (!alive) return
      if (!ride) { setNotFound(true); return }
      const profile = await getDriverProfile(ride.driverId)
      const vehicle = getVehicleSync(ride.vehicleId) || profile.vehicles[0] || null
      if (alive) setData({ ride, vehicle, ...profile })
    })
    return () => { alive = false }
  }, [id])

  if (notFound) {
    return (
      <EmptyState
        title="Ride not found"
        body="This ride may have been cancelled."
        action={<Link to="/search"><Button>Back to search</Button></Link>}
      />
    )
  }
  if (!data) return <Spinner label="Loading ride" />

  const { ride, driver, reviews, vehicle } = data
  const isBike = ride.kind === 'bikepool'
  const seatsLeft = Math.max(0, ride.seatsTotal - ride.seatsBooked)
  const isOwnRide = user?.id === ride.driverId
  const isClosed = ['cancelled', 'completed'].includes(ride.status)
  const canRequest = user && !isOwnRide && !isClosed && seatsLeft > 0
  const avgRating = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : null

  return (
    <div className="mx-auto max-w-5xl">
      <button onClick={() => navigate(-1)} className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-teal-900">
        <ArrowLeft size={15} aria-hidden="true" /> Back
      </button>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <Card className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge tone={isBike ? 'orange' : 'teal'}>
                {isBike ? <Bike size={12} /> : <Car size={12} />}
                {isBike ? 'Bikepool' : 'Carpool'}
              </Badge>
              {isClosed && <Badge tone="gray">{ride.status === 'completed' ? 'Completed' : 'Cancelled'}</Badge>}
              <span className="flex items-center gap-1.5 text-xs font-medium text-ink-600">
                <Clock size={13} /> {formatDate(ride.date)} · {formatTime(ride.time)}
              </span>
            </div>

            <div className="mt-5">
              <RouteLine ride={ride} />
            </div>

            <div className="mt-6 flex flex-wrap gap-6 border-t border-ink-900/8 pt-4 text-xs text-ink-600">
              <span className="inline-flex items-center gap-1.5"><RouteIcon size={13} className="text-teal-700" /> {ride.distanceKm} km · {formatDuration(ride.durationMins)}</span>
              <span>{seatsLeft > 0 ? `${seatsLeft} seat${seatsLeft > 1 ? 's' : ''} left` : 'Full'}</span>
              {ride.note && <span className="text-ink-900">{ride.note}</span>}
            </div>

            {ride.amenities?.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {ride.amenities.map((a) => <Badge key={a} tone="gray">{a}</Badge>)}
              </div>
            )}
          </Card>

          {/* Interactive Route Preview */}
          <Card className="p-4 sm:p-5">
            <h2 className="mb-3 font-display text-sm font-bold text-ink-900">{t('common.routePreview')}</h2>
            <RouteMap
              from={ride.from}
              to={ride.to}
              fromMeta={ride.fromMeta}
              toMeta={ride.toMeta}
              stops={ride.stops || []}
              heightClass="h-64 sm:h-72"
            />
          </Card>

          {vehicle && (
            <Card className="flex items-center gap-4 p-4">
              <Img src={vehicle.photo} alt={vehicle.name} className="h-20 w-28 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-bold text-ink-900">{vehicle.name}</p>
                <p className="mt-0.5 text-xs text-ink-600">
                  <span className="font-mono font-medium text-ink-900">{vehicle.number}</span>
                  {vehicle.color ? ` · ${vehicle.color}` : ''}
                </p>
              </div>
              <Badge tone={vehicle.approved ? 'green' : 'gold'}>
                {vehicle.approved ? 'Verified' : 'Pending'}
              </Badge>
            </Card>
          )}

          {reviews.length > 0 && (
            <Card className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-ink-900">Reviews</h2>
                {avgRating && (
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-ink-900">
                    <Star size={14} className="fill-marigold-500 text-marigold-500" /> {avgRating}
                  </span>
                )}
              </div>
              <ul className="space-y-3">
                {reviews.slice(0, 4).map((r) => (
                  <li key={r.id} className="border-b border-ink-900/6 pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <p className="font-semibold text-ink-900">{r.author}</p>
                      <span className="inline-flex items-center gap-0.5 font-medium text-ink-600">
                        <Star size={11} className="fill-marigold-500 text-marigold-500" /> {r.rating}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-ink-600">{r.text}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        {/* Sticky Booking Panel */}
        <div className="space-y-3 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-6">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-ink-400">Per seat</span>
              <span className="font-display text-3xl font-bold text-teal-900">{formatMoney(ride.pricePerSeat)}</span>
            </div>

            <Link to={`/drivers/${ride.driverId}`} className="mt-5 flex items-center gap-3 rounded-2xl bg-cream p-3 transition hover:bg-teal-50/70">
              <Img src={driver?.avatar} alt="" className="h-11 w-11 rounded-full object-cover" />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1 truncate text-sm font-bold text-ink-900">
                  <span className="truncate">{driver?.name || 'Driver'}</span>
                  {driver?.verified && <BadgeCheck size={14} className="shrink-0 text-teal-700" />}
                </p>
                <p className="flex items-center gap-1 text-xs text-ink-600">
                  <Star size={11} className="fill-marigold-500 text-marigold-500" /> {driver?.rating || 'New'} · {driver?.trips || 0} trips
                </p>
              </div>
            </Link>

            {isOwnRide ? (
              <div className="mt-4">
                <Alert tone="info">Manage requests in <Link to="/dashboard/rides" className="font-semibold underline">My rides</Link>.</Alert>
              </div>
            ) : !user ? (
              <Link to="/login" state={{ from: `/rides/${ride.id}` }} className="mt-5 block">
                <Button className="w-full rounded-xl py-3">Log in to request seat</Button>
              </Link>
            ) : canRequest ? (
              <div className="mt-5 space-y-3">
                {!isBike && seatsLeft > 1 && (
                  <div className="flex items-center justify-between rounded-xl border border-ink-900/10 px-3.5 py-2">
                    <span className="text-xs font-medium text-ink-600">Seats</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setSeats((s) => Math.max(1, s - 1))}
                        className="h-7 w-7 rounded-lg bg-cream font-bold text-teal-900 hover:bg-teal-50"
                        aria-label="Decrease seats"
                      >−</button>
                      <span className="w-4 text-center text-sm font-bold">{seats}</span>
                      <button
                        type="button"
                        onClick={() => setSeats((s) => Math.min(seatsLeft, s + 1))}
                        className="h-7 w-7 rounded-lg bg-cream font-bold text-teal-900 hover:bg-teal-50"
                        aria-label="Increase seats"
                      >+</button>
                    </div>
                  </div>
                )}

                <Button className="w-full rounded-xl py-3" onClick={() => navigate(`/book/${ride.id}/review?seats=${seats}`)}>
                  Request {seats} seat{seats > 1 ? 's' : ''}
                </Button>
                <p className="text-center text-[11px] text-ink-400">
                  No online payment. Driver approves your request.
                </p>
              </div>
            ) : (
              <div className="mt-4">
                <Alert tone="warn">{isClosed ? 'This ride is closed.' : 'This ride is full.'}</Alert>
              </div>
            )}

            <p className="mt-5 flex items-center justify-center gap-1.5 border-t border-ink-900/8 pt-4 text-xs text-ink-400">
              <ShieldCheck size={13} /> People only, no parcels
            </p>
          </Card>

          {!isOwnRide && (
            <Link to={`/rides/${ride.id}/report`} className="flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-ink-400 hover:text-red-600">
              <Flag size={13} /> Report this ride
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
