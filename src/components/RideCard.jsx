import Img from './Img'
import { formatMoney, formatDate, formatTime, formatDuration } from '../utils/format'
import { Car, Bike, BadgeCheck, Star, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext'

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

export default function RideCard({ ride, driverName, driverAvatar, driverRating, driverVerified, vehicleName }) {
  const { t } = useLanguage()
  const isBike = ride.kind === 'bikepool'
  const seatsLeft = Math.max(0, ride.seatsTotal - ride.seatsBooked)

  return (
    <Link
      to={`/rides/${ride.id}`}
      className="card-3d group flex flex-col justify-between rounded-2xl border border-ink-900/10 bg-white p-5 shadow-sm hover:border-teal-700/40"
      aria-label={`Ride from ${ride.from} to ${ride.to} on ${formatDate(ride.date)}`}
    >
      {/* Header: Schedule + Fare */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-sm font-bold text-ink-900">
            {formatTime(ride.time)} <span className="font-sans text-xs font-normal text-ink-400">· {formatDate(ride.date)}</span>
          </p>
          <p className="mt-0.5 text-xs text-ink-400">{formatDuration(ride.durationMins)} · {ride.distanceKm} km</p>
        </div>
        <div className="text-right">
          <p className="font-display text-xl font-bold tracking-tight text-teal-900">{formatMoney(ride.pricePerSeat)}</p>
          <p className={`text-[11px] font-medium ${seatsLeft > 0 ? 'text-green-700' : 'text-red-600'}`}>
            {seatsLeft > 0 ? `${seatsLeft} ${t('common.left')}` : t('common.full')}
          </p>
        </div>
      </div>

      {/* Route */}
      <div className="my-4">
        <RouteLine ride={ride} compact />
      </div>

      {/* Footer: Driver + Trust Badge + Vehicle */}
      <div className="flex items-center justify-between gap-3 border-t border-ink-900/8 pt-3.5 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          {driverAvatar && (
            <Img src={driverAvatar} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" />
          )}
          <div className="min-w-0">
            <p className="flex items-center gap-1 truncate font-semibold text-ink-900">
              <span className="truncate">{driverName || 'Member'}</span>
              {driverVerified ? (
                <BadgeCheck size={13} className="shrink-0 text-teal-700" title={t('trust.verified')} />
              ) : (
                <ShieldAlert size={12} className="shrink-0 text-marigold-600" title={t('trust.pending')} />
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
                {driverVerified ? t('trust.verified') : t('trust.pending')}
              </span>
            </p>
          </div>
        </div>

        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
          isBike ? 'bg-marigold-100/80 text-ink-900' : 'bg-teal-50 text-teal-900'
        }`}>
          {isBike ? <Bike size={12} className="text-orange-500" /> : <Car size={12} className="text-teal-700" />}
          <span className="max-w-[110px] truncate">{vehicleName || (isBike ? t('search.bike') : t('search.car'))}</span>
        </span>
      </div>
    </Link>
  )
}
