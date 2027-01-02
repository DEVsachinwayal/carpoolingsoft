import { useState, useEffect } from 'react'
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, ArrowRight, Car, Bike, ShieldCheck, Users, BadgeCheck, CheckCircle2,
} from 'lucide-react'
import { RouteLine } from '../../components/RideCard'
import RouteMap from '../../components/RouteMap'
import Img from '../../components/Img'
import { Button, Card, Badge, Alert, Textarea, Spinner, EmptyState, Stars } from '../../components/ui'
import { reviewBooking, createBooking } from '../../services/bookingService'
import { getVehicleSync } from '../../services/rideService'
import { getUser } from '../../services/authService'
import { buildRideRouteStops, calculateSegmentFare } from '../../services/routingService'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import { formatMoney, formatDate, formatTime } from '../../utils/format'

export default function ReviewBooking() {
  const { rideId } = useParams()
  const [params] = useSearchParams()
  const initialSeats = Math.max(1, Number(params.get('seats') || 1))
  const { user } = useAuth()
  const { t } = useLanguage()
  const toast = useToast()
  const navigate = useNavigate()

  const [step, setStep] = useState(1)
  const [seats, setSeats] = useState(initialSeats)
  const [pickupIndex, setPickupIndex] = useState(0)
  const [dropIndex, setDropIndex] = useState(1)
  const [shareGender, setShareGender] = useState(false)
  const [note, setNote] = useState('')
  const [ride, setRide] = useState(null)
  const [driver, setDriver] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError('')
    reviewBooking(user.id, rideId, seats)
      .then(async (res) => {
        if (!alive) return
        setRide(res.ride)
        const stops = buildRideRouteStops(res.ride)
        setPickupIndex(0)
        setDropIndex(Math.max(1, stops.length - 1))
        const drv = await getUser(res.ride.driverId)
        if (alive) {
          setDriver(drv)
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id, rideId])

  if (loading && !ride) return <Spinner label={t('common.loading')} />
  if (error && !ride) {
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState
          title="Cannot book this ride"
          body={error}
          action={<Link to={`/rides/${rideId}`}><Button variant="outline">{t('booking.back')}</Button></Link>}
        />
      </div>
    )
  }

  const STEPS = [
    { id: 1, label: t('booking.step1') },
    { id: 2, label: t('booking.step2') },
    { id: 3, label: t('booking.step3') },
    { id: 4, label: t('booking.step4') },
  ]

  const routeStops = buildRideRouteStops(ride)
  const safePickupIdx = Math.min(pickupIndex, Math.max(0, routeStops.length - 2))
  const safeDropIdx = Math.max(safePickupIdx + 1, Math.min(dropIndex, routeStops.length - 1))
  const selectedPickup = routeStops[safePickupIdx]
  const selectedDrop = routeStops[safeDropIdx]

  const seatsLeft = Math.max(0, ride.seatsTotal - ride.seatsBooked)
  const isBike = ride.kind === 'bikepool'
  const unitFare = calculateSegmentFare(ride, safePickupIdx, safeDropIdx)
  const total = unitFare * seats
  const vehicle = getVehicleSync(ride.vehicleId)
  const progress = Math.round((step / 4) * 100)

  const validateAndNext = () => {
    setError('')
    if (step === 2) {
      if (dropIndex <= pickupIndex) {
        setError('Your pickup location must come before your drop location along the route.')
        return
      }
      if (seats < 1 || seats > seatsLeft) {
        setError(`Choose between 1 and ${seatsLeft} seat(s).`)
        return
      }
      if (isBike && seats !== 1) {
        setError('Bikepool rides allow a maximum of 1 passenger.')
        return
      }
    }
    setStep((s) => Math.min(4, s + 1))
  }

  const handleConfirm = async () => {
    setError('')
    setSubmitting(true)
    try {
      const res = await createBooking({
        userId: user.id,
        rideId,
        seats,
        note: note.trim(),
        pickup: selectedPickup?.name || ride.from,
        drop: selectedDrop?.name || ride.to,
        pickupIndex: safePickupIdx,
        dropIndex: safeDropIdx,
        unitFare,
        shareGender: Boolean(shareGender && user?.gender),
        passengerName: user?.name || 'Passenger',
        passengerAvatar: user?.avatar || '',
        passengerGender: shareGender ? (user?.gender || '') : '',
      })
      toast(t('booking.confirmedTitle'))
      navigate(`/book/${rideId}/confirmation?bookingId=${encodeURIComponent(res.booking.id)}`, {
        state: { booking: res.booking, ride, driver },
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <Link to={`/rides/${rideId}`} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-teal-900 hover:underline">
          <ArrowLeft size={15} /> {t('booking.back')}
        </Link>
        <h1 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">{t('booking.title')}</h1>

        <div className="mt-4">
          <div className="mb-2 flex justify-between text-[11px] font-semibold text-ink-400">
            {STEPS.map((st) => (
              <span key={st.id} className={st.id <= step ? 'text-teal-900' : ''}>
                {st.id}. {st.label}
              </span>
            ))}
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-ink-900/10">
            <div className="h-full rounded-full bg-teal-900 transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>

      {error && <div className="mb-4"><Alert tone="error">{error}</Alert></div>}

      <Card className="p-6 sm:p-8">
        {/* Step 1: Confirm Ride */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge tone={isBike ? 'orange' : 'teal'}>
                  {isBike ? <Bike size={12} /> : <Car size={12} />}
                  {isBike ? t('search.bike') : t('search.car')}
                </Badge>
                <span className="text-xs font-medium text-ink-600">{formatDate(ride.date)} · {formatTime(ride.time)}</span>
              </div>
              <Link to="/find-ride" className="text-xs font-semibold text-teal-900 hover:underline">Change ride</Link>
            </div>

            <RouteLine ride={ride} />

            <RouteMap
              from={ride.fromPoint || ride.from}
              to={ride.toPoint || ride.to}
              fromMeta={ride.fromMeta}
              toMeta={ride.toMeta}
              stops={ride.stops || []}
              routeGeometry={ride.routeGeometry || []}
              heightClass="h-48"
            />

            <div className="flex items-center gap-3 rounded-2xl bg-cream p-3.5">
              <Img src={driver?.avatar} alt="" className="h-11 w-11 rounded-full object-cover" />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1 font-semibold text-ink-900">
                  {driver?.name || 'Driver'}
                  {driver?.verified && <BadgeCheck size={14} className="text-teal-700" />}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-ink-600">
                  <Stars rating={driver?.rating || 0} /> {driver?.rating || 'New'} · {vehicle?.name || 'Vehicle'}
                </p>
              </div>
              <span className="font-display text-lg font-bold text-teal-900">{formatMoney(ride.pricePerSeat)}</span>
            </div>
          </div>
        )}

        {/* Step 2: Seats & Valid Route Pickup / Drop Selection */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <p className="mb-2 text-sm font-semibold text-ink-900">How many seats?</p>
              <div className="flex items-center gap-4">
                <Button
                  type="button"
                  variant="outline"
                  disabled={seats <= 1}
                  onClick={() => setSeats((s) => Math.max(1, s - 1))}
                  aria-label="Decrease seats"
                >−</Button>
                <span className="inline-flex min-w-12 items-center justify-center gap-1.5 font-display text-xl font-bold text-teal-900">
                  <Users size={17} /> {seats}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  disabled={seats >= seatsLeft || isBike}
                  onClick={() => setSeats((s) => Math.min(seatsLeft, s + 1))}
                  aria-label="Increase seats"
                >+</Button>
                <span className="text-xs text-ink-400">{seatsLeft} available</span>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="book-pickup" className="mb-1.5 block text-sm font-medium text-ink-900">
                  Pickup stop (on route)
                </label>
                <select
                  id="book-pickup"
                  value={pickupIndex}
                  onChange={(e) => {
                    const nextPick = Number(e.target.value)
                    setPickupIndex(nextPick)
                    if (dropIndex <= nextPick && nextPick < routeStops.length - 1) {
                      setDropIndex(nextPick + 1)
                    }
                  }}
                  className="w-full rounded-xl border border-ink-900/15 bg-white px-3.5 py-2.5 text-sm text-ink-900 focus:border-teal-900 focus:outline-none"
                >
                  {routeStops.slice(0, -1).map((stop, idx) => (
                    <option key={stop.key} value={idx}>{stop.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="book-drop" className="mb-1.5 block text-sm font-medium text-ink-900">
                  Drop stop (on route)
                </label>
                <select
                  id="book-drop"
                  value={dropIndex}
                  onChange={(e) => setDropIndex(Number(e.target.value))}
                  className="w-full rounded-xl border border-ink-900/15 bg-white px-3.5 py-2.5 text-sm text-ink-900 focus:border-teal-900 focus:outline-none"
                >
                  {routeStops.map((stop, idx) => (
                    idx > pickupIndex ? (
                      <option key={stop.key} value={idx}>{stop.label}</option>
                    ) : null
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-teal-50 px-4 py-2.5 text-xs text-teal-900">
              <span>Selected segment fare ({selectedPickup?.name} → {selectedDrop?.name})</span>
              <strong>{formatMoney(unitFare)} / seat</strong>
            </div>

            {user?.gender && (
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-700">
                <input
                  type="checkbox"
                  checked={shareGender}
                  onChange={(e) => setShareGender(e.target.checked)}
                  className="accent-teal-900"
                />
                Voluntarily share my gender ({user.gender}) with confirmed co-passengers on this ride
              </label>
            )}

            <Textarea
              label="Note for driver"
              rows={3}
              placeholder={t('booking.notePlaceholder')}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        )}

        {/* Step 3: Review Fare & Details */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="rounded-2xl bg-cream p-5 text-sm">
              <p className="font-display text-base font-bold text-ink-900">{ride.from} → {ride.to}</p>
              <p className="mt-1 text-xs text-ink-600">{formatDate(ride.date)} · {formatTime(ride.time)}</p>
              <div className="mt-3 space-y-1 text-xs text-ink-600">
                <p><strong>Pickup:</strong> {selectedPickup?.label}</p>
                <p><strong>Drop:</strong> {selectedDrop?.label}</p>
                <p><strong>Passengers:</strong> {seats}</p>
                {shareGender && user?.gender && <p><strong>Gender visibility:</strong> Shared ({user.gender})</p>}
                {note && <p><strong>Note:</strong> {note}</p>}
              </div>
            </div>

            <div className="space-y-2 border-b border-ink-900/10 pb-3 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-600">{formatMoney(unitFare)} × {seats}</span>
                <span className="font-medium">{formatMoney(total)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-600">{t('booking.bookingFee')}</span>
                <span className="font-medium text-green-700">₹0</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-ink-900">{t('booking.total')} ({t('booking.directShare')})</span>
              <span className="font-display text-2xl font-bold text-teal-900">{formatMoney(total)}</span>
            </div>
          </div>
        )}

        {/* Step 4: Final Confirm */}
        {step === 4 && (
          <div className="space-y-5 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal-50 text-teal-900">
              <ShieldCheck size={30} />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold text-ink-900">Ready to send your request?</h2>
              <p className="mt-1 text-sm text-ink-600">
                {seats} seat{seats > 1 ? 's' : ''} from <strong>{selectedPickup?.name}</strong> to <strong>{selectedDrop?.name}</strong> ({formatMoney(total)} direct share).
              </p>
            </div>
            <Alert tone="info">{t('booking.noOnlinePayment')}</Alert>
          </div>
        )}

        {/* Footer Buttons */}
        <div className="mt-8 flex items-center justify-between gap-3 border-t border-ink-900/8 pt-5">
          <Button type="button" variant="ghost" onClick={() => setStep((s) => Math.max(1, s - 1))} disabled={step === 1}>
            <ArrowLeft size={15} /> {t('booking.back')}
          </Button>

          {step < 4 ? (
            <Button type="button" onClick={validateAndNext} className="rounded-full px-6">
              {t('booking.continue')} <ArrowRight size={15} />
            </Button>
          ) : (
            <Button type="button" loading={submitting} onClick={handleConfirm} className="rounded-full px-6">
              <CheckCircle2 size={16} /> {t('booking.confirmBtn')}
            </Button>
          )}
        </div>
      </Card>
    </div>
  )
}
