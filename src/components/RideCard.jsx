import { Badge } from './ui'
import Img from './Img'
import { formatMoney, formatDate, formatTime, formatDuration } from '../utils/format'
import { Car, Bike, MapPin, Clock } from 'lucide-react'
import { Link } from 'react-router-dom'

export function RouteLine({ ride, compact = false }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex flex-col items-center pt-1.5" aria-hidden="true">
        <span className="h-2.5 w-2.5 rounded-full border-2 border-teal-900 bg-white" />
        <span className={`my-1 border-l-2 border-dashed border-teal-700/50 ${compact ? 'h-6' : 'h-8'}`} />
        <MapPin size={12} className="text-marigold-600" strokeWidth={2.5} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink-900">{ride.from}</p>
        <p className="truncate text-xs text-ink-400">{ride.fromPoint}</p>
        <p className={`truncate text-sm font-semibold text-ink-900 ${compact ? 'mt-1.5' : 'mt-2.5'}`}>{ride.to}</p>
        <p className="truncate text-xs text-ink-400">{ride.toPoint}</p>
      </div>
    </div>
  )
}

export default function RideCard({ ride, driverName, driverAvatar }) {
  const isBike = ride.kind === 'bikepool'
  const seatsLeft = ride.seatsTotal - ride.seatsBooked
  return (
    <Link
      to={`/rides/${ride.id}`}
      className="group block rounded-2xl border border-ink-900/10 bg-white p-4 shadow-sm transition hover:border-teal-700/40 hover:shadow-md sm:p-5"
      aria-label={`Ride from ${ride.from} to ${ride.to} on ${formatDate(ride.date)}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={isBike ? 'gold' : 'teal'}>
          {isBike ? <Bike size={12} /> : <Car size={12} />}
          {isBike ? 'Bikepool' : 'Carpool'}
        </Badge>
        <Badge tone={seatsLeft > 0 ? 'green' : 'red'}>
          {seatsLeft > 0 ? `${seatsLeft} seat${seatsLeft > 1 ? 's' : ''} left` : 'Full'}
        </Badge>
        <span className="ml-auto font-display text-lg font-bold text-teal-900">{formatMoney(ride.pricePerSeat)}<span className="text-xs font-medium text-ink-400"> /seat</span></span>
      </div>

      <div className="mt-4 flex gap-4">
        <div className="min-w-0 flex-1">
          <RouteLine ride={ride} compact />
        </div>
        <div className="hidden w-28 shrink-0 overflow-hidden rounded-xl sm:block">
          <Img
            src={isBike
              ? 'https://images.unsplash.com/photo-1558980664-10e7170b5df9?auto=format&fit=crop&w=400&q=60'
              : 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=400&q=60'}
            alt={isBike ? 'Bikepool ride' : 'Carpool ride'}
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-ink-900/10 pt-3 text-xs text-ink-600">
        <span className="inline-flex items-center gap-1"><Clock size={13} aria-hidden="true" />{formatDate(ride.date)} · {formatTime(ride.time)}</span>
        <span>{formatDuration(ride.durationMins)} · {ride.distanceKm} km</span>
        {driverName && (
          <span className="ml-auto inline-flex items-center gap-1.5 font-medium text-ink-900">
            {driverAvatar && <Img src={driverAvatar} alt="" className="h-5 w-5 rounded-full object-cover" />}
            {driverName}
          </span>
        )}
      </div>
    </Link>
  )
}
