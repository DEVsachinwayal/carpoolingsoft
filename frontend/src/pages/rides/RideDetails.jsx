import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, Car, Bike, Clock, Route as RouteIcon, ShieldCheck, Flag,
  BadgeCheck, Star, Users, Phone, Mail, MessageCircle, Lock, MapPin,
} from 'lucide-react'
import Img from '../../components/Img'
import RouteMap from '../../components/RouteMap'
import { RouteLine, isDemoRide } from '../../components/RideCard'
import { Button, Badge, Card, Spinner, EmptyState, Alert } from '../../components/ui'
import { getRide, getDriverProfile, getVehicleSync } from '../../services/rideService'
import { getConfirmedPassengersForRide, getMyBookings } from '../../services/bookingService'
import { getUser } from '../../services/authService'
import { computeArrival, formatWhatsAppDigits } from '../../services/routingService'
import { hasRideDeparted } from '../../services/storage'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { formatMoney, formatDate, formatTime, formatDuration } from '../../utils/format'
import { getStatusMeta, getVehicleVerificationStatus } from '../../utils/verification'

export default function RideDetails() {
  const { id } = useParams()
  const { t } = useLanguage()
  const [data, setData] = useState(null)
  const [confirmedPassengers, setConfirmedPassengers] = useState([])
  const [myBooking, setMyBooking] = useState(null)
  const [notFound, setNotFound] = useState(false)
  const [seats, setSeats] = useState(1)
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    let alive = true
    getRide(id).then(async (ride) => {
      if (!alive) return
      if (!ride) { setNotFound(true); return }
      const [profile, confirmed, userBookings] = await Promise.all([
        getDriverProfile(ride.driverId),
        getConfirmedPassengersForRide(ride.id),
        user ? getMyBookings(user.id).catch(() => []) : Promise.resolve([]),
      ])

      const hydratedPassengers = await Promise.all(
        confirmed.map(async (b) => {
          const u = b.passengerName ? null : await getUser(b.userId).catch(() => null)
          return {
            ...b,
            displayName: b.passengerName || u?.name || 'Passenger',
            displayAvatar: b.passengerAvatar || u?.avatar || '',
            displayGender: b.shareGender ? (b.passengerGender || u?.gender || '') : '',
          }
        })
      )

      const mine = userBookings.find(
        (b) => b.rideId === ride.id && ['pending', 'confirmed', 'completed'].includes(b.status)
      ) || null

      const vehicle = getVehicleSync(ride.vehicleId) || profile.vehicles.find((v) => v.id === ride.vehicleId) || profile.vehicles[0] || null
      if (alive) {
        setData({ ride, vehicle, ...profile })
        setConfirmedPassengers(hydratedPassengers)
        setMyBooking(mine)
      }
    })
    return () => { alive = false }
  }, [id, user])

  if (notFound) {
    return (
      <EmptyState
        title="Ride not found"
        body="This ride may have been cancelled."
        action={<Link to="/find-ride"><Button>Back to Find Ride</Button></Link>}
      />
    )
  }
  if (!data) return <Spinner label="Loading ride" />

  const { ride, driver, reviews, vehicle } = data
  const isBike = ride.kind === 'bikepool'
  const confirmedSeatsFromBookings = confirmedPassengers.reduce((sum, p) => sum + Number(p.seats || 0), 0)
  const confirmedSeats = Math.max(Number(ride.seatsBooked || 0), confirmedSeatsFromBookings)
  const seatsLeft = Math.max(0, Number(ride.seatsTotal || 0) - confirmedSeats)
  const isOwnRide = user?.id === ride.driverId
  const departed = hasRideDeparted(ride)
  const isClosed = ['cancelled', 'completed'].includes(ride.status)
  const hasActiveBooking = myBooking && ['pending', 'confirmed'].includes(myBooking.status)
  const canBook = !isOwnRide && !departed && !isClosed && seatsLeft > 0 && !hasActiveBooking
  const avgRating = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : null
  const arrivalInfo = ride.arrivalTime
    ? { arrivalTime: ride.arrivalTime, dayOffset: Number(ride.arrivalDayOffset || 0) }
    : computeArrival(ride.date, ride.time, ride.durationMins)

  // Contact privacy logic
  const contact = ride.driverContact
  const isConfirmedPassenger = myBooking?.status === 'confirmed'
  const canSeeContact = Boolean(contact) && (
    isOwnRide
    || isConfirmedPassenger
    || (contact?.visibility === 'logged_in' && Boolean(user))
  )
  const waDigits = contact ? formatWhatsAppDigits(contact.whatsapp || contact.phone, contact.dialCode) : ''
  const telHref = contact?.phone ? `tel:${String(contact.dialCode || '').replace(/\s/g, '')}${String(contact.phone).replace(/\D/g, '')}` : ''

  const handleBookClick = () => {
    const target = `/book/${ride.id}/review?seats=${seats}`
    if (!user) {
      navigate('/login', { state: { from: target } })
      return
    }
    navigate(target)
  }

  return (
    <div className="mx-auto max-w-5xl">
      <button onClick={() => navigate(-1)} className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-teal-900">
        <ArrowLeft size={15} aria-hidden="true" /> Back
      </button>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          {/* Main Route Card */}
          <Card className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge tone={isBike ? 'orange' : 'teal'}>
                {isBike ? <Bike size={12} /> : <Car size={12} />}
                {isBike ? 'Bikepool' : 'Carpool'}
              </Badge>
              {isDemoRide(ride) && <Badge tone="gray">Demo data</Badge>}
              {departed ? <Badge tone="red">Departed</Badge> : isClosed ? <Badge tone="gray">{ride.status === 'completed' ? 'Completed' : 'Cancelled'}</Badge> : null}
              <span className="flex items-center gap-1.5 text-xs font-medium text-ink-600">
                <Clock size={13} /> {formatDate(ride.date)} · Departs {formatTime(ride.time)}
                {arrivalInfo?.arrivalTime && (
                  <span>
                    · Arrives ~{formatTime(arrivalInfo.arrivalTime)}
                    {arrivalInfo.dayOffset > 0 ? ` (+${arrivalInfo.dayOffset}d)` : ''}
                  </span>
                )}
              </span>
            </div>

            <div className="mt-5">
              <RouteLine ride={ride} />
            </div>

            {/* Driver-entered intermediate stops only */}
            {Array.isArray(ride.stops) && ride.stops.length > 0 && (
              <div className="mt-4 rounded-xl bg-cream p-3.5">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-400">Intermediate stops</p>
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-ink-900">
                  <span className="rounded-full bg-white px-2.5 py-1 shadow-sm">{ride.from}</span>
                  {ride.stops.map((s, idx) => {
                    const name = typeof s === 'string' ? s : s?.name
                    if (!name) return null
                    return (
                      <span key={`${name}-${idx}`} className="inline-flex items-center gap-1">
                        <span className="text-ink-400">→</span>
                        <span className="rounded-full bg-marigold-100 px-2.5 py-1">{name}</span>
                      </span>
                    )
                  })}
                  <span className="text-ink-400">→</span>
                  <span className="rounded-full bg-white px-2.5 py-1 shadow-sm">{ride.to}</span>
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-6 border-t border-ink-900/8 pt-4 text-xs text-ink-600">
              <span className="inline-flex items-center gap-1.5">
                <RouteIcon size={13} className="text-teal-700" />
                {ride.distanceKm > 0 ? `${ride.distanceKm} km` : 'Distance pending'}
                {ride.durationMins > 0 ? ` · ${formatDuration(ride.durationMins)}` : ''}
              </span>
              {ride.note && <span className="text-ink-900">{ride.note}</span>}
            </div>

            {ride.amenities?.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {ride.amenities.map((a) => <Badge key={a} tone="gray">{a}</Badge>)}
              </div>
            )}
          </Card>

          {/* Seat Breakdown */}
          <Card className="grid grid-cols-3 gap-4 p-5 text-center">
            <div>
              <p className="font-display text-2xl font-bold text-ink-900">{ride.seatsTotal}</p>
              <p className="text-xs text-ink-400">Total seats</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold text-teal-900">{confirmedSeats}</p>
              <p className="text-xs text-ink-400">Confirmed</p>
            </div>
            <div>
              <p className={`font-display text-2xl font-bold ${seatsLeft > 0 ? 'text-green-700' : 'text-red-600'}`}>
                {seatsLeft}
              </p>
              <p className="text-xs text-ink-400">Available</p>
            </div>
          </Card>

          {/* Interactive Route Preview */}
          <Card className="p-4 sm:p-5">
            <h2 className="mb-3 font-display text-sm font-bold text-ink-900">{t('common.routePreview')}</h2>
            <RouteMap
              from={ride.fromPoint || ride.from}
              to={ride.toPoint || ride.to}
              fromMeta={ride.fromMeta}
              toMeta={ride.toMeta}
              stops={ride.stops || []}
              routeGeometry={ride.routeGeometry || []}
              heightClass="h-64 sm:h-72"
            />
          </Card>

          {/* Vehicle Details */}
          {vehicle && (() => {
            const vMeta = getStatusMeta(getVehicleVerificationStatus(vehicle))
            return (
              <Card className="flex items-center gap-4 p-4">
                <Img src={vehicle.photo} alt={vehicle.name} className="h-20 w-28 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-sm font-bold text-ink-900">{vehicle.name}</p>
                  <p className="mt-0.5 text-xs text-ink-600">
                    <span className="font-mono font-medium text-ink-900">{vehicle.number}</span>
                    {vehicle.color ? ` · ${vehicle.color}` : ''}
                    {` · ${isBike ? '1 passenger max' : `${vehicle.seats} seats`}`}
                  </p>
                </div>
                <Badge tone={vMeta.tone}>{vMeta.label}</Badge>
              </Card>
            )
          })()}

          {/* Passengers on This Ride (Confirmed ONLY) */}
          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink-900">
                <Users size={16} className="text-teal-900" /> Passengers on this ride
              </h2>
              <Badge tone="green">{confirmedSeats} confirmed</Badge>
            </div>

            {confirmedPassengers.length === 0 ? (
              <p className="text-sm text-ink-400">
                No confirmed passengers yet. Be the first to book a seat on this ride.
              </p>
            ) : (
              <ul className="space-y-3">
                {confirmedPassengers.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-ink-900/10 bg-cream/60 p-3.5">
                    <Img src={p.displayAvatar} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-ink-900">{p.displayName}</p>
                        {p.displayGender && <span className="text-xs text-ink-400">· {p.displayGender}</span>}
                        <Badge tone="green">Confirmed</Badge>
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-ink-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={11} className="text-teal-700" />
                          {p.pickup || ride.fromPoint || ride.from} → {p.drop || ride.toPoint || ride.to}
                        </span>
                        <span>· {p.seats} seat{p.seats > 1 ? 's' : ''}</span>
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Driver Reviews */}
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
                      <p className="font-semibold text-ink-900">{r.author || r.authorName}</p>
                      <span className="inline-flex items-center gap-0.5 font-medium text-ink-600">
                        <Star size={11} className="fill-marigold-500 text-marigold-500" /> {r.rating}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-ink-600">{r.text || r.comment}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        {/* Sticky Booking & Contact Panel */}
        <div className="space-y-3 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-6">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-ink-400">Per seat (full route)</span>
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
                <Alert tone="info">Manage passenger requests in <Link to="/dashboard/rides" className="font-semibold underline">My rides</Link>.</Alert>
              </div>
            ) : hasActiveBooking ? (
              <div className="mt-4 space-y-2">
                <Alert tone={myBooking.status === 'confirmed' ? 'success' : 'info'}>
                  Your booking is <strong>{myBooking.status}</strong> ({myBooking.seats} seat{myBooking.seats > 1 ? 's' : ''}).
                </Alert>
                <Link to="/dashboard/bookings" className="block">
                  <Button variant="outline" className="w-full rounded-xl">View My Bookings</Button>
                </Link>
              </div>
            ) : canBook ? (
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

                <div className="flex items-center justify-between text-xs text-ink-600">
                  <span>Estimated total</span>
                  <strong className="text-sm text-teal-900">{formatMoney(Number(ride.pricePerSeat) * seats)}</strong>
                </div>

                <Button className="w-full rounded-xl py-3" onClick={handleBookClick}>
                  Book Ride ({seats} seat{seats > 1 ? 's' : ''})
                </Button>
                <p className="text-center text-[11px] text-ink-400">
                  {user ? 'Select pickup & drop stops on the next step.' : 'Sign in required to confirm your booking request.'}
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                <Alert tone="warn">
                  {departed
                    ? 'This ride has already departed.'
                    : isClosed
                      ? 'This ride is closed.'
                      : 'No seats remaining on this ride.'}
                </Alert>
                <Button disabled variant="outline" className="w-full rounded-xl py-3 opacity-60">
                  {departed ? 'Ride Departed' : isClosed ? 'Ride Closed' : 'Sold Out'}
                </Button>
              </div>
            )}

            {/* Driver Contact Options (Privacy-Respecting) */}
            {contact && (
              <div className="mt-5 border-t border-ink-900/8 pt-4">
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-ink-400">Driver contact</p>
                {canSeeContact ? (
                  <div className="grid gap-2">
                    {contact.phone && (
                      <a href={telHref} className="inline-flex items-center justify-center gap-2 rounded-xl border border-ink-900/15 bg-white px-3 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-50">
                        <Phone size={14} /> Call Driver
                      </a>
                    )}
                    {waDigits && (
                      <a href={`https://wa.me/${waDigits}`} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl border border-green-600/25 bg-green-50 px-3 py-2 text-xs font-semibold text-green-800 hover:bg-green-100">
                        <MessageCircle size={14} /> WhatsApp Driver
                      </a>
                    )}
                    {contact.email && (
                      <a href={`mailto:${contact.email}`} className="inline-flex items-center justify-center gap-2 rounded-xl border border-ink-900/15 bg-white px-3 py-2 text-xs font-semibold text-ink-900 hover:bg-cream">
                        <Mail size={14} /> Email Driver
                      </a>
                    )}
                  </div>
                ) : (
                  <p className="flex items-start gap-2 rounded-xl bg-cream px-3 py-2.5 text-xs text-ink-600">
                    <Lock size={14} className="mt-0.5 shrink-0 text-teal-900" />
                    <span>
                      {contact.visibility === 'confirmed_only'
                        ? 'Driver phone, WhatsApp, and email unlock once your booking is confirmed.'
                        : 'Sign in to view the driver’s contact options.'}
                    </span>
                  </p>
                )}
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
