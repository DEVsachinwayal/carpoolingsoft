import { useState, useEffect, useRef } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import {
  SlidersHorizontal, SearchX, Car, Bike, Heart, ArrowLeftRight, X, Zap, RotateCcw,
} from 'lucide-react'
import RideCard, { isDemoRide } from '../../components/RideCard'
import LocationInput from '../../components/LocationInput'
import { Button, Input, Select, RideCardSkeleton, EmptyState, Alert, Card } from '../../components/ui'
import { searchRides, getVehicleSync } from '../../services/rideService'
import { getUser } from '../../services/authService'
import { estimateDistanceKm } from '../../services/locationService'
import { hasRideDeparted } from '../../services/storage'
import { isFavouriteRoute, toggleFavouriteRoute } from '../../services/preferencesService'
import { useRegion } from '../../context/RegionContext'
import { useLanguage } from '../../context/LanguageContext'

const TIME_WINDOWS = [
  { id: 'all', label: 'Any time' },
  { id: 'early', label: '00:00 – 06:00' },
  { id: 'morning', label: '06:00 – 12:00' },
  { id: 'afternoon', label: '12:00 – 18:00' },
  { id: 'evening', label: '18:00 – 24:00' },
]

const AMENITY_FILTERS = [
  { key: 'AC', label: 'AC' },
  { key: 'power', label: 'Power outlets / Charging', match: ['Power outlets', 'Charging point'] },
  { key: 'No smoking', label: 'No smoking' },
  { key: 'Pet friendly', label: 'Pet friendly' },
  { key: 'Music', label: 'Music' },
  { key: 'Extra luggage', label: 'Extra luggage' },
]

function matchesTimeWindow(timeStr, windowId) {
  if (!windowId || windowId === 'all') return true
  const hour = Number(String(timeStr || '00:00').split(':')[0])
  if (Number.isNaN(hour)) return true
  if (windowId === 'early') return hour >= 0 && hour < 6
  if (windowId === 'morning') return hour >= 6 && hour < 12
  if (windowId === 'afternoon') return hour >= 12 && hour < 18
  if (windowId === 'evening') return hour >= 18 && hour <= 23
  return true
}

export default function SearchRides() {
  const [params, setParams] = useSearchParams()
  const { selectedCountry, states, selectedState, setSelectedState } = useRegion()
  const { t } = useLanguage()
  const [rides, setRides] = useState(null)
  const [returnRides, setReturnRides] = useState([])
  const [drivers, setDrivers] = useState({})
  const [error, setError] = useState('')
  const [showFilters, setShowFilters] = useState(true)
  const [favTick, setFavTick] = useState(0)

  const [filters, setFilters] = useState({
    from: params.get('from') || '',
    to: params.get('to') || '',
    fromMeta: null,
    toMeta: null,
    date: params.get('date') || '',
    returnDate: params.get('returnDate') || '',
    kind: params.get('kind') || 'all',
    countryCode: selectedCountry?.code || params.get('country') || 'ALL',
    maxPrice: '',
    minSeats: params.get('passengers') || '1',
    sort: 'soonest',
    timeWindow: 'all',
    verifiedOnly: false,
    instantOnly: false,
    maxTwoBack: false,
    hideDeparted: true,
    selectedAmenities: [],
  })

  const prevCountryRef = useRef(selectedCountry?.code)

  // Reset previous country's route/state selections immediately on country change.
  useEffect(() => {
    const nextCode = selectedCountry?.code || 'ALL'
    if (prevCountryRef.current !== nextCode) {
      prevCountryRef.current = nextCode
      setFilters((prev) => ({
        ...prev,
        from: '',
        to: '',
        fromMeta: null,
        toMeta: null,
        countryCode: nextCode,
      }))
      setSelectedState('')
      const nextParams = new URLSearchParams(params)
      nextParams.delete('from')
      nextParams.delete('to')
      if (nextCode === 'ALL') nextParams.delete('country')
      else nextParams.set('country', nextCode)
      setParams(nextParams, { replace: true })
    }
  }, [selectedCountry?.code, params, setParams, setSelectedState])

  useEffect(() => {
    let alive = true
    setRides(null)
    setError('')

    const fetchReturn = filters.returnDate && filters.from.trim() && filters.to.trim()
      ? searchRides({
          from: filters.to,
          to: filters.from,
          date: filters.returnDate,
          kind: filters.kind,
          countryCode: filters.countryCode,
        })
      : Promise.resolve([])

    Promise.all([
      searchRides({
        from: filters.from,
        to: filters.to,
        date: filters.date,
        kind: filters.kind,
        countryCode: filters.countryCode,
      }),
      fetchReturn,
    ])
      .then(async ([outbound, ret]) => {
        if (!alive) return
        const combined = [...outbound, ...ret]
        const info = {}
        for (const r of combined) {
          if (!info[r.driverId]) {
            const u = await getUser(r.driverId)
            info[r.driverId] = u
              ? { name: u.name, avatar: u.avatar, rating: u.rating || 0, verified: !!u.verified }
              : { name: 'Member', avatar: null, rating: 0, verified: false }
          }
        }
        if (alive) {
          setDrivers(info)
          setRides(outbound)
          setReturnRides(ret)
        }
      })
      .catch(() => alive && setError('Could not load rides. Please try again.'))
    return () => { alive = false }
  }, [filters.from, filters.to, filters.date, filters.returnDate, filters.kind, filters.countryCode])

  const set = (k) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setFilters((prev) => ({
      ...prev,
      [k]: value,
      ...(k === 'kind' && value === 'bikepool' ? { minSeats: '1' } : {}),
    }))
  }

  const swapLocations = () => {
    setFilters((prev) => ({
      ...prev,
      from: prev.to,
      to: prev.from,
      fromMeta: prev.toMeta,
      toMeta: prev.fromMeta,
    }))
  }

  const toggleAmenity = (key) => {
    setFilters((prev) => ({
      ...prev,
      selectedAmenities: prev.selectedAmenities.includes(key)
        ? prev.selectedAmenities.filter((k) => k !== key)
        : [...prev.selectedAmenities, key],
    }))
  }

  const updateKind = (kind) => {
    const next = new URLSearchParams(params)
    if (kind === 'all') next.delete('kind')
    else next.set('kind', kind)
    setParams(next, { replace: true })
    setFilters((prev) => ({ ...prev, kind, ...(kind === 'bikepool' ? { minSeats: '1' } : {}) }))
  }

  const applyLocal = (list) => {
    let out = [...list]
    if (filters.hideDeparted) out = out.filter((r) => !hasRideDeparted(r))
    if (filters.maxPrice) out = out.filter((r) => Number(r.pricePerSeat) <= Number(filters.maxPrice))
    if (filters.minSeats) out = out.filter((r) => Math.max(0, r.seatsTotal - r.seatsBooked) >= Number(filters.minSeats))
    if (filters.timeWindow !== 'all') out = out.filter((r) => matchesTimeWindow(r.time, filters.timeWindow))
    if (filters.verifiedOnly) out = out.filter((r) => drivers[r.driverId]?.verified)
    if (filters.instantOnly) out = out.filter((r) => r.instantBooking || r.amenities?.includes('Instant booking'))
    if (filters.maxTwoBack) out = out.filter((r) => r.maxBackSeat === 2 || r.amenities?.includes('Max 2 in back seat'))
    if (filters.selectedAmenities.length > 0) {
      out = out.filter((r) => {
        const listAm = r.amenities || []
        return filters.selectedAmenities.every((key) => {
          const def = AMENITY_FILTERS.find((a) => a.key === key)
          const candidates = def?.match || [key]
          return candidates.some((c) => listAm.includes(c))
        })
      })
    }

    if (filters.sort === 'priceLow') out.sort((a, b) => Number(a.pricePerSeat) - Number(b.pricePerSeat))
    else if (filters.sort === 'priceHigh') out.sort((a, b) => Number(b.pricePerSeat) - Number(a.pricePerSeat))
    else if (filters.sort === 'duration') out.sort((a, b) => Number(a.durationMins || 9999) - Number(b.durationMins || 9999))
    else if (filters.sort === 'seats') out.sort((a, b) => (b.seatsTotal - b.seatsBooked) - (a.seatsTotal - a.seatsBooked))
    else if (filters.sort === 'rating') out.sort((a, b) => (drivers[b.driverId]?.rating || 0) - (drivers[a.driverId]?.rating || 0))
    else if (filters.sort === 'closestPickup' && filters.fromMeta?.lat) {
      out.sort((a, b) => (estimateDistanceKm(filters.fromMeta, a.fromMeta) ?? 99999) - (estimateDistanceKm(filters.fromMeta, b.fromMeta) ?? 99999))
    } else if (filters.sort === 'closestDrop' && filters.toMeta?.lat) {
      out.sort((a, b) => (estimateDistanceKm(filters.toMeta, a.toMeta) ?? 99999) - (estimateDistanceKm(filters.toMeta, b.toMeta) ?? 99999))
    } else {
      out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    }
    return out
  }

  const clearAllFilters = () => {
    setParams({}, { replace: true })
    setSelectedState('')
    setFilters({
      from: '',
      to: '',
      fromMeta: null,
      toMeta: null,
      date: '',
      returnDate: '',
      kind: 'all',
      countryCode: selectedCountry?.code || 'ALL',
      maxPrice: '',
      minSeats: '1',
      sort: 'soonest',
      timeWindow: 'all',
      verifiedOnly: false,
      instantOnly: false,
      maxTwoBack: false,
      hideDeparted: true,
      selectedAmenities: [],
    })
  }

  const canSaveFav = filters.from.trim() && filters.to.trim()
  const isSaved = favTick >= 0 && isFavouriteRoute(filters.from, filters.to, filters.countryCode)
  const visibleRides = rides ? applyLocal(rides) : []
  const visibleReturnRides = returnRides.length ? applyLocal(returnRides) : []
  const hasDemoResults = visibleRides.some((r) => isDemoRide(r))
  const requestedSeats = Math.max(1, Number(filters.minSeats || 1))

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-teal-900 sm:text-3xl">
            {filters.from || filters.to
              ? `${filters.from || 'Any'} → ${filters.to || 'Any'}`
              : t('search.availableRides')}
          </h1>
          <p className="mt-1 text-xs text-ink-400">
            {filters.countryCode === 'ALL' ? t('nav.allCountries') : (selectedCountry.code === filters.countryCode ? selectedCountry.name : filters.countryCode)}
            {rides && ` · ${visibleRides.length} ride${visibleRides.length === 1 ? '' : 's'} available`}
            {hasDemoResults && ' · Includes clearly labeled demo rides'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canSaveFav && (
            <Button
              variant="outline"
              className="rounded-full px-3.5 py-2 text-xs"
              onClick={() => {
                toggleFavouriteRoute({ from: filters.from, to: filters.to, kind: filters.kind, countryCode: filters.countryCode })
                setFavTick((n) => n + 1)
              }}
            >
              <Heart size={13} className={isSaved ? 'fill-orange-500 text-orange-500' : ''} />
              {isSaved ? t('search.savedRoute') : t('search.saveRoute')}
            </Button>
          )}
          <Button variant="outline" className="rounded-full px-3.5 py-2 text-xs" onClick={clearAllFilters}>
            <RotateCcw size={13} /> Clear All
          </Button>
          <Button variant="outline" className="rounded-full px-4 py-2 text-xs" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
            <SlidersHorizontal size={14} aria-hidden="true" /> {t('search.filters')}
          </Button>
        </div>
      </div>

      {/* Main Search Bar (From, Swap, To, Departure, Return, Passengers) */}
      <Card className="p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] lg:grid-cols-[1.2fr_auto_1.2fr_0.95fr_0.95fr_0.65fr] lg:items-end">
          <LocationInput
            id="search-from"
            label="From"
            value={filters.from}
            onChange={(val) => setFilters((prev) => ({ ...prev, from: val, fromMeta: null }))}
            onSelect={(place) => setFilters((prev) => ({ ...prev, fromMeta: place }))}
            countryCode={filters.countryCode}
            stateBias={selectedState}
            placeholder="City, town or village"
            compact
          />
          <button
            type="button"
            onClick={swapLocations}
            aria-label="Swap departure and destination locations"
            title="Swap locations"
            className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-ink-900/15 bg-cream text-teal-900 transition hover:bg-teal-50 md:mb-0.5"
          >
            <ArrowLeftRight size={15} />
          </button>
          <LocationInput
            id="search-to"
            label="To"
            value={filters.to}
            onChange={(val) => setFilters((prev) => ({ ...prev, to: val, toMeta: null }))}
            onSelect={(place) => setFilters((prev) => ({ ...prev, toMeta: place }))}
            countryCode={filters.countryCode}
            stateBias={selectedState}
            placeholder="City, town or village"
            iconColor="text-orange-500"
            compact
          />
          <Input label="Departure" type="date" value={filters.date} onChange={set('date')} />
          <Input label="Return (optional)" type="date" value={filters.returnDate} onChange={set('returnDate')} />
          <Select label="Passengers" value={filters.kind === 'bikepool' ? '1' : filters.minSeats} disabled={filters.kind === 'bikepool'} onChange={set('minSeats')}>
            {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
          </Select>
        </div>

        {/* Mode Switch + Sort */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ink-900/8 pt-4">
          {[
            { id: 'all', label: t('search.all') },
            { id: 'carpool', label: t('search.car'), icon: Car },
            { id: 'bikepool', label: t('search.bike'), icon: Bike },
          ].map((mode) => {
            const Icon = mode.icon
            const active = filters.kind === mode.id
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => updateKind(mode.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  active ? 'bg-teal-900 text-white' : 'border border-ink-900/10 bg-white text-ink-600 hover:bg-teal-50'
                }`}
              >
                {Icon && <Icon size={13} aria-hidden="true" />} {mode.label}
              </button>
            )
          })}

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <label htmlFor="sort-rides" className="text-xs font-medium text-ink-400">Sort:</label>
            <select
              id="sort-rides"
              value={filters.sort}
              onChange={set('sort')}
              className="rounded-full border border-ink-900/15 bg-cream/60 px-3.5 py-1.5 text-xs font-semibold text-ink-900 focus:border-teal-900 focus:outline-none"
            >
              <option value="soonest">Earliest departure</option>
              <option value="priceLow">Lowest price</option>
              <option value="duration">Shortest duration</option>
              <option value="closestPickup">Closest pickup</option>
              <option value="closestDrop">Closest drop</option>
              <option value="seats">Most seats</option>
              <option value="rating">Highest rated</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Advanced Filters Panel */}
      {showFilters && (
        <Card className="p-4 sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Select label="Departure time" value={filters.timeWindow} onChange={set('timeWindow')}>
              {TIME_WINDOWS.map((w) => <option key={w.id} value={w.id}>{w.label}</option>)}
            </Select>
            <Input label="Max price per seat" type="number" min="0" placeholder="Any" value={filters.maxPrice} onChange={set('maxPrice')} />
            {states.length > 0 && (
              <Select label="State / Province" value={selectedState} onChange={(e) => setSelectedState(e.target.value)}>
                <option value="">All states ({states.length})</option>
                {states.map((st) => <option key={st} value={st}>{st}</option>)}
              </Select>
            )}
            <div className="flex flex-col justify-end gap-2 text-xs font-semibold text-ink-700">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={filters.verifiedOnly} onChange={set('verifiedOnly')} className="accent-teal-900" />
                Verified drivers only
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={filters.instantOnly} onChange={set('instantOnly')} className="accent-teal-900" />
                <Zap size={12} className="text-green-700" /> Instant booking
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={filters.maxTwoBack} onChange={set('maxTwoBack')} className="accent-teal-900" />
                Max 2 in back seat
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={filters.hideDeparted} onChange={set('hideDeparted')} className="accent-teal-900" />
                Hide departed rides
              </label>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ink-900/8 pt-3.5">
            <span className="text-xs font-semibold text-ink-400">Amenities:</span>
            {AMENITY_FILTERS.map((a) => {
              const active = filters.selectedAmenities.includes(a.key)
              return (
                <button
                  key={a.key}
                  type="button"
                  onClick={() => toggleAmenity(a.key)}
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active ? 'border-teal-900 bg-teal-900 text-white' : 'border-ink-900/12 bg-white text-ink-600 hover:bg-teal-50'
                  }`}
                >
                  {a.label}
                  {active && <X size={11} />}
                </button>
              )
            })}
          </div>
        </Card>
      )}

      {error && <Alert tone="error">{error}</Alert>}

      {!rides && !error && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => <RideCardSkeleton key={n} />)}
        </div>
      )}

      {rides && visibleRides.length === 0 && (
        <EmptyState
          icon={<SearchX size={32} aria-hidden="true" />}
          title={t('search.noRidesFound')}
          body="No upcoming rides match your current filters. Try clearing filters or offering the first ride."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" onClick={clearAllFilters}>Clear All Filters</Button>
              <Link to="/offer-ride"><Button>{t('nav.offerRide')}</Button></Link>
            </div>
          }
        />
      )}

      {rides && visibleRides.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-ink-900">
              {filters.returnDate ? 'Outbound rides' : 'Matching rides'} ({visibleRides.length})
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleRides.map((r) => {
              const drv = drivers[r.driverId]
              const veh = getVehicleSync(r.vehicleId)
              return (
                <RideCard
                  key={r.id}
                  ride={r}
                  driverName={drv?.name}
                  driverAvatar={drv?.avatar}
                  driverRating={drv?.rating}
                  driverVerified={drv?.verified}
                  vehicleName={veh?.name}
                  requestedSeats={requestedSeats}
                />
              )
            })}
          </div>
        </section>
      )}

      {/* Optional Return Date Section */}
      {rides && filters.returnDate && (
        <section className="space-y-4 border-t border-ink-900/10 pt-6">
          <h2 className="font-display text-lg font-bold text-ink-900">
            Return rides ({filters.to || 'Any'} → {filters.from || 'Any'} · {filters.returnDate}) — {visibleReturnRides.length}
          </h2>
          {visibleReturnRides.length === 0 ? (
            <Alert tone="info">No return rides found for {filters.returnDate}. You can still book your outbound ride separately.</Alert>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {visibleReturnRides.map((r) => {
                const drv = drivers[r.driverId]
                const veh = getVehicleSync(r.vehicleId)
                return (
                  <RideCard
                    key={`ret-${r.id}`}
                    ride={r}
                    driverName={drv?.name}
                    driverAvatar={drv?.avatar}
                    driverRating={drv?.rating}
                    driverVerified={drv?.verified}
                    vehicleName={veh?.name}
                    requestedSeats={requestedSeats}
                  />
                )
              })}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
