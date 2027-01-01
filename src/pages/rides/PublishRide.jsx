import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Car, Bike, CheckCircle2, ShieldAlert } from 'lucide-react'
import Img from '../../components/Img'
import LocationInput from '../../components/LocationInput'
import RouteMap from '../../components/RouteMap'
import { Button, Input, Textarea, Card, Alert, Badge, Spinner, EmptyState } from '../../components/ui'
import { getMyVehicles, publishRide } from '../../services/rideService'
import { estimateDistanceKm, formatLocationLabel } from '../../services/locationService'
import { useAuth } from '../../context/AuthContext'
import { useRegion } from '../../context/RegionContext'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import { AMENITIES } from '../../data/constants'
import { formatMoney, formatDate, formatTime } from '../../utils/format'
import { Plus, X } from 'lucide-react'

const STEP_TITLES = [
  'Select vehicle',
  'Route',
  'Date & time',
  'Passenger seats',
  'Price per passenger',
  'Preferences',
  'Review & publish',
]

const tomorrow = () => {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d.toISOString().slice(0, 10)
}

export default function PublishRide() {
  const { user } = useAuth()
  const { selectedCountry, states, selectedState, setSelectedState } = useRegion()
  const { t } = useLanguage()
  const toast = useToast()
  const navigate = useNavigate()

  const [vehicles, setVehicles] = useState(null)
  const [step, setStep] = useState(1)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [stopDraft, setStopDraft] = useState('')
  const [stopDraftMeta, setStopDraftMeta] = useState(null)
  const prevCountryRef = useRef(selectedCountry.code)
  const [form, setForm] = useState({
    vehicleId: '',
    from: '',
    to: '',
    fromPoint: '',
    toPoint: '',
    fromMeta: null,
    toMeta: null,
    stops: [],
    distanceKm: 150,
    durationMins: 210,
    date: tomorrow(),
    time: '08:00',
    seatsTotal: 3,
    pricePerSeat: 400,
    amenities: ['AC'],
    note: '',
  })

  useEffect(() => {
    let alive = true
    getMyVehicles(user.id).then((list) => {
      if (!alive) return
      setVehicles(list)
      const firstApproved = list.find((v) => v.approved)
      if (firstApproved) {
        setForm((prev) => ({
          ...prev,
          vehicleId: firstApproved.id,
          seatsTotal: firstApproved.type === 'bike' ? 1 : Math.min(3, firstApproved.seats),
          amenities: firstApproved.type === 'bike' ? [] : ['AC'],
        }))
      }
    })
    return () => { alive = false }
  }, [user.id])

  // Reset previous country's route locations when user switches country.
  useEffect(() => {
    if (prevCountryRef.current !== selectedCountry.code) {
      prevCountryRef.current = selectedCountry.code
      setForm((prev) => ({
        ...prev,
        from: '',
        to: '',
        fromPoint: '',
        toPoint: '',
        fromMeta: null,
        toMeta: null,
        stops: [],
      }))
      setStopDraft('')
      setStopDraftMeta(null)
    }
  }, [selectedCountry.code])

  const updateRouteMeta = (key, place) => {
    setForm((prev) => {
      const next = { ...prev, [key]: place }
      const km = estimateDistanceKm(next.fromMeta, next.toMeta)
      if (km) {
        next.distanceKm = km
        next.durationMins = Math.max(15, Math.round((km / 55) * 60))
      }
      return next
    })
  }

  if (!vehicles) return <Spinner label="Loading vehicles" />

  const approvedVehicles = vehicles.filter((v) => v.approved)
  const selectedVehicle = approvedVehicles.find((v) => v.id === form.vehicleId)
  const isBike = selectedVehicle?.type === 'bike'

  if (approvedVehicles.length === 0) {
    return (
      <div className="mx-auto max-w-xl">
        <EmptyState
          icon={<ShieldAlert size={34} />}
          title="Add an approved vehicle"
          body="You need an approved car or bike before offering a ride."
          action={<Link to="/dashboard/vehicles"><Button>Manage vehicles</Button></Link>}
        />
      </div>
    )
  }

  const selectVehicle = (v) => {
    setForm((prev) => ({
      ...prev,
      vehicleId: v.id,
      seatsTotal: v.type === 'bike' ? 1 : Math.min(prev.seatsTotal || 3, v.seats),
      amenities: v.type === 'bike' ? prev.amenities.filter((a) => a !== 'AC' && a !== 'Music') : prev.amenities,
    }))
    setError('')
  }

  const toggleAmenity = (amenity) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }))
  }

  const validateStep = (s) => {
    if (s === 1 && !form.vehicleId) return 'Select a vehicle.'
    if (s === 2) {
      if (!form.from.trim() || !form.to.trim()) return 'Enter both origin and destination.'
      if (form.from.trim().toLowerCase() === form.to.trim().toLowerCase()) return 'Locations must be different.'
    }
    if (s === 3) {
      if (!form.date || !form.time) return 'Select date and time.'
      const today = new Date(); today.setHours(0, 0, 0, 0)
      if (new Date(form.date + 'T00:00:00') < today) return 'Pick today or a future date.'
    }
    if (s === 4) {
      const n = Number(form.seatsTotal)
      if (isBike && n !== 1) return 'Bikes carry 1 passenger.'
      if (!n || n < 1 || n > (selectedVehicle?.seats || 6)) return `Choose 1 to ${selectedVehicle?.seats || 6} seats.`
    }
    if (s === 5 && (!form.pricePerSeat || Number(form.pricePerSeat) <= 0)) return 'Enter a fare above 0.'
    return ''
  }

  const next = () => {
    const err = validateStep(step)
    if (err) { setError(err); return }
    setError('')
    setStep((s) => Math.min(7, s + 1))
  }

  const back = () => {
    setError('')
    setStep((s) => Math.max(1, s - 1))
  }

  const handlePublish = async () => {
    setError('')
    setSaving(true)
    try {
      const countryCode =
        form.fromMeta?.countryCode ||
        (selectedCountry.code !== 'ALL' ? selectedCountry.code : 'IN')
      const ride = await publishRide({ ...form, countryCode }, user.id)
      toast('Ride published.')
      navigate(`/rides/${ride.id}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const maxSeats = isBike ? 1 : selectedVehicle?.seats || 4
  const seatValue = isBike ? 1 : Number(form.seatsTotal)
  const progress = Math.round((step / STEP_TITLES.length) * 100)
  const searchScope = selectedCountry.code || 'ALL'

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-ink-400">
          <span>Step {step} of {STEP_TITLES.length}</span>
          <span>{STEP_TITLES[step - 1]}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-ink-900/10">
          <div className="h-full rounded-full bg-teal-900 transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <Card className="p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-ink-900">{STEP_TITLES[step - 1]}</h1>

        {error && <div className="mt-4"><Alert tone="error">{error}</Alert></div>}

        <div className="mt-6">
          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {approvedVehicles.map((v) => {
                const selected = v.id === form.vehicleId
                const bike = v.type === 'bike'
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => selectVehicle(v)}
                    className={`overflow-hidden rounded-2xl border-2 text-left transition ${
                      selected ? 'border-teal-900 bg-teal-50/50' : 'border-ink-900/10 bg-white hover:border-teal-700/40'
                    }`}
                  >
                    <Img src={v.photo} alt={v.name} className="h-28 w-full object-cover" />
                    <div className="p-3.5">
                      <div className="flex items-center justify-between">
                        <Badge tone={bike ? 'orange' : 'teal'}>
                          {bike ? <Bike size={11} /> : <Car size={11} />} {bike ? 'Bike' : 'Car'}
                        </Badge>
                        <span className="font-mono text-[11px] text-ink-400">{v.number}</span>
                      </div>
                      <p className="mt-2 font-display text-sm font-bold text-ink-900">{v.name}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-ink-400">
                  Type any city, town, village, district or landmark ({selectedCountry.name}).
                </p>
                {states.length > 0 && (
                  <select
                    aria-label="Select state or province"
                    value={selectedState}
                    onChange={(e) => setSelectedState(e.target.value)}
                    className="max-w-[200px] truncate rounded-full border border-ink-900/15 bg-cream px-3 py-1 text-xs font-semibold text-ink-900 focus:border-teal-900 focus:outline-none"
                  >
                    <option value="">All states ({states.length})</option>
                    {states.map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                )}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <LocationInput
                  id="offer-from"
                  label="From"
                  value={form.from}
                  onChange={(val) => setForm((prev) => ({ ...prev, from: val }))}
                  onSelect={(place) => updateRouteMeta('fromMeta', place)}
                  countryCode={searchScope}
                  stateBias={selectedState}
                  placeholder="City, town or district"
                />
                <LocationInput
                  id="offer-to"
                  label="To"
                  value={form.to}
                  onChange={(val) => setForm((prev) => ({ ...prev, to: val }))}
                  onSelect={(place) => updateRouteMeta('toMeta', place)}
                  countryCode={searchScope}
                  stateBias={selectedState}
                  placeholder="City, town or district"
                  iconColor="text-orange-500"
                />
                <LocationInput
                  id="offer-pickup"
                  label="Pickup point"
                  value={form.fromPoint}
                  onChange={(val) => setForm((prev) => ({ ...prev, fromPoint: val }))}
                  countryCode={form.fromMeta?.countryCode || searchScope}
                  stateBias={form.fromMeta?.state || selectedState}
                  placeholder="Landmark, area or street"
                />
                <LocationInput
                  id="offer-drop"
                  label="Drop point"
                  value={form.toPoint}
                  onChange={(val) => setForm((prev) => ({ ...prev, toPoint: val }))}
                  countryCode={form.toMeta?.countryCode || searchScope}
                  stateBias={form.toMeta?.state || selectedState}
                  placeholder="Landmark, area or street"
                  iconColor="text-orange-500"
                />
                <Input label="Distance (km)" type="number" min="1" value={form.distanceKm} onChange={(e) => setForm({ ...form, distanceKm: e.target.value })} />
                <Input label="Duration (mins)" type="number" min="10" value={form.durationMins} onChange={(e) => setForm({ ...form, durationMins: e.target.value })} />
              </div>

              {/* Intermediate Stops */}
              <div className="rounded-2xl border border-ink-900/10 bg-cream/60 p-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-600">
                  {t('common.intermediateStops')}
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <LocationInput
                    id="offer-stop"
                    className="flex-1"
                    value={stopDraft}
                    onChange={(val) => setStopDraft(val)}
                    onSelect={(place) => setStopDraftMeta(place)}
                    countryCode={searchScope}
                    stateBias={selectedState}
                    placeholder="Intermediate city, town or landmark"
                    iconColor="text-marigold-600"
                    compact
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      if (!stopDraft.trim()) return
                      const entry = stopDraftMeta
                        ? { name: stopDraft.trim(), lat: stopDraftMeta.lat, lon: stopDraftMeta.lon }
                        : { name: stopDraft.trim() }
                      setForm((prev) => ({ ...prev, stops: [...prev.stops, entry] }))
                      setStopDraft('')
                      setStopDraftMeta(null)
                    }}
                  >
                    <Plus size={14} /> {t('common.addStop')}
                  </Button>
                </div>

                {form.stops.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {form.stops.map((st, idx) => (
                      <span key={`${st.name}-${idx}`} className="inline-flex items-center gap-1.5 rounded-full bg-marigold-100 px-3 py-1 text-xs font-semibold text-ink-900">
                        {st.name}
                        <button
                          type="button"
                          aria-label={`Remove stop ${st.name}`}
                          onClick={() => setForm((prev) => ({ ...prev, stops: prev.stops.filter((_, i) => i !== idx) }))}
                          className="rounded-full p-0.5 hover:bg-marigold-400/40"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Interactive Route Preview */}
              {(form.from || form.to) && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-600">{t('common.routePreview')}</p>
                  <RouteMap
                    from={form.from}
                    to={form.to}
                    fromMeta={form.fromMeta}
                    toMeta={form.toMeta}
                    stops={form.stops}
                    heightClass="h-56"
                  />
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              <Input label="Time" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
            </div>
          )}

          {step === 4 && (
            <div className="flex items-center justify-center gap-6 rounded-2xl bg-cream py-10">
              <button
                type="button"
                disabled={isBike || seatValue <= 1}
                onClick={() => setForm((prev) => ({ ...prev, seatsTotal: Math.max(1, Number(prev.seatsTotal) - 1) }))}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-ink-900/15 bg-white text-xl font-bold text-teal-900 disabled:opacity-35"
                aria-label="Decrease seats"
              >−</button>
              <div className="text-center">
                <p className="font-display text-5xl font-bold text-teal-900">{seatValue}</p>
                <p className="mt-1 text-xs text-ink-600">{isBike ? '1 pillion max' : `up to ${maxSeats}`}</p>
              </div>
              <button
                type="button"
                disabled={isBike || seatValue >= maxSeats}
                onClick={() => setForm((prev) => ({ ...prev, seatsTotal: Math.min(maxSeats, Number(prev.seatsTotal) + 1) }))}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-ink-900/15 bg-white text-xl font-bold text-teal-900 disabled:opacity-35"
                aria-label="Increase seats"
              >+</button>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <Input
                label={`Fair contribution per seat (${selectedCountry.symbol || '₹'})`}
                type="number"
                min="1"
                value={form.pricePerSeat}
                onChange={(e) => setForm({ ...form, pricePerSeat: e.target.value })}
              />
              <div className="flex flex-wrap gap-2">
                {[250, 350, 450, 600, 800].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setForm({ ...form, pricePerSeat: p })}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                      Number(form.pricePerSeat) === p ? 'border-teal-900 bg-teal-900 text-white' : 'border-ink-900/15 bg-cream text-ink-900'
                    }`}
                  >
                    {formatMoney(p)}
                  </button>
                ))}
              </div>
              <p className="text-sm text-ink-600">
                Total share if full: <strong className="text-teal-900">{formatMoney(seatValue * (Number(form.pricePerSeat) || 0))}</strong>
              </p>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2">
                {AMENITIES.map((a) => {
                  const active = form.amenities.includes(a)
                  return (
                    <button
                      key={a}
                      type="button"
                      onClick={() => toggleAmenity(a)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                        active ? 'border-teal-900 bg-teal-900 text-white' : 'border-ink-900/15 bg-white text-ink-600'
                      }`}
                    >
                      {a}
                    </button>
                  )
                })}
              </div>
              <Textarea
                label="Note (optional)"
                rows={3}
                placeholder="Luggage limit, stops, or landmark details."
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
              />
            </div>
          )}

          {step === 7 && (
            <div className="space-y-4 rounded-2xl bg-cream p-5 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <div>
                  <p className="font-display text-lg font-bold text-ink-900">
                    {form.from} → {form.to}
                  </p>
                  <p className="text-xs text-ink-600">
                    {formatLocationLabel(form.from, form.fromMeta)} to {formatLocationLabel(form.to, form.toMeta)}
                  </p>
                </div>
                <p className="shrink-0 font-display text-xl font-bold text-teal-900">{formatMoney(form.pricePerSeat)}/seat</p>
              </div>
              <p className="text-xs text-ink-600">
                {formatDate(form.date)} · {formatTime(form.time)} · {seatValue} seat{seatValue > 1 ? 's' : ''} · {selectedVehicle?.name} · {form.distanceKm} km
              </p>
              {form.amenities.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {form.amenities.map((a) => <Badge key={a} tone="teal">{a}</Badge>)}
                </div>
              )}
              {form.note && <p className="text-xs text-ink-600">{form.note}</p>}
            </div>
          )}
        </div>

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-ink-900/8 pt-5">
          <Button type="button" variant="ghost" onClick={back} disabled={step === 1}>
            <ArrowLeft size={15} /> Back
          </Button>

          {step < 7 ? (
            <Button type="button" onClick={next} className="rounded-full px-6">
              Continue <ArrowRight size={15} />
            </Button>
          ) : (
            <Button type="button" loading={saving} onClick={handlePublish} className="rounded-full px-6">
              <CheckCircle2 size={15} /> Publish ride
            </Button>
          )}
        </div>
      </Card>
    </div>
  )
}
