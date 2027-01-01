import { load, save } from './storage'

// Coordinates lookup for common global demo cities so interactive maps render immediately.
export const KNOWN_COORDS = {
  // India
  pune: { lat: 18.5204, lon: 73.8567 },
  mumbai: { lat: 19.076, lon: 72.8777 },
  lonavala: { lat: 18.7546, lon: 73.4062 },
  nashik: { lat: 19.9975, lon: 73.7898 },
  shirdi: { lat: 19.7645, lon: 74.4762 },
  bengaluru: { lat: 12.9716, lon: 77.5946 },
  mysuru: { lat: 12.2958, lon: 76.6394 },
  delhi: { lat: 28.6139, lon: 77.209 },
  chandigarh: { lat: 30.7333, lon: 76.7794 },
  hyderabad: { lat: 17.385, lon: 78.4867 },
  nagpur: { lat: 21.1458, lon: 79.0882 },
  goa: { lat: 15.2993, lon: 74.124 },
  jaipur: { lat: 26.9124, lon: 75.7873 },
  ahmedabad: { lat: 23.0225, lon: 72.5714 },
  // Afghanistan
  kabul: { lat: 34.5553, lon: 69.2075 },
  herat: { lat: 34.3529, lon: 62.204 },
  kandahar: { lat: 31.6289, lon: 65.7372 },
  'mazar-i-sharif': { lat: 36.709, lon: 67.1109 },
  jalalabad: { lat: 34.4265, lon: 70.4515 },
  // Pakistan
  lahore: { lat: 31.5204, lon: 74.3587 },
  islamabad: { lat: 33.6844, lon: 73.0479 },
  karachi: { lat: 24.8607, lon: 67.0011 },
  peshawar: { lat: 34.0151, lon: 71.5249 },
  // United States
  'los angeles': { lat: 34.0522, lon: -118.2437 },
  'san diego': { lat: 32.7157, lon: -117.1611 },
  austin: { lat: 30.2672, lon: -97.7431 },
  houston: { lat: 29.7604, lon: -95.3698 },
  seattle: { lat: 47.6062, lon: -122.3321 },
  portland: { lat: 45.5152, lon: -122.6784 },
  boston: { lat: 42.3601, lon: -71.0589 },
  'new york': { lat: 40.7128, lon: -74.006 },
  // United Kingdom
  london: { lat: 51.5072, lon: -0.1276 },
  oxford: { lat: 51.752, lon: -1.2577 },
  manchester: { lat: 53.4808, lon: -2.2426 },
  liverpool: { lat: 53.4084, lon: -2.9916 },
  edinburgh: { lat: 55.9533, lon: -3.1883 },
  glasgow: { lat: 55.8642, lon: -4.2518 },
  brighton: { lat: 50.8225, lon: -0.1372 },
}

export function resolveCoords(name, meta) {
  if (meta?.lat && meta?.lon) return { lat: Number(meta.lat), lon: Number(meta.lon) }
  const key = (name || '').trim().toLowerCase()
  return KNOWN_COORDS[key] || null
}

// ---- Recent Searches (scoped by countryCode) ----
const MAX_RECENT = 6

export function getRecentSearches(countryCode = 'ALL') {
  const all = load('recentSearches', [])
  const cc = (countryCode || 'ALL').toUpperCase()
  if (cc === 'ALL') return all
  return all.filter((x) => (x.countryCode || 'IN').toUpperCase() === cc)
}

export function addRecentSearch(entry) {
  if (!entry?.from && !entry?.to) return getRecentSearches(entry?.countryCode)
  const cc = (entry.countryCode || 'IN').toUpperCase()
  const key = `${cc}|${(entry.from || '').toLowerCase()}|${(entry.to || '').toLowerCase()}|${entry.kind || 'all'}`
  const existing = load('recentSearches', []).filter(
    (x) => `${(x.countryCode || 'IN').toUpperCase()}|${(x.from || '').toLowerCase()}|${(x.to || '').toLowerCase()}|${x.kind || 'all'}` !== key
  )
  const next = [{ ...entry, countryCode: cc, savedAt: Date.now() }, ...existing].slice(0, 20)
  save('recentSearches', next)
  return getRecentSearches(cc).slice(0, MAX_RECENT)
}

export function clearRecentSearches(countryCode = 'ALL') {
  const cc = (countryCode || 'ALL').toUpperCase()
  if (cc === 'ALL') {
    save('recentSearches', [])
    return []
  }
  const remaining = load('recentSearches', []).filter((x) => (x.countryCode || 'IN').toUpperCase() !== cc)
  save('recentSearches', remaining)
  return []
}

// ---- Favourite Routes (scoped by countryCode, zero cross-country leakage) ----
export function getFavouriteRoutes(countryCode = 'ALL') {
  const saved = load('favouriteRoutes', [])
  if (!Array.isArray(saved)) return []
  const cc = (countryCode || 'ALL').toUpperCase()
  if (cc === 'ALL') return saved
  return saved.filter((r) => (r.countryCode || 'IN').toUpperCase() === cc)
}

export function isFavouriteRoute(from, to, countryCode = 'IN') {
  const f = (from || '').trim().toLowerCase()
  const t = (to || '').trim().toLowerCase()
  if (!f || !t) return false
  return getFavouriteRoutes(countryCode).some((r) => r.from.toLowerCase() === f && r.to.toLowerCase() === t)
}

export function toggleFavouriteRoute({ from, to, kind = 'all', countryCode = 'IN' }) {
  const f = (from || '').trim()
  const t = (to || '').trim()
  const cc = (countryCode || 'IN').toUpperCase()
  if (!f || !t) return getFavouriteRoutes(cc)
  const list = load('favouriteRoutes', [])
  const exists = list.some(
    (r) =>
      (r.countryCode || 'IN').toUpperCase() === cc &&
      r.from.toLowerCase() === f.toLowerCase() &&
      r.to.toLowerCase() === t.toLowerCase()
  )
  const next = exists
    ? list.filter(
        (r) =>
          !(
            (r.countryCode || 'IN').toUpperCase() === cc &&
            r.from.toLowerCase() === f.toLowerCase() &&
            r.to.toLowerCase() === t.toLowerCase()
          )
      )
    : [{ id: `fav-${Date.now()}`, from: f, to: t, kind, countryCode: cc }, ...list].slice(0, 20)
  save('favouriteRoutes', next)
  return getFavouriteRoutes(cc)
}

// ---- Blocked Users (Trust & Safety, local demo persistence) ----
export function getBlockedUsers() {
  return load('blockedUsers', [])
}

export function isUserBlocked(userId) {
  return getBlockedUsers().includes(userId)
}

export function toggleBlockUser(userId) {
  const list = getBlockedUsers()
  const next = list.includes(userId) ? list.filter((id) => id !== userId) : [...list, userId]
  save('blockedUsers', next)
  return next.includes(userId)
}
