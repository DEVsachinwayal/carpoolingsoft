import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Car, Bike, MapPin, Calendar, Search } from 'lucide-react'
import { Button, Input, Select } from '../../components/ui'
import { CITIES } from '../../data/constants'

// Search box on the home page. Feeds the rides search page.
export default function SearchForm({ initial = {} }) {
  const [form, setForm] = useState({ from: initial.from || '', to: initial.to || '', date: initial.date || '', kind: initial.kind || 'all' })
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const submit = (e) => {
    e.preventDefault()
    if (form.from && form.to && form.from === form.to) {
      setError('Start and destination must be different.')
      return
    }
    setError('')
    const params = new URLSearchParams(Object.entries(form).filter(([, v]) => v && v !== 'all'))
    navigate('/search' + (params.toString() ? '?' + params.toString() : ''))
  }

  return (
    <form onSubmit={submit} className="rounded-2xl bg-white p-4 shadow-lg sm:p-5" aria-label="Search rides">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto_auto_auto] lg:items-end">
        <div>
          <label htmlFor="from" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-600">From</label>
          <div className="relative">
            <MapPin size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-teal-700" aria-hidden="true" />
            <input id="from" list="mulukh-cities" value={form.from} onChange={set('from')} placeholder="Pune"
              className="w-full rounded-xl border border-ink-900/15 py-2.5 pl-9 pr-3 text-sm focus:border-teal-900 focus:outline-none" />
          </div>
        </div>
        <div>
          <label htmlFor="to" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-600">To</label>
          <div className="relative">
            <MapPin size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-marigold-600" aria-hidden="true" />
            <input id="to" list="mulukh-cities" value={form.to} onChange={set('to')} placeholder="Mumbai"
              className="w-full rounded-xl border border-ink-900/15 py-2.5 pl-9 pr-3 text-sm focus:border-teal-900 focus:outline-none" />
          </div>
        </div>
        <Input label="Date" type="date" name="date" value={form.date} onChange={set('date')} className="w-full" />
        <Select label="Type" name="kind" value={form.kind} onChange={set('kind')}>
          <option value="all">Any</option>
          <option value="carpool">Carpool</option>
          <option value="bikepool">Bikepool</option>
        </Select>
        <Button type="submit" className="h-[42px] w-full lg:w-auto" aria-label="Search rides">
          <Search size={16} aria-hidden="true" /> Search
        </Button>
      </div>
      <datalist id="mulukh-cities">
        {CITIES.map((c) => <option key={c} value={c} />)}
      </datalist>
      {error && <p className="mt-2 text-xs text-red-600" role="alert">{error}</p>}
      <p className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-400">
        <span className="inline-flex items-center gap-1"><Car size={13} aria-hidden="true" /> Carpool: share a car</span>
        <span className="inline-flex items-center gap-1"><Bike size={13} aria-hidden="true" /> Bikepool: 1 passenger seat</span>
      </p>
    </form>
  )
}
