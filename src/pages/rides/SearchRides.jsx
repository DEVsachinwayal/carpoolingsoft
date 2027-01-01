import { useState, useEffect, useRef } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { SlidersHorizontal, SearchX, Car, Bike, Heart } from 'lucide-react'
import RideCard from '../../components/RideCard'
import LocationInput from '../../components/LocationInput'
import { Button, Input, Select, RideCardSkeleton, EmptyState, Alert, Card } from '../../components/ui'
import { searchRides, getVehicleSync } from '../../services/rideService'
import { getUser } from '../../services/authService'
import { isFavouriteRoute, toggleFavouriteRoute } from '../../services/preferencesService'
import { useRegion } from '../../context/RegionContext'
import { useLanguage } from '../../context/LanguageContext'

export default function SearchRides() {
  const [params, setParams] = useSearchParams()
  const { selectedCountry, states, selectedState, setSelectedState } = useRegion()
  const { t } = useLanguage()
  const [rides, setRides] = useState(null)
  const [drivers, setDrivers] = useState({})
  const [error, setError] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [favTick, setFavTick] = useState(0)

  const [filters, setFilters] = useState({
    from: params.get('from') || '',
    to: params.get('to') || '',
    date: params.get('date') || '',
    kind: params.get('kind') || 'all',
    countryCode: selectedCountry?.code || params.get('country') || 'ALL',
    maxPrice: '',
    minSeats: params.get('passengers') || '1',
    sort: 'soonest',
  })

  const prevCountryRef = useRef(selectedCountry?.code)

  // When the global country changes, immediately reset previous country's route/state selections.
  useEffect(() => {
    const nextCode = selectedCountry?.code || 'ALL'
    if (prevCountryRef.current !== nextCode) {
      prevCountryRef.current = nextCode
      setFilters((prev) => ({
        ...prev,
        from: '',
        to: '',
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
    searchRides({
      from: filters.from,
      to: filters.to,
      date: filters.date,
      kind: filters.kind,
      countryCode: filters.countryCode,
    })
      .then(async (list) => {
        if (!alive) return
        const info = {}
        for (const r of list) {
          if (!info[r.driverId]) {
            const u = await getUser(r.driverId)
            info[r.driverId] = u
              ? { name: u.name, avatar: u.avatar, rating: u.rating || 0, verified: !!u.verified }
              : { name: 'Member', avatar: null, rating: 0, verified: false }
          }
        }
        if (alive) {
          setDrivers(info)
          setRides(list)
        }
      })
      .catch(() => alive && setError('Could not load rides. Please try again.'))
    return () => { alive = false }
  }, [filters.from, filters.to, filters.date, filters.kind, filters.countryCode])

  const set = (k) => (e) => {
    const value = e.target.value
    setFilters((prev) => ({
      ...prev,
      [k]: value,
      ...(k === 'kind' && value === 'bikepool' ? { minSeats: '1' } : {}),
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
    if (filters.maxPrice) out = out.filter((r) => r.pricePerSeat <= Number(filters.maxPrice))
    if (filters.minSeats) out = out.filter((r) => r.seatsTotal - r.seatsBooked >= Number(filters.minSeats))
    if (verifiedOnly) out = out.filter((r) => drivers[r.driverId]?.verified)
    if (filters.sort === 'priceLow') out.sort((a, b) => a.pricePerSeat - b.pricePerSeat)
    else if (filters.sort === 'priceHigh') out.sort((a, b) => b.pricePerSeat - a.pricePerSeat)
    else if (filters.sort === 'seats') out.sort((a, b) => (b.seatsTotal - b.seatsBooked) - (a.seatsTotal - a.seatsBooked))
    else if (filters.sort === 'rating') out.sort((a, b) => (drivers[b.driverId]?.rating || 0) - (drivers[a.driverId]?.rating || 0))
    else out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    return out
  }

  const resetFilters = () => {
    setParams({}, { replace: true })
    setVerifiedOnly(false)
    setFilters({ from: '', to: '', date: '', kind: 'all', countryCode: 'ALL', maxPrice: '', minSeats: '1', sort: 'soonest' })
  }

  const canSaveFav = filters.from.trim() && filters.to.trim()
  const isSaved = favTick >= 0 && isFavouriteRoute(filters.from, filters.to, filters.countryCode)
  const hasFilters = filters.from || filters.to || filters.date || filters.kind !== 'all' || filters.countryCode !== 'ALL' || filters.maxPrice || filters.minSeats !== '1' || verifiedOnly || filters.sort !== 'soonest'
  const visibleRides = rides ? applyLocal(rides) : []

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-teal-900 sm:text-3xl">
            {filters.from || filters.to
              ? `${filters.from || 'Any'} → ${filters.to || 'Any'}`
              : t('search.availableRides')}
          </h1>
          <p className="mt-1 text-xs text-ink-400">
            {filters.countryCode === 'ALL' ? t('nav.allCountries') : `${selectedCountry.code === filters.countryCode ? selectedCountry.name : filters.countryCode}`}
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

          <select
            aria-label="Sort rides"
            value={filters.sort}
            onChange={set('sort')}
            className="rounded-full border border-ink-900/15 bg-white px-3.5 py-2 text-xs font-semibold text-ink-900 focus:border-teal-900 focus:outline-none"
          >
            <option value="soonest">{t('search.earliest')}</option>
            <option value="priceLow">{t('search.lowestFare')}</option>
            <option value="priceHigh">{t('search.highestFare')}</option>
            <option value="seats">{t('search.mostSeats')}</option>
            <option value="rating">{t('search.highestRated')}</option>
          </select>

          <Button variant="outline" className="rounded-full px-4 py-2 text-xs" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
            <SlidersHorizontal size={14} aria-hidden="true" /> {t('search.filters')}
          </Button>
        </div>
      </div>

      {/* Mode Switch + Verified Filter */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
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

        <label className="ml-1 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ink-900/10 bg-white px-3.5 py-1.5 text-xs font-semibold text-ink-600 hover:bg-teal-50">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => setVerifiedOnly(e.target.checked)}
            className="accent-teal-900"
          />
          {t('search.verifiedOnly')}
        </label>

        {rides && (
          <span className="ml-auto text-xs font-medium text-ink-400">
            {visibleRides.length} {visibleRides.length === 1 ? 'ride' : 'rides'}
          </span>
        )}
      </div>

      {showFilters && (
        <Card className="mt-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <LocationInput
              id="filter-from"
              label="From"
              value={filters.from}
              onChange={(val) => setFilters((prev) => ({ ...prev, from: val }))}
              countryCode={filters.countryCode}
              stateBias={selectedState}
              placeholder="City, town or village"
              compact
            />
            <LocationInput
              id="filter-to"
              label="To"
              value={filters.to}
              onChange={(val) => setFilters((prev) => ({ ...prev, to: val }))}
              countryCode={filters.countryCode}
              stateBias={selectedState}
              placeholder="City, town or village"
              iconColor="text-orange-500"
              compact
            />
            {states.length > 0 && (
              <Select label="State / Province" value={selectedState} onChange={(e) => setSelectedState(e.target.value)}>
                <option value="">All states ({states.length})</option>
                {states.map((st) => <option key={st} value={st}>{st}</option>)}
              </Select>
            )}
            <Input label="Date" type="date" value={filters.date} onChange={set('date')} />
            <Select label="Seats" value={filters.kind === 'bikepool' ? '1' : filters.minSeats} disabled={filters.kind === 'bikepool'} onChange={set('minSeats')}>
              {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}+</option>)}
            </Select>
            <Input label="Max fare" type="number" min="0" placeholder="Any" value={filters.maxPrice} onChange={set('maxPrice')} />
          </div>
          {hasFilters && (
            <button onClick={resetFilters} className="mt-3 text-xs font-semibold text-teal-900 hover:underline">
              {t('search.resetFilters')}
            </button>
          )}
        </Card>
      )}

      {error && <div className="mt-6"><Alert tone="error">{error}</Alert></div>}
      {!rides && !error && (
        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => <RideCardSkeleton key={n} />)}
        </div>
      )}

      {rides && visibleRides.length === 0 && (
        <div className="mt-8">
          <EmptyState
            icon={<SearchX size={32} aria-hidden="true" />}
            title={t('search.noRidesFound')}
            body={t('search.noRidesBody')}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                {hasFilters && <Button variant="outline" onClick={resetFilters}>{t('search.resetFilters')}</Button>}
                <Link to="/publish"><Button>{t('nav.offerRide')}</Button></Link>
              </div>
            }
          />
        </div>
      )}

      {rides && visibleRides.length > 0 && (
        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
