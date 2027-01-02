import { Link, useNavigate } from 'react-router-dom'
import { Car, Bike, BadgeCheck, Star, ShieldAlert, Zap, Clock, ArrowRight } from 'lucide-react'
import Img from './Img'
import { Badge, Button } from './ui'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import { computeArrival } from '../services/routingService'
import { hasRideDeparted } from '../services/storage'
import { formatMoney, formatDate, formatTime, formatDuration } from '../utils/format'

export const isDemoRide = (ride) => Boolean(ride?.isDemo || /^r\d{1,3}$/.test(String(ride?.id || '')))

export function RouteLine({ ride, compact = false }) {
  const fromSuffix = ride.fromMeta?.state ? `${ride.fromMeta.state}${ride.fromMeta.countryCode ? `, ${ride.fromMeta.countryCode}` : ''}` : ''
  const toSuffix = ride.toMeta?.state ? `${ride.toMeta.state}${ride.toMeta.countryCode ? `, ${ride.toMeta.countryCode}` : ''}` : ''
  return (
    <div className="flex items-start gap-3">
      <div className="flex flex-col items-center pt-1.5" aria-hidden="true">
        <span className="h-2.5 w-2.5 rounded-full border-2 border-teal-900 bg-white" />
        <span className={`my-1 border-l border-teal-900/25 ${compact ? 'h-5' : 'h-7'}`} />
        <span className="h-2.5 w-2.5 rounded-full bg-marigold-500" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink-900">
          {ride.from}
          {!compact && fromSuffix && <span className="ml-1.5 text-xs font-normal text-ink-400">{fromSuffix}</span>}
        </p>
        <p className="truncate text-xs text-ink-400">{ride.fromPoint}</p>
        <p className={`truncate text-sm font-semibold text-ink-900 ${compact ? 'mt-1.5' : 'mt-2.5'}`}>
          {ride.to}
          {!compact && toSuffix && <span className="ml-1.5 text-xs font-normal text-ink-400">{toSuffix}</span>}
        </p>
        <p className="truncate text-xs text-ink-400">{ride.toPoint}</p>
      </div>
    </div>
  )
}

export default function RideCard({
  ride,
  driverName,
  driverAvatar,
  driverRating,
  driverVerified,
  vehicleName,
  requestedSeats = 1,
}) {
  const { t } = useLanguage()
  const { user } = useAuth()
  const navigate = useNavigate()

  const isBike = ride.kind === 'bikepool'
  const seatsLeft = Math.max(0, Number(ride.seatsTotal || 0) - Number(ride.seatsBooked || 0))
  const departed = hasRideDeparted(ride)
  const isClosed = ['cancelled', 'completed'].includes(ride.status)
  const isOwnRide = user?.id === ride.driverId
  const canBook = !departed && !isClosed && seatsLeft > 0 && !isOwnRide
  const demo = isDemoRide(ride)
  const instant = Boolean(ride.instantBooking || ride.amenities?.includes('Instant booking'))
  const arrivalInfo = ride.arrivalTime
    ? { arrivalTime: ride.arrivalTime, dayOffset: Number(ride.arrivalDayOffset || 0) }
    : computeArrival(ride.date, ride.time, ride.durationMins)
  const visibleAmenities = (ride.amenities || []).filter((a) => a !== 'Instant booking').slice(0, 3)

  const handleBookNow = () => {
    const seats = isBike ? 1 : Math.min(Math.max(1, requestedSeats), seatsLeft || 1)
    const target = `/book/${ride.id}/review?seats=${seats}`
    if (!user) {
      navigate('/login', { state: { from: target } })
      return
    }
    navigate(target)
  }

  return (
    <article
      className="card-3d flex flex-col justify-between rounded-2xl border border-ink-900/10 bg-white p-5 shadow-sm transition hover:border-teal-700/40"
      aria-label={`Ride from ${ride.from} to ${ride.to} on ${formatDate(ride.date)}`}
    >
      {/* Top: Departure -> Arrival + Price */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex flex-wrap items-center gap-1.5 font-display text-sm font-bold text-ink-900">
              <span>{formatTime(ride.time)}</span>
              {arrivalInfo?.arrivalTime && (
                <>
                  <ArrowRight size={13} className="text-ink-400" aria-hidden="true" />
                  <span>
                    {formatTime(arrivalInfo.arrivalTime)}
                    {arrivalInfo.dayOffset > 0 && (
                      <span className="ml-0.5 text-[10px] font-semibold text-orange-600">+{arrivalInfo.dayOffset}d</span>
                    )}
                  </span>
                </>
              )}
            </p>
            <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-400">
              <span>{formatDate(ride.date)}</span>
              {ride.durationMins > 0 && (
                <span className="inline-flex items-center gap-1">
                  · <Clock size={11} /> {formatDuration(ride.durationMins)}
                </span>
              )}
              {ride.distanceKm > 0 && <span>· {ride.distanceKm} km</span>}
            </p>
          </div>

          <div className="text-right">
            <p className="font-display text-xl font-bold tracking-tight text-teal-900">{formatMoney(ride.pricePerSeat)}</p>
            <p className={`text-[11px] font-semibold ${departed || isClosed ? 'text-red-600' : seatsLeft > 0 ? 'text-green-700' : 'text-red-600'}`}>
              {departed ? 'Departed' : isClosed ? ride.status : seatsLeft > 0 ? `${seatsLeft} ${t('common.left')}` : t('common.full')}
            </p>
          </div>
        </div>

        {/* Status / Mode Badges */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <Badge tone={isBike ? 'orange' : 'teal'}>
            {isBike ? <Bike size={11} /> : <Car size={11} />}
            <span className="max-w-[120px] truncate">{vehicleName || (isBike ? t('search.bike') : t('search.car'))}</span>
          </Badge>
          {instant && (
            <Badge tone="green"><Zap size={11} /> Instant</Badge>
          )}
          {demo && (
            <Badge tone="gray">Demo data</Badge>
          )}
        </div>

        {/* Route */}
        <div className="my-4">
          <RouteLine ride={ride} compact />
        </div>

        {/* Key Amenities */}
        {visibleAmenities.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {visibleAmenities.map((a) => (
              <span key={a} className="rounded-full bg-cream px-2.5 py-0.5 text-[10px] font-medium text-ink-600">
                {a}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Footer: Driver + Actions */}
      <div className="space-y-3 border-t border-ink-900/8 pt-3.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <Link to={`/drivers/${ride.driverId}`} className="flex min-w-0 items-center gap-2 hover:opacity-85">
            {driverAvatar && (
              <Img src={driverAvatar} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" />
            )}
            <div className="min-w-0">
              <p className="flex items-center gap-1 truncate font-semibold text-ink-900">
                <span className="truncate">{driverName || 'Member'}</span>
                {driverVerified ? (
                  <BadgeCheck size={13} className="shrink-0 text-teal-700" title={t('trust.verified')} />
                ) : (
                  <ShieldAlert size={12} className="shrink-0 text-marigold-600" title="Pending Verification" />
                )}
              </p>
              <p className="flex items-center gap-1 text-[11px] text-ink-600">
                {driverRating > 0 && (
                  <span className="inline-flex items-center gap-0.5">
                    <Star size={11} className="fill-marigold-500 text-marigold-500" aria-hidden="true" />
                    {driverRating}
                  </span>
                )}
                <span className={driverVerified ? 'text-green-700' : 'text-marigold-600'}>
                  {driverVerified ? t('trust.verified') : 'Pending Verification'}
                </span>
              </p>
            </div>
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link to={`/rides/${ride.id}`} className="block">
            <Button variant="outline" className="w-full rounded-xl px-3 py-2 text-xs">
              View Details
            </Button>
          </Link>
          {canBook ? (
            <Button className="w-full rounded-xl px-3 py-2 text-xs" onClick={handleBookNow}>
              Book Ride
            </Button>
          ) : (
            <Button variant="outline" disabled className="w-full rounded-xl px-3 py-2 text-xs opacity-60">
              {isOwnRide ? 'Your ride' : departed ? 'Departed' : seatsLeft === 0 ? 'Full' : 'Closed'}
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}
