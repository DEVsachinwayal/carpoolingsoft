import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, Search, SearchX, ArrowRight } from 'lucide-react'
import RideCard from '../../components/RideCard'
import { Button, Card, Badge, Alert, Spinner, EmptyState, PageHeading } from '../../components/ui'
import { aiSearch } from '../../services/rideService'
import { getUser } from '../../services/authService'
import { formatDate, formatMoney } from '../../utils/format'

const EXAMPLES = [
  'Find a car ride from Pune to Mumbai under Rs. 500',
  'Bike ride from Pune to Lonavala',
  'Car from Mumbai to Nashik tomorrow',
  'Pune to Mumbai under 800',
]

export default function AISearch() {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [drivers, setDrivers] = useState({})

  const runSearch = async (q) => {
    const trimmed = q.trim()
    if (!trimmed) return
    setQuery(trimmed)
    setLoading(true)
    setResult(null)
    try {
      const res = await aiSearch(trimmed)
      if (res.ok && res.results.length) {
        const names = {}
        for (const r of res.results) {
          if (!names[r.driverId]) {
            const u = await getUser(r.driverId)
            names[r.driverId] = u ? { name: u.name, avatar: u.avatar } : { name: 'Unknown', avatar: null }
          }
        }
        setDrivers(names)
      }
      setResult(res)
    } finally {
      setLoading(false)
    }
  }

  const submit = (e) => {
    e.preventDefault()
    runSearch(query)
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeading
        title="AI Ride Search"
        subtitle="Describe your trip in plain English. Demo rule-based parser — no external API."
      />

      <Card className="p-6">
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-marigold-100 px-3 py-1 text-xs font-medium text-ink-900">
          <Sparkles size={13} aria-hidden="true" /> Demo AI search (runs locally in browser)
        </div>

        <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-teal-700" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Try: "Find a car ride from Pune to Mumbai tomorrow under Rs. 500"'
              className="w-full rounded-xl border border-ink-900/15 bg-white py-3 pl-10 pr-4 text-sm text-ink-900 placeholder:text-ink-400 focus:border-teal-900 focus:outline-none"
            />
          </div>
          <Button type="submit" loading={loading} className="sm:px-6">
            <Sparkles size={15} /> Find rides
          </Button>
        </form>

        <div className="mt-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-400">Try an example</p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => runSearch(ex)}
                className="rounded-full border border-teal-900/15 bg-teal-50/70 px-3 py-1.5 text-xs font-medium text-teal-900 transition hover:bg-teal-100"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {loading && <Spinner label="Understanding your request" />}

      {!loading && result && !result.ok && (
        <div className="mt-6">
          <Alert tone="warn">{result.message}</Alert>
        </div>
      )}

      {!loading && result && result.ok && (
        <div className="mt-6 space-y-4">
          <Card className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-400">Understood as:</span>
            <Badge tone="teal">{result.from} → {result.to}</Badge>
            <Badge tone="gold">{result.kind === 'all' ? 'Any vehicle' : result.kind === 'bikepool' ? 'Bikepool' : 'Carpool'}</Badge>
            {result.date && <Badge tone="gray">{formatDate(result.date)}</Badge>}
            {result.maxPrice !== null && <Badge tone="green">Under {formatMoney(result.maxPrice)}</Badge>}
            <Link to={`/search?from=${encodeURIComponent(result.from)}&to=${encodeURIComponent(result.to)}`} className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-teal-900 hover:underline">
              Open in full search <ArrowRight size={13} />
            </Link>
          </Card>

          {result.results.length === 0 ? (
            <EmptyState
              icon={<SearchX size={32} />}
              title="No matching rides found"
              body={`We didn't find any rides from ${result.from} to ${result.to} matching all those filters. Try widening the price or date.`}
              action={<Link to={`/search?from=${encodeURIComponent(result.from)}&to=${encodeURIComponent(result.to)}`}><Button variant="outline">View all {result.from} → {result.to} rides</Button></Link>}
            />
          ) : (
            <>
              <p className="text-sm text-ink-600">{result.results.length} matching ride{result.results.length === 1 ? '' : 's'}</p>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {result.results.map((r) => (
                  <RideCard key={r.id} ride={r} driverName={drivers[r.driverId]?.name} driverAvatar={drivers[r.driverId]?.avatar} />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
