import { useState, useEffect, useRef } from 'react'
import { MapPin, Loader2, X } from 'lucide-react'
import { searchLocations } from '../services/locationService'

/**
 * Reusable global location input with OpenStreetMap Nominatim autocomplete.
 * Allows both selecting structured global locations (country, state, district,
 * sub-district, city, town, village) and manually typing any location text.
 */
export default function LocationInput({
  id,
  label,
  value = '',
  onChange,
  onSelect,
  placeholder = 'City, town, village or district',
  countryCode = 'ALL',
  stateBias = '',
  iconColor = 'text-teal-700',
  error,
  className = '',
  inputClassName = '',
  compact = false,
}) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState([])
  const [apiError, setApiError] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)

  const wrapperRef = useRef(null)
  const abortRef = useRef(null)
  const skipNextFetchRef = useRef(false)

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  useEffect(() => {
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false
      return
    }

    const q = (value || '').trim()
    if (q.length < 2 || !open) {
      setResults([])
      setLoading(false)
      setApiError(false)
      return
    }

    const timer = setTimeout(async () => {
      if (abortRef.current) abortRef.current.abort()
      const controller = new AbortController()
      abortRef.current = controller

      setLoading(true)
      setApiError(false)
      try {
        const searchQuery = stateBias && !q.toLowerCase().includes(stateBias.toLowerCase())
          ? `${q}, ${stateBias}`
          : q
        const list = await searchLocations(searchQuery, { countryCode, signal: controller.signal })
        if (!controller.signal.aborted) {
          setResults(list)
          setActiveIndex(-1)
        }
      } catch (err) {
        if (err.name !== 'AbortError' && !controller.signal.aborted) {
          setResults([])
          setApiError(true)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }, 320)

    return () => {
      clearTimeout(timer)
      if (abortRef.current) abortRef.current.abort()
    }
  }, [value, countryCode, stateBias, open])

  const choose = (place) => {
    skipNextFetchRef.current = true
    setOpen(false)
    setResults([])
    setActiveIndex(-1)
    onChange(place.name)
    if (onSelect) onSelect(place)
  }

  const handleKeyDown = (e) => {
    if (!open || results.length === 0) {
      if (e.key === 'Escape') setOpen(false)
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((idx) => (idx + 1) % results.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((idx) => (idx <= 0 ? results.length - 1 : idx - 1))
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault()
      choose(results[activeIndex])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink-900">
          {label}
        </label>
      )}
      <div className="relative">
        <MapPin
          size={15}
          className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${iconColor}`}
          aria-hidden="true"
        />
        <input
          id={id}
          type="text"
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          value={value}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value)
            if (onSelect) onSelect(null)
            setOpen(true)
          }}
          onKeyDown={handleKeyDown}
          className={
            inputClassName ||
            `w-full rounded-xl border bg-white ${compact ? 'py-2.5' : 'py-2.5'} pl-9 pr-8 text-sm text-ink-900 placeholder:text-ink-400 focus:border-teal-900 focus:outline-none ${
              error ? 'border-red-400' : 'border-ink-900/15'
            }`
          }
        />
        {loading ? (
          <Loader2 size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-teal-700" aria-hidden="true" />
        ) : value ? (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Clear location"
            onClick={() => {
              onChange('')
              if (onSelect) onSelect(null)
              setResults([])
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-ink-400 hover:bg-cream hover:text-ink-900"
          >
            <X size={13} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {error && <p className="mt-1 text-xs text-red-600" role="alert">{error}</p>}

      {open && (value || '').trim().length >= 2 && (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-50 mt-1.5 max-h-64 overflow-y-auto rounded-2xl border border-ink-900/10 bg-white p-1.5 shadow-xl"
        >
          {loading && results.length === 0 && (
            <p className="px-3 py-2.5 text-xs text-ink-400">Searching places…</p>
          )}

          {!loading && apiError && (
            <p className="px-3 py-2.5 text-xs text-ink-600">
              Location suggestions unavailable right now. You can keep using your typed location.
            </p>
          )}

          {!loading && !apiError && results.length === 0 && (
            <p className="px-3 py-2.5 text-xs text-ink-400">
              No matches found — press enter or keep typing manually.
            </p>
          )}

          {results.map((place, i) => (
            <button
              key={place.id}
              type="button"
              role="option"
              aria-selected={i === activeIndex}
              onMouseDown={(e) => {
                e.preventDefault()
                choose(place)
              }}
              className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left transition ${
                i === activeIndex ? 'bg-teal-50 text-teal-900' : 'hover:bg-cream'
              }`}
            >
              <MapPin size={14} className="mt-0.5 shrink-0 text-teal-700" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink-900">{place.name}</p>
                {place.subtitle && (
                  <p className="truncate text-xs text-ink-400">{place.subtitle}</p>
                )}
              </div>
              {place.countryCode && (
                <span className="shrink-0 rounded bg-cream px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-600">
                  {place.countryCode}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
