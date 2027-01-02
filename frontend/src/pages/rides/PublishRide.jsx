import { useState, useEffect, useRef, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Car, Bike, CheckCircle2,
  ShieldAlert, Plus, X, Pencil, Check, Loader2, RefreshCw, Clock,
  Route as RouteIcon, Phone, Mail, MessageCircle,
} from 'lucide-react'
import Img from '../../components/Img'
import LocationInput from '../../components/LocationInput'
import RouteMap from '../../components/RouteMap'
import { Button, Input, Textarea, Card, Alert, Badge, Spinner, EmptyState } from '../../components/ui'
import { getMyVehicles, getMyDocuments, getMyPublishedRides, publishRide } from '../../services/rideService'
import { formatLocationLabel } from '../../services/locationService'
import { calculateRoadRoute, computeArrival, validatePhoneNumber } from '../../services/routingService'
import { clearRideDraft, loadRideDraft, saveRideDraft } from '../../utils/authValidation'
import {
  getDocumentStatus,
  getStatusMeta,
  getVehiclePublishEligibility,
  getVehicleVerificationStatus,
} from '../../utils/verification'
import { useAuth } from '../../context/AuthContext'
import { useRegion } from '../../context/RegionContext'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import { AMENITIES } from '../../data/constants'
import { formatMoney, formatDate, formatTime, formatDuration } from '../../utils/format'

const STEP_TITLES = [
  'Select vehicle',
  'Route & stops',
  'Date & time',
  'Passenger seats',
  'Price per passenger',
  'Contact info',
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
  const [docs, setDocs] = useState([])
  const [myRidesCount, setMyRidesCount] = useState(0)
  const [showOnboarding, setShowOnboarding] = useState(true)
  const [step, setStep] = useState(1)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Stop management state
  const [stopDraft, setStopDraft] = useState('')
  const [stopDraftMeta, setStopDraftMeta] = useState(null)
  const [editingStopIdx, setEditingStopIdx] = useState(null)
  const [editingStopText, setEditingStopText] = useState('')

  // Real OSRM routing state (never fabricated)
  const [routeLoading, setRouteLoading] = useState(false)
  const [routeError, setRouteError] = useState('')
  const [routeNonce, setRouteNonce] = useState(0)
  const routeAbortRef = useRef(null)
  const prevCountryRef = useRef(selectedCountry.code)

  const savedDraft = loadRideDraft()
  const [form, setForm] = useState({
    vehicleId: savedDraft?.vehicleId || '',
    from: savedDraft?.from || '',
    to: savedDraft?.to || '',
    fromPoint: savedDraft?.fromPoint || '',
    toPoint: savedDraft?.toPoint || '',
    fromMeta: savedDraft?.fromMeta || null,
    toMeta: savedDraft?.toMeta || null,
    fromPointMeta: savedDraft?.fromPointMeta || null,
    toPointMeta: savedDraft?.toPointMeta || null,
    stops: Array.isArray(savedDraft?.stops) ? savedDraft.stops : [],
    distanceKm: savedDraft?.distanceKm ?? null,
    durationMins: savedDraft?.durationMins ?? null,
    routeGeometry: [],
    routeLegDistances: Array.isArray(savedDraft?.routeLegDistances) ? savedDraft.routeLegDistances : [],
    date: savedDraft?.date || tomorrow(),
    time: savedDraft?.time || '08:00',
    seatsTotal: savedDraft?.seatsTotal || 3,
    pricePerSeat: savedDraft?.pricePerSeat || 400,
    contactPhone: savedDraft?.contactPhone || user?.phone || '',
    contactEmail: savedDraft?.contactEmail || user?.email || '',
    sameWhatsapp: savedDraft?.sameWhatsapp ?? true,
    contactWhatsapp: savedDraft?.contactWhatsapp || '',
    contactVisibility: savedDraft?.contactVisibility || 'confirmed_only',
    amenities: Array.isArray(savedDraft?.amenities) ? savedDraft.amenities : ['AC'],
    note: savedDraft?.note || '',
  })

  useEffect(() => {
    saveRideDraft(form)
  }, [form])

  useEffect(() => {
    let alive = true
    Promise.all([
      getMyVehicles(user.id),
      getMyDocuments(user.id).catch(() => []),
      getMyPublishedRides(user.id).catch(() => []),
    ]).then(([list, docList, rideList]) => {
      if (!alive) return
      setVehicles(list)
      setDocs(docList)
      setMyRidesCount(rideList.length)
      const firstEligible = list.find((v) => getVehiclePublishEligibility(v).eligible) || list[0]
      if (firstEligible) {
        setForm((prev) => ({
          ...prev,
          vehicleId: prev.vehicleId && list.some((v) => v.id === prev.vehicleId) ? prev.vehicleId : firstEligible.id,
          seatsTotal: prev.vehicleId ? prev.seatsTotal : (firstEligible.type === 'bike' ? 1 : Math.min(3, firstEligible.seats)),
          amenities: prev.vehicleId ? prev.amenities : (firstEligible.type === 'bike' ? [] : ['AC']),
        }))
      }
    })
    return () => { alive = false }
  }, [user.id])

  // Reset route inputs immediately when global country changes so no previous country's stops remain.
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
        fromPointMeta: null,
        toPointMeta: null,
        stops: [],
        distanceKm: null,
        durationMins: null,
        routeGeometry: [],
        routeLegDistances: [],
      }))
      setStopDraft('')
      setStopDraftMeta(null)
      setRouteError('')
    }
  }, [selectedCountry.code])

  const searchScope = selectedCountry.code || 'ALL'

  // Build ordered OSRM waypoints strictly from driver-entered locations only.
  const waypointKey = JSON.stringify({
    from: form.from.trim(),
    fromPoint: form.fromPoint.trim(),
    fromLat: form.fromPointMeta?.lat ?? form.fromMeta?.lat ?? null,
    fromLon: form.fromPointMeta?.lon ?? form.fromMeta?.lon ?? null,
    stops: form.stops.map((s) => ({ name: s.name.trim(), lat: s.lat ?? null, lon: s.lon ?? null })),
    to: form.to.trim(),
    toPoint: form.toPoint.trim(),
    toLat: form.toPointMeta?.lat ?? form.toMeta?.lat ?? null,
    toLon: form.toPointMeta?.lon ?? form.toMeta?.lon ?? null,
    country: searchScope,
    retry: routeNonce,
  })

  const runRouteCalculation = useCallback(async (signal) => {
    const startLabel = form.fromPoint.trim() || form.from.trim()
    const endLabel = form.toPoint.trim() || form.to.trim()
    if (!form.from.trim() || !form.to.trim()) {
      setRouteError('')
      setRouteLoading(false)
      setForm((prev) => ({
        ...prev,
        distanceKm: null,
        durationMins: null,
        routeGeometry: [],
        routeLegDistances: [],
      }))
      return
    }
    if (form.from.trim().toLowerCase() === form.to.trim().toLowerCase()) {
      setRouteError('Starting location and destination must be different.')
      return
    }

    const startMeta = form.fromPoint.trim() ? (form.fromPointMeta || null) : form.fromMeta
    const endMeta = form.toPoint.trim() ? (form.toPointMeta || null) : form.toMeta
    const waypoints = [
      {
        name: startLabel,
        lat: startMeta?.lat,
        lon: startMeta?.lon,
        countryCode: startMeta?.countryCode || searchScope,
      },
      ...form.stops.map((s) => ({
        name: s.name,
        lat: s.lat,
        lon: s.lon,
        countryCode: s.countryCode || searchScope,
      })),
      {
        name: endLabel,
        lat: endMeta?.lat,
        lon: endMeta?.lon,
        countryCode: endMeta?.countryCode || searchScope,
      },
    ]

    setRouteLoading(true)
    setRouteError('')
    try {
      const result = await calculateRoadRoute(waypoints, { countryCode: searchScope, signal })
      if (signal.aborted) return
      const resolvedStart = result.resolvedWaypoints[0]
      const resolvedEnd = result.resolvedWaypoints[result.resolvedWaypoints.length - 1]
      const resolvedStops = result.resolvedWaypoints.slice(1, -1)

      setForm((prev) => ({
        ...prev,
        distanceKm: result.distanceKm,
        durationMins: result.durationMins,
        routeGeometry: result.geometry,
        routeLegDistances: result.legDistancesKm,
        fromMeta: prev.fromMeta || { name: prev.from, lat: resolvedStart.lat, lon: resolvedStart.lon, countryCode: resolvedStart.countryCode },
        toMeta: prev.toMeta || { name: prev.to, lat: resolvedEnd.lat, lon: resolvedEnd.lon, countryCode: resolvedEnd.countryCode },
        stops: prev.stops.map((s, idx) =>
          resolvedStops[idx]
            ? { ...s, lat: resolvedStops[idx].lat, lon: resolvedStops[idx].lon, countryCode: resolvedStops[idx].countryCode }
            : s
        ),
      }))
    } catch (err) {
      if (err.name === 'AbortError' || signal.aborted) return
      setRouteError(err.message || 'Could not calculate road route. Please retry.')
      setForm((prev) => ({
        ...prev,
        distanceKm: null,
        durationMins: null,
        routeGeometry: [],
        routeLegDistances: [],
      }))
    } finally {
      if (!signal.aborted) setRouteLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waypointKey])

  // Debounced auto-recalculation whenever From, To, Pickup, Drop or any Stop changes.
  useEffect(() => {
    if (!form.from.trim() || !form.to.trim()) return
    const timer = setTimeout(() => {
      if (routeAbortRef.current) routeAbortRef.current.abort()
      const controller = new AbortController()
      routeAbortRef.current = controller
      runRouteCalculation(controller.signal)
    }, 500)

    return () => {
      clearTimeout(timer)
      if (routeAbortRef.current) routeAbortRef.current.abort()
    }
  }, [waypointKey, runRouteCalculation, form.from, form.to])

  if (!vehicles) return <Spinner label="Loading vehicles" />

  const selectedVehicle = vehicles.find((v) => v.id === form.vehicleId)
  const selectedEligibility = getVehiclePublishEligibility(selectedVehicle)
  const isBike = selectedVehicle?.type === 'bike'
  const arrivalInfo = computeArrival(form.date, form.time, form.durationMins)
  const dialCode = selectedCountry.dialCode || '+91'

  if (vehicles.length === 0) {
    return (
      <div className="mx-auto max-w-xl">
        <EmptyState
          icon={<ShieldAlert size={34} />}
          title="Register a car or bike first"
          body="Add your vehicle details in Vehicles & documents before publishing a ride."
          action={<Link to="/dashboard/vehicles"><Button>Add vehicle</Button></Link>}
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

  const addStop = () => {
    const label = stopDraft.trim()
    if (!label) return
    const entry = stopDraftMeta
      ? { name: label, lat: stopDraftMeta.lat, lon: stopDraftMeta.lon, countryCode: stopDraftMeta.countryCode }
      : { name: label }
    setForm((prev) => ({ ...prev, stops: [...prev.stops, entry] }))
    setStopDraft('')
    setStopDraftMeta(null)
  }

  const saveEditedStop = (idx) => {
    const label = editingStopText.trim()
    if (!label) return
    setForm((prev) => ({
      ...prev,
      stops: prev.stops.map((s, i) => (i === idx ? { name: label } : s)),
    }))
    setEditingStopIdx(null)
    setEditingStopText('')
  }

  const moveStop = (idx, dir) => {
    const target = idx + dir
    if (target < 0 || target >= form.stops.length) return
    setForm((prev) => {
      const next = [...prev.stops]
      const [item] = next.splice(idx, 1)
      next.splice(target, 0, item)
      return { ...prev, stops: next }
    })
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
    if (s === 1) {
      if (!form.vehicleId) return 'Select a vehicle.'
      if (!selectedEligibility.eligible) return selectedEligibility.reason
    }
    if (s === 2) {
      if (!form.from.trim() || !form.to.trim()) return 'Enter both origin and destination.'
      if (form.from.trim().toLowerCase() === form.to.trim().toLowerCase()) return 'Origin and destination must be different.'
      if (routeLoading) return 'Please wait while road distance and duration finish calculating.'
      if (routeError) return routeError
      if (!form.distanceKm || !form.durationMins) return 'Route distance could not be calculated yet. Click Retry route calculation.'
    }
    if (s === 3) {
      if (!form.date || !form.time) return 'Select date and time.'
      const today = new Date(); today.setHours(0, 0, 0, 0)
      if (new Date(form.date + 'T00:00:00') < today) return 'Pick today or a future date.'
    }
    if (s === 4) {
      const n = Number(form.seatsTotal)
      if (isBike && n !== 1) return 'Bikes carry a maximum of 1 passenger.'
      if (!n || n < 1 || n > (selectedVehicle?.seats || 6)) return `Choose 1 to ${selectedVehicle?.seats || 6} seats.`
    }
    if (s === 5 && (!form.pricePerSeat || Number(form.pricePerSeat) <= 0)) return 'Enter a fare above 0.'
    if (s === 6) {
      const phoneErr = validatePhoneNumber(form.contactPhone, searchScope)
      if (phoneErr) return phoneErr
      if (!form.contactEmail.trim() || !/^\S+@\S+\.\S+$/.test(form.contactEmail.trim())) {
        return 'Enter a valid email address.'
      }
      if (!form.sameWhatsapp) {
        const waErr = validatePhoneNumber(form.contactWhatsapp, searchScope)
        if (waErr) return `WhatsApp: ${waErr}`
      }
    }
    return ''
  }

  const next = () => {
    const err = validateStep(step)
    if (err) { setError(err); return }
    setError('')
    setStep((s) => Math.min(STEP_TITLES.length, s + 1))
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
      const driverContact = {
        phone: form.contactPhone.trim(),
        dialCode,
        email: form.contactEmail.trim(),
        whatsapp: form.sameWhatsapp ? form.contactPhone.trim() : form.contactWhatsapp.trim(),
        visibility: form.contactVisibility,
      }
      const ride = await publishRide({
        ...form,
        countryCode,
        arrivalTime: arrivalInfo?.arrivalTime || '',
        arrivalDayOffset: arrivalInfo?.dayOffset || 0,
        driverContact,
      }, user.id)
      clearRideDraft()
      toast('Ride published! It is now live in Find Ride and My Published Rides.')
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

  const onboardingSteps = [
    { label: 'Complete personal profile', done: Boolean(user?.name && user?.phone), to: '/dashboard/profile' },
    { label: 'Add profile photo', done: Boolean(user?.avatar), to: '/dashboard/profile' },
    { label: 'Verify mobile number', done: Boolean(user?.mobileVerified), to: '/dashboard/settings' },
    { label: 'Add vehicle information', done: vehicles.length > 0, to: '/dashboard/vehicles' },
    { label: 'Submit vehicle documents', done: docs.length > 0, to: '/dashboard/verification' },
    { label: 'Complete driver verification', done: Boolean(user?.verified || docs.some((d) => getDocumentStatus(d) === 'verified')), to: '/dashboard/verification' },
    { label: 'Publish first ride', done: myRidesCount > 0, to: null },
  ]
  const onboardingDoneCount = onboardingSteps.filter((s) => s.done).length
  const onboardingPct = Math.round((onboardingDoneCount / onboardingSteps.length) * 100)

  return (
    <div className="mx-auto max-w-2xl">
      {showOnboarding && onboardingDoneCount < onboardingSteps.length && (
        <Card className="mb-5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-teal-900">Driver onboarding checklist</h2>
              <p className="text-xs text-ink-600">{onboardingDoneCount} of {onboardingSteps.length} complete ({onboardingPct}%). Verification runs independently from publishing.</p>
            </div>
            <button type="button" onClick={() => setShowOnboarding(false)} className="text-xs font-medium text-ink-400 hover:text-ink-900">
              Hide
            </button>
          </div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-ink-900/10">
            <div className="h-full rounded-full bg-teal-900 transition-all" style={{ width: `${onboardingPct}%` }} />
          </div>
          <div className="mt-3 grid gap-1.5 text-xs sm:grid-cols-2">
            {onboardingSteps.map((os) => (
              <div key={os.label} className="flex items-center justify-between gap-2 rounded-lg bg-cream/60 px-2.5 py-1.5">
                <span className={`flex items-center gap-1.5 ${os.done ? 'text-green-700 font-medium' : 'text-ink-600'}`}>
                  <CheckCircle2 size={12} className={os.done ? 'text-green-600' : 'text-ink-300'} />
                  {os.label}
                </span>
                {!os.done && os.to && (
                  <Link to={os.to} className="shrink-0 text-[10px] font-semibold text-teal-900 hover:underline">Open</Link>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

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
          {/* Step 1: Select Vehicle */}
          {step === 1 && (
            <div className="space-y-4">
              <p className="text-xs text-ink-600">
                Choose any eligible car or bike. Verification badges are shown separately to passengers and do not block publishing unless a document is expired.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                {vehicles.map((v) => {
                  const selected = v.id === form.vehicleId
                  const bike = v.type === 'bike'
                  const vMeta = getStatusMeta(getVehicleVerificationStatus(v))
                  const elig = getVehiclePublishEligibility(v)
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => selectVehicle(v)}
                      className={`overflow-hidden rounded-2xl border-2 text-left transition ${
                        !elig.eligible
                          ? 'border-red-300 bg-red-50/40'
                          : selected
                            ? 'border-teal-900 bg-teal-50/50'
                            : 'border-ink-900/10 bg-white hover:border-teal-700/40'
                      }`}
                    >
                      <Img src={v.photo} alt={v.name} className="h-28 w-full object-cover" />
                      <div className="p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <Badge tone={bike ? 'orange' : 'teal'}>
                            {bike ? <Bike size={11} /> : <Car size={11} />} {bike ? 'Bike' : 'Car'}
                          </Badge>
                          <Badge tone={vMeta.tone}>{vMeta.label}</Badge>
                        </div>
                        <p className="mt-2 font-display text-sm font-bold text-ink-900">{v.name}</p>
                        <p className="font-mono text-[11px] text-ink-400">{v.number} · {bike ? '1 pillion max' : `${v.seats} seats`}</p>
                        {!elig.eligible && (
                          <p className="mt-1.5 text-[11px] font-medium text-red-700">{elig.reason}</p>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
              {selectedVehicle && !selectedEligibility.eligible && (
                <Alert tone="error">
                  {selectedEligibility.reason}{' '}
                  <Link to="/dashboard/vehicles" className="font-semibold underline">Update vehicle details</Link>
                </Alert>
              )}
            </div>
          )}

          {/* Step 2: Route, Stops & Automatic OSRM Calculation */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-ink-400">
                  Real road routes calculated via OSRM ({selectedCountry.name}).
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
                  label="From (Starting city)"
                  value={form.from}
                  onChange={(val) => setForm((prev) => ({ ...prev, from: val, fromMeta: null }))}
                  onSelect={(place) => setForm((prev) => ({ ...prev, fromMeta: place }))}
                  countryCode={searchScope}
                  stateBias={selectedState}
                  placeholder="City, town or district"
                />
                <LocationInput
                  id="offer-to"
                  label="To (Destination city)"
                  value={form.to}
                  onChange={(val) => setForm((prev) => ({ ...prev, to: val, toMeta: null }))}
                  onSelect={(place) => setForm((prev) => ({ ...prev, toMeta: place }))}
                  countryCode={searchScope}
                  stateBias={selectedState}
                  placeholder="City, town or district"
                  iconColor="text-orange-500"
                />
                <LocationInput
                  id="offer-pickup"
                  label="Pickup point (optional)"
                  value={form.fromPoint}
                  onChange={(val) => setForm((prev) => ({ ...prev, fromPoint: val, fromPointMeta: null }))}
                  onSelect={(place) => setForm((prev) => ({ ...prev, fromPointMeta: place }))}
                  countryCode={form.fromMeta?.countryCode || searchScope}
                  stateBias={form.fromMeta?.state || selectedState}
                  placeholder="Landmark, station or area"
                />
                <LocationInput
                  id="offer-drop"
                  label="Drop point (optional)"
                  value={form.toPoint}
                  onChange={(val) => setForm((prev) => ({ ...prev, toPoint: val, toPointMeta: null }))}
                  onSelect={(place) => setForm((prev) => ({ ...prev, toPointMeta: place }))}
                  countryCode={form.toMeta?.countryCode || searchScope}
                  stateBias={form.toMeta?.state || selectedState}
                  placeholder="Landmark, station or area"
                  iconColor="text-orange-500"
                />
              </div>

              {/* Manual Intermediate Stops (no auto-inserted cities) */}
              <div className="rounded-2xl border border-ink-900/10 bg-cream/60 p-4">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-600">
                  {t('common.intermediateStops')}
                </p>
                <p className="mb-3 text-[11px] text-ink-400">
                  Add only the stops you want to make. You can edit, remove, or reorder them anytime.
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <LocationInput
                    id="offer-stop"
                    className="flex-1"
                    value={stopDraft}
                    onChange={(val) => { setStopDraft(val); setStopDraftMeta(null) }}
                    onSelect={(place) => setStopDraftMeta(place)}
                    countryCode={searchScope}
                    stateBias={selectedState}
                    placeholder="e.g. Ahilyanagar"
                    iconColor="text-marigold-600"
                    compact
                  />
                  <Button type="button" variant="outline" onClick={addStop}>
                    <Plus size={14} /> Add Stop
                  </Button>
                </div>

                {form.stops.length > 0 && (
                  <ol className="mt-3 space-y-2">
                    {form.stops.map((st, idx) => (
                      <li key={`${st.name}-${idx}`} className="flex items-center gap-2 rounded-xl border border-ink-900/10 bg-white px-3 py-2 text-xs">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-marigold-500 text-[10px] font-bold text-ink-900">
                          {idx + 1}
                        </span>
                        {editingStopIdx === idx ? (
                          <input
                            type="text"
                            value={editingStopText}
                            onChange={(e) => setEditingStopText(e.target.value)}
                            className="flex-1 rounded border border-teal-900/30 px-2 py-1 text-xs focus:outline-none"
                            aria-label="Edit stop name"
                          />
                        ) : (
                          <span className="min-w-0 flex-1 truncate font-semibold text-ink-900">{st.name}</span>
                        )}
                        <div className="flex shrink-0 items-center gap-1">
                          {editingStopIdx === idx ? (
                            <button type="button" aria-label="Save stop" onClick={() => saveEditedStop(idx)} className="rounded p-1 text-green-700 hover:bg-green-50">
                              <Check size={13} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Edit ${st.name}`}
                              onClick={() => { setEditingStopIdx(idx); setEditingStopText(st.name) }}
                              className="rounded p-1 text-ink-400 hover:bg-cream hover:text-teal-900"
                            >
                              <Pencil size={13} />
                            </button>
                          )}
                          <button type="button" aria-label="Move stop up" disabled={idx === 0} onClick={() => moveStop(idx, -1)} className="rounded p-1 text-ink-400 hover:bg-cream disabled:opacity-30">
                            <ArrowUp size={13} />
                          </button>
                          <button type="button" aria-label="Move stop down" disabled={idx === form.stops.length - 1} onClick={() => moveStop(idx, 1)} className="rounded p-1 text-ink-400 hover:bg-cream disabled:opacity-30">
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove ${st.name}`}
                            onClick={() => setForm((prev) => ({ ...prev, stops: prev.stops.filter((_, i) => i !== idx) }))}
                            className="rounded p-1 text-red-500 hover:bg-red-50"
                          >
                            <X size={13} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              {/* Live OSRM Distance / Duration / Arrival Status */}
              {(routeLoading || routeError || form.distanceKm) && (
                <div className="rounded-2xl border border-ink-900/10 bg-white p-4">
                  {routeLoading ? (
                    <div className="flex items-center gap-2 text-sm text-teal-900">
                      <Loader2 size={16} className="animate-spin" />
                      <span>Calculating actual road distance and duration via OSRM…</span>
                    </div>
                  ) : routeError ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-medium text-red-600">{routeError}</p>
                      <Button type="button" variant="outline" className="px-3 py-1 text-xs" onClick={() => setRouteNonce((n) => n + 1)}>
                        <RefreshCw size={13} /> Retry
                      </Button>
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wide text-ink-400">Road distance</p>
                        <p className="mt-0.5 flex items-center gap-1 font-display text-lg font-bold text-teal-900">
                          <RouteIcon size={15} /> {form.distanceKm} km
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wide text-ink-400">Est. duration</p>
                        <p className="mt-0.5 flex items-center gap-1 font-display text-lg font-bold text-ink-900">
                          <Clock size={15} /> {formatDuration(form.durationMins)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wide text-ink-400">Est. arrival</p>
                        <p className="mt-0.5 font-display text-lg font-bold text-ink-900">
                          {arrivalInfo ? formatTime(arrivalInfo.arrivalTime) : '—'}
                          {arrivalInfo?.dayOffset > 0 && (
                            <span className="ml-1 text-xs font-medium text-orange-600">+{arrivalInfo.dayOffset}d</span>
                          )}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Interactive Route Preview */}
              {(form.from || form.to) && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-600">{t('common.routePreview')}</p>
                  <RouteMap
                    from={form.fromPoint || form.from}
                    to={form.toPoint || form.to}
                    fromMeta={form.fromPointMeta || form.fromMeta}
                    toMeta={form.toPointMeta || form.toMeta}
                    stops={form.stops}
                    routeGeometry={form.routeGeometry}
                    heightClass="h-60"
                  />
                </div>
              )}
            </div>
          )}

          {/* Step 3: Date & Time */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Departure date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                <Input label="Departure time" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
              </div>
              {arrivalInfo && (
                <div className="rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-900">
                  Estimated arrival: <strong>{formatTime(arrivalInfo.arrivalTime)}</strong>
                  {arrivalInfo.dayOffset > 0 ? ` (${formatDate(arrivalInfo.arrivalDate)})` : ` on ${formatDate(form.date)}`}
                  {' '}· {form.distanceKm} km · {formatDuration(form.durationMins)}
                </div>
              )}
            </div>
          )}

          {/* Step 4: Passenger Seats */}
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
                <p className="mt-1 text-xs text-ink-600">{isBike ? '1 pillion max (bike rule)' : `up to ${maxSeats}`}</p>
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

          {/* Step 5: Fare */}
          {step === 5 && (
            <div className="space-y-4">
              <Input
                label={`Fair contribution per passenger (${selectedCountry.symbol || '₹'})`}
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

          {/* Step 6: Contact Information */}
          {step === 6 && (
            <div className="space-y-4">
              <p className="text-xs text-ink-600">
                Provide contact details for ride coordination. By default, private numbers are hidden until you confirm a passenger&apos;s booking.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label={`Mobile number (${dialCode})`}
                  type="tel"
                  placeholder={selectedCountry.code === 'IN' ? '98220 11223' : '555 010 2030'}
                  value={form.contactPhone}
                  onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                />
                <Input
                  label="Email address"
                  type="email"
                  placeholder="driver@example.com"
                  value={form.contactEmail}
                  onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-ink-900">
                <input
                  type="checkbox"
                  checked={form.sameWhatsapp}
                  onChange={(e) => setForm({ ...form, sameWhatsapp: e.target.checked })}
                  className="accent-teal-900"
                />
                Use same mobile number for WhatsApp
              </label>

              {!form.sameWhatsapp && (
                <Input
                  label={`WhatsApp number (${dialCode})`}
                  type="tel"
                  placeholder={selectedCountry.code === 'IN' ? '98220 11223' : '555 010 2030'}
                  value={form.contactWhatsapp}
                  onChange={(e) => setForm({ ...form, contactWhatsapp: e.target.value })}
                />
              )}

              <div>
                <label htmlFor="contact-visibility" className="mb-1.5 block text-sm font-medium text-ink-900">
                  Contact visibility
                </label>
                <select
                  id="contact-visibility"
                  value={form.contactVisibility}
                  onChange={(e) => setForm({ ...form, contactVisibility: e.target.value })}
                  className="w-full rounded-xl border border-ink-900/15 bg-white px-3.5 py-2.5 text-sm text-ink-900 focus:border-teal-900 focus:outline-none"
                >
                  <option value="confirmed_only">Confirmed passengers only (recommended)</option>
                  <option value="logged_in">Signed-in YATRIO members</option>
                </select>
              </div>
            </div>
          )}

          {/* Step 7: Preferences */}
          {step === 7 && (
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
                placeholder="Luggage limit, meeting landmark, or ride preferences."
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
              />
            </div>
          )}

          {/* Step 8: Review & Publish */}
          {step === 8 && (
            <div className="space-y-4 rounded-2xl bg-cream p-5 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <div>
                  <p className="font-display text-lg font-bold text-ink-900">
                    {form.from}{form.stops.length > 0 ? ` → ${form.stops.map((s) => s.name).join(' → ')}` : ''} → {form.to}
                  </p>
                  <p className="text-xs text-ink-600">
                    {formatLocationLabel(form.from, form.fromMeta)} to {formatLocationLabel(form.to, form.toMeta)}
                  </p>
                </div>
                <p className="shrink-0 font-display text-xl font-bold text-teal-900">{formatMoney(form.pricePerSeat)}/seat</p>
              </div>
              <p className="text-xs text-ink-600">
                {formatDate(form.date)} · Departs {formatTime(form.time)}
                {arrivalInfo ? ` · Arrives ~${formatTime(arrivalInfo.arrivalTime)}` : ''}
                {' '}· {seatValue} seat{seatValue > 1 ? 's' : ''} · {selectedVehicle?.name}
                {' '}· {form.distanceKm} km · {formatDuration(form.durationMins)}
              </p>
              <div className="flex flex-wrap gap-3 text-xs text-ink-600">
                <span className="inline-flex items-center gap-1"><Phone size={12} /> {dialCode} {form.contactPhone}</span>
                <span className="inline-flex items-center gap-1"><MessageCircle size={12} /> {form.sameWhatsapp ? form.contactPhone : form.contactWhatsapp}</span>
                <span className="inline-flex items-center gap-1"><Mail size={12} /> {form.contactEmail}</span>
              </div>
              <p className="text-[11px] text-ink-400">
                Privacy: {form.contactVisibility === 'confirmed_only' ? 'Shared only with confirmed passengers.' : 'Visible to signed-in YATRIO members.'}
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

          {step < STEP_TITLES.length ? (
            <Button type="button" onClick={next} className="rounded-full px-6" disabled={step === 2 && routeLoading}>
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
