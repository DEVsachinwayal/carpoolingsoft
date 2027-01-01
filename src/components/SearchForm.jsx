import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Car, Bike, Users, Search } from 'lucide-react'
import { Button } from './ui'
import LocationInput from './LocationInput'
import { useRegion } from '../context/RegionContext'
import { useLanguage } from '../context/LanguageContext'
import { addRecentSearch } from '../services/preferencesService'

export default function SearchForm({ initial = {}, onSearched }) {
  const { selectedCountry, states, selectedState, setSelectedState } = useRegion()
  const { t } = useLanguage()
  const [form, setForm] = useState({
    from: initial.from || '',
    to: initial.to || '',
    date: initial.date || '',
    passengers: initial.passengers || '1',
    kind: initial.kind || 'all',
  })
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const prevCountryRef = useRef(selectedCountry.code)

  // Clear stale From/To selections when the user switches countries.
  useEffect(() => {
    if (prevCountryRef.current !== selectedCountry.code) {
      prevCountryRef.current = selectedCountry.code
      setForm((prev) => ({ ...prev, from: '', to: '' }))
      setError('')
    }
  }, [selectedCountry.code])

  const set = (key) => (e) => {
    const value = e.target.value
    setForm((prev) => ({
      ...prev,
      [key]: value,
      ...(key === 'kind' && value === 'bikepool' ? { passengers: '1' } : {}),
    }))
  }

  const submit = (e) => {
    e.preventDefault()
    if (form.from && form.to && form.from.trim().toLowerCase() === form.to.trim().toLowerCase()) {
      setError(t('search.sameCityErr'))
      return
    }
    setError('')

    if (form.from.trim() || form.to.trim()) {
      addRecentSearch({
        from: form.from.trim(),
        to: form.to.trim(),
        date: form.date,
        passengers: form.passengers,
        kind: form.kind,
        countryCode: selectedCountry.code,
      })
      if (onSearched) onSearched()
    }

    const params = new URLSearchParams()
    if (form.from.trim()) params.set('from', form.from.trim())
    if (form.to.trim()) params.set('to', form.to.trim())
    if (form.date) params.set('date', form.date)
    if (form.passengers && Number(form.passengers) > 1) params.set('passengers', form.passengers)
    if (form.kind && form.kind !== 'all') params.set('kind', form.kind)
    if (selectedCountry?.code && selectedCountry.code !== 'ALL') {
      params.set('country', selectedCountry.code)
    }
    navigate('/search' + (params.toString() ? '?' + params.toString() : ''))
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-3xl border border-ink-900/10 bg-white p-3 shadow-2xl shadow-teal-950/15 sm:p-4"
      aria-label="Search rides"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-1.5">
          {[
            { id: 'all', label: t('search.all') },
            { id: 'carpool', label: t('search.car'), icon: Car },
            { id: 'bikepool', label: t('search.bike'), icon: Bike },
          ].map((mode) => {
            const Icon = mode.icon
            const active = form.kind === mode.id
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setForm((prev) => ({
                  ...prev,
                  kind: mode.id,
                  passengers: mode.id === 'bikepool' ? '1' : prev.passengers,
                }))}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                  active ? 'bg-teal-900 text-white' : 'text-ink-600 hover:bg-cream'
                }`}
              >
                {Icon && <Icon size={13} aria-hidden="true" />}
                {mode.label}
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {states.length > 0 && (
            <select
              aria-label="Select state or province"
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="max-w-[170px] truncate rounded-full border border-ink-900/10 bg-cream/70 px-3 py-1 text-[11px] font-semibold text-ink-900 focus:border-teal-900 focus:outline-none"
            >
              <option value="">All states ({states.length})</option>
              {states.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          )}
          <span className="text-[11px] font-medium text-ink-400">
            {selectedCountry.name} · {selectedCountry.currency}
          </span>
        </div>
      </div>

      <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-[1.25fr_1.25fr_0.95fr_0.85fr_auto] lg:items-center lg:gap-0 lg:divide-x lg:divide-ink-900/10 lg:rounded-2xl lg:bg-cream/60 lg:p-1.5">
        <div className="lg:px-1">
          <LocationInput
            id="home-from"
            value={form.from}
            onChange={(val) => setForm((prev) => ({ ...prev, from: val }))}
            countryCode={selectedCountry.code}
            stateBias={selectedState}
            placeholder={t('search.leavingFrom')}
            iconColor="text-teal-700"
            inputClassName="w-full rounded-xl bg-cream/70 py-3 pl-9 pr-8 text-sm font-medium text-ink-900 placeholder:text-ink-400 focus:bg-white focus:outline-none lg:bg-transparent"
          />
        </div>

        <div className="lg:px-1">
          <LocationInput
            id="home-to"
            value={form.to}
            onChange={(val) => setForm((prev) => ({ ...prev, to: val }))}
            countryCode={selectedCountry.code}
            stateBias={selectedState}
            placeholder={t('search.goingTo')}
            iconColor="text-orange-500"
            inputClassName="w-full rounded-xl bg-cream/70 py-3 pl-9 pr-8 text-sm font-medium text-ink-900 placeholder:text-ink-400 focus:bg-white focus:outline-none lg:bg-transparent"
          />
        </div>

        <div className="lg:px-1">
          <input
            aria-label="Date"
            type="date"
            value={form.date}
            onChange={set('date')}
            className="w-full rounded-xl bg-cream/70 px-3 py-3 text-sm font-medium text-ink-900 focus:bg-white focus:outline-none lg:bg-transparent"
          />
        </div>

        <div className="relative lg:px-1">
          <Users size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-teal-700" aria-hidden="true" />
          <select
            aria-label="Passengers"
            value={form.kind === 'bikepool' ? '1' : form.passengers}
            disabled={form.kind === 'bikepool'}
            onChange={set('passengers')}
            className="w-full rounded-xl bg-cream/70 py-3 pl-9 pr-3 text-sm font-medium text-ink-900 focus:bg-white focus:outline-none disabled:opacity-60 lg:bg-transparent"
          >
            {[1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>{n} {n === 1 ? t('search.seat') : t('search.seats')}</option>
            ))}
          </select>
        </div>

        <div className="lg:border-l-0 lg:pl-2">
          <Button type="submit" className="h-[44px] w-full rounded-xl px-6 text-sm lg:w-auto" aria-label={t('search.searchBtn')}>
            <Search size={16} aria-hidden="true" /> {t('search.searchBtn')}
          </Button>
        </div>
      </div>

      {error && <p className="mt-2 px-2 text-xs font-medium text-red-600" role="alert">{error}</p>}
    </form>
  )
}
