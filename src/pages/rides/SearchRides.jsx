import { useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { SlidersHorizontal, SearchX, Sparkles } from 'lucide-react'
import RideCard from '../../components/RideCard'
import { Button, Input, Select, Spinner, EmptyState, Alert, Card } from '../../components/ui'
import { searchRides } from '../../services/rideService'
import { getUser } from '../../services/authService'
import { CITIES } from '../../data/constants'
import { formatMoney } from '../../utils/format'

export default function SearchRides() {
  const [params] = useSearchParams()
  const [rides, setRides] = useState(null)
  const [drivers, setDrivers] = useState({})
  const [error, setError] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  const [filters, setFilters] = useState({
    from: params.get('from') || '', to: params.get('to') || '',
    date: params.get('date') || '', kind: params.get('kind') || 'all',
    maxPrice: '', minSeats: '1', sort: 'soonest',
  })

  useEffect(() => {
    let alive = true
    setRides(null)
    searchRides({ from: filters.from, to: filters.to, date: filters.date, kind: filters.kind })
      .then(async (list) => {
        if (!alive) return
        const names = {}
        for (const r of list) {
          if (!names[r.driverId]) {
            const u = await getUser(r.driverId)
            names[r.driverId] = u ? { name: u.name, avatar: u.avatar } : { name: 'Unknown', avatar: null }
          }
        }
        if (alive) { setDrivers(names); setRides(list) }
      })
      .catch(() => alive && setError('Could not load rides. Please try again.'))
    return () => { alive = false }
  }, [filters.from, filters.to, filters.date, filters.kind])

  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value })

  const applyLocal = (list) => {
    let out = [...list]
    if (filters.maxPrice) out = out.filter((r) => r.pricePerSeat <= Number(filters.maxPrice))
    if (filters.minSeats) out = out.filter((r) => r.seatsTotal - r.seatsBooked >= Number(filters.minSeats))
    if (filters.sort === 'priceLow') out.sort((a, b) => a.pricePerSeat - b.pricePerSeat)
    else if (filters.sort === 'priceHigh') out.sort((a, b) => b.pricePerSeat - a.pricePerSeat)
    else if (filters.sort === 'seats') out.sort((a, b) => (b.seatsTotal - b.seatsBooked) - (a.seatsTotal - a.seatsBooked))
    else out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    return out
  }

  const resetFilters = () => setFilters({ ...filters, kind: 'all', maxPrice: '', minSeats: '1', sort: 'soonest' })

  const hasFilters = filters.kind !== 'all' || filters.maxPrice || filters.minSeats !== '1' || filters.sort !== 'soonest'

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-teal-900 sm:text-3xl">Find a ride</h1>
          <p className="mt-1 text-sm text-ink-600">
            {filters.from || filters.to ? `Showing rides${filters.from ? ' from ' + filters.from : ''}${filters.to ? ' to ' + filters.to : ''}` : 'All upcoming rides across India'}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/ai-search">
            <Button variant="outline"><Sparkles size={15} aria-hidden="true" /> AI search</Button>
          </Link>
          <Button variant="outline" onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters}>
            <SlidersHorizontal size={15} aria-hidden="true" /> Filters
          </Button>
        </div>
      </div>

      {showFilters && (
        <Card className="mt-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Select label="Ride type" value={filters.kind} onChange={set('kind')}>
              <option value="all">Any</option>
              <option value="carpool">Carpool</option>
              <option value="bikepool">Bikepool</option>
            </Select>
            <Input label="Max price per seat" type="number" min="0" placeholder="Any price" value={filters.maxPrice} onChange={set('maxPrice')} />
            <Select label="Seats needed" value={filters.minSeats} onChange={set('minSeats')}>
              {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}+</option>)}
            </Select>
            <Select label="Sort by" value={filters.sort} onChange={set('sort')}>
              <option value="soonest">Soonest first</option>
              <option value="priceLow">Price: low to high</option>
              <option value="priceHigh">Price: high to low</option>
              <option value="seats">Most seats left</option>
            </Select>
          </div>
          <div className="mt-3 flex flex-wrap gap-3">
            <Select label="From" className="flex-1" value={filters.from} onChange={set('from')}>
              <option value="">Any start</option>
              {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select label="To" className="flex-1" value={filters.to} onChange={set('to')}>
              <option value="">Any destination</option>
              {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Input label="Date" type="date" className="flex-1" value={filters.date} onChange={set('date')} />
          </div>
          {hasFilters && <button onClick={resetFilters} className="mt-3 text-sm font-medium text-teal-900 hover:underline">Reset filters</button>}
        </Card>
      )}

      {error && <div className="mt-6"><Alert tone="error">{error}</Alert></div>}
      {!rides && !error && <Spinner label="Searching rides" />}

      {rides && rides.length === 0 && (
        <div className="mt-6">
          <EmptyState
            icon={<SearchX size={32} aria-hidden="true" />}
            title="No rides matched"
            body="Try a nearby city, remove the date filter or widen your search."
            action={<Link to="/ai-search"><Button>Try AI search instead</Button></Link>}
          />
        </div>
      )}

      {rides && rides.length > 0 && (
        <>
          <p className="mt-6 text-sm text-ink-600">{applyLocal(rides).length} ride{applyLocal(rides).length === 1 ? '' : 's'} found</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {applyLocal(rides).map((r) => (
              <RideCard key={r.id} ride={r} driverName={drivers[r.driverId]?.name} driverAvatar={drivers[r.driverId]?.avatar} />
            ))}
          </div>
        </>
      )}

      <p className="mt-8 text-center text-xs text-ink-400">
        Prices shown are per seat in {formatMoney(0).replace('0', '')} rupees. Bookings are demo only.
      </p>
    </div>
  )
}
