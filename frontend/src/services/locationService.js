import countriesData from '../data/countries.json'
import countryStates from '../data/countryStates.json'

export const ALL_COUNTRIES_OPTION = {
  code: 'ALL',
  name: 'All countries',
  flag: '🌍',
  dialCode: '',
  currency: 'INR',
  symbol: '₹',
}

const COUNTRY_LANGUAGES = {
  IN: ['en', 'mr', 'hi'],
  NP: ['hi', 'en'],
  MU: ['en', 'hi'],
  FJ: ['en', 'hi'],
}

const searchCache = new Map()

// Return the complete bundled ISO 3166-1 dataset (all 195 sovereign countries).
export function getAllCountries() {
  return countriesData
}

export async function fetchAllCountries() {
  return countriesData
}

// Return all states/provinces for a given ISO2 country code (4,761 total globally).
export function getStatesForCountry(countryCode) {
  if (!countryCode || countryCode === 'ALL') return []
  return countryStates[countryCode.toUpperCase()] || []
}

// Return relevant supported app languages for the selected country (always includes English).
export function getLanguagesForCountry(countryCode) {
  if (!countryCode || countryCode === 'ALL') return ['en', 'mr', 'hi']
  return COUNTRY_LANGUAGES[countryCode.toUpperCase()] || ['en']
}

export function getCurrencySymbol(code) {
  if (!code) return '₹'
  const match = countriesData.find((c) => c.code === code.toUpperCase())
  return match?.symbol || (code.toUpperCase() === 'IN' ? '₹' : '$')
}

// Normalize an OpenStreetMap Nominatim result into structured location fields.
function normalizePlace(item) {
  const addr = item.address || {}
  const locality =
    addr.city ||
    addr.town ||
    addr.village ||
    addr.municipality ||
    addr.hamlet ||
    addr.suburb ||
    addr.neighbourhood ||
    item.name ||
    ''

  const subDistrict =
    addr.city_district ||
    addr.suburb ||
    addr.county ||
    addr.state_district ||
    ''

  const district =
    addr.state_district ||
    addr.county ||
    ''

  const state = addr.state || addr.region || addr.province || ''
  const country = addr.country || ''
  const countryCode = (addr.country_code || '').toUpperCase()

  const label = item.name || locality || (item.display_name || '').split(',')[0].trim()

  const contextParts = []
  if (locality && locality.toLowerCase() !== label.toLowerCase()) contextParts.push(locality)
  if (district && !contextParts.includes(district) && district.toLowerCase() !== label.toLowerCase()) {
    contextParts.push(district)
  }
  if (state && state.toLowerCase() !== label.toLowerCase()) contextParts.push(state)
  if (country && country.toLowerCase() !== label.toLowerCase()) contextParts.push(country)

  return {
    id: `${item.osm_type || 'p'}-${item.osm_id || item.place_id}`,
    name: label,
    locality,
    subDistrict,
    district,
    state,
    country,
    countryCode,
    subtitle: contextParts.join(', '),
    displayName: item.display_name || [label, ...contextParts].join(', '),
    type: item.type || item.addresstype || '',
    lat: item.lat ? Number(item.lat) : null,
    lon: item.lon ? Number(item.lon) : null,
  }
}

// Search global countries, states, districts, sub-districts, cities, towns, villages via Nominatim.
export async function searchLocations(query, { countryCode = 'ALL', signal, limit = 7 } = {}) {
  const q = (query || '').trim()
  if (q.length < 2) return []

  const scope = countryCode && countryCode !== 'ALL' ? countryCode.toLowerCase() : 'all'
  const cacheKey = `${scope}:${q.toLowerCase()}`
  if (searchCache.has(cacheKey)) {
    return searchCache.get(cacheKey)
  }

  const params = new URLSearchParams({
    format: 'jsonv2',
    addressdetails: '1',
    limit: String(limit),
    q,
    'accept-language': 'en',
  })
  if (scope !== 'all') {
    params.set('countrycodes', scope)
  }

  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
    signal,
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) {
    throw new Error('Location service unavailable')
  }

  const data = await res.json()
  const results = Array.isArray(data) ? data.map(normalizePlace) : []

  const seen = new Set()
  const unique = results.filter((p) => {
    const k = `${p.name.toLowerCase()}|${p.subtitle.toLowerCase()}`
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })

  if (searchCache.size > 150) {
    const firstKey = searchCache.keys().next().value
    searchCache.delete(firstKey)
  }
  searchCache.set(cacheKey, unique)
  return unique
}

// Format a location consistently with state/region & country code when available.
export function formatLocationLabel(name, meta) {
  if (!meta) return name || ''
  const parts = [name || meta.name]
  if (meta.state && meta.state.toLowerCase() !== (name || meta.name || '').toLowerCase()) {
    parts.push(meta.state)
  }
  if (meta.countryCode) parts.push(meta.countryCode.toUpperCase())
  return parts.filter(Boolean).join(', ')
}

// Great-circle road-adjusted distance estimate (km) when both coordinates exist.
export function estimateDistanceKm(fromMeta, toMeta) {
  if (!fromMeta?.lat || !fromMeta?.lon || !toMeta?.lat || !toMeta?.lon) return null
  const R = 6371
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(toMeta.lat - fromMeta.lat)
  const dLon = toRad(toMeta.lon - fromMeta.lon)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(fromMeta.lat)) *
      Math.cos(toRad(toMeta.lat)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.max(1, Math.round(R * c * 1.25))
}
