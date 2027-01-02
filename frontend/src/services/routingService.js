import { searchLocations } from './locationService'

const routeCache = new Map()

/**
 * Resolves coordinates for a single waypoint via OpenStreetMap Nominatim.
 * Scopes strictly to `countryCode` when specified and rejects cross-country mismatches.
 */
async function resolveWaypointCoords(wp, countryCode, signal) {
  const scope = countryCode && countryCode !== 'ALL' ? countryCode.toUpperCase() : 'ALL'
  if (typeof wp.lat === 'number' && typeof wp.lon === 'number' && !Number.isNaN(wp.lat) && !Number.isNaN(wp.lon)) {
    if (scope !== 'ALL' && wp.countryCode && wp.countryCode.toUpperCase() !== scope) {
      throw new Error(`"${wp.name}" is in ${wp.countryCode.toUpperCase()}, not the selected country (${scope}).`)
    }
    return { name: wp.name, lat: wp.lat, lon: wp.lon, countryCode: (wp.countryCode || scope).toUpperCase() }
  }

  const label = (wp.name || '').trim()
  if (!label) throw new Error('Route location cannot be empty.')

  const matches = await searchLocations(label, { countryCode: scope, signal, limit: 3 })
  if (!matches.length) {
    throw new Error(`Could not locate "${label}"${scope !== 'ALL' ? ` in ${scope}` : ''}. Pick a suggestion from autocomplete or check the spelling.`)
  }
  const best = matches[0]
  if (typeof best.lat !== 'number' || typeof best.lon !== 'number') {
    throw new Error(`No map coordinates found for "${label}".`)
  }
  if (scope !== 'ALL' && best.countryCode && best.countryCode.toUpperCase() !== scope) {
    throw new Error(`"${label}" belongs to ${best.countryCode.toUpperCase()}, not ${scope}.`)
  }
  return { name: label, lat: best.lat, lon: best.lon, countryCode: best.countryCode || scope }
}

/**
 * Calculates an actual driving route using the public OSRM routing API (no fabricated distances).
 * Returns { distanceKm, durationMins, geometry, legDistancesKm, resolvedWaypoints }.
 */
export async function calculateRoadRoute(waypoints, { countryCode = 'ALL', signal } = {}) {
  const clean = (waypoints || []).filter((w) => (w?.name || '').trim().length > 0)
  if (clean.length < 2) {
    throw new Error('Enter both starting and destination locations to calculate the route.')
  }

  const resolvedWaypoints = []
  for (const wp of clean) {
    resolvedWaypoints.push(await resolveWaypointCoords(wp, countryCode, signal))
  }

  const coordPath = resolvedWaypoints.map((p) => `${p.lon},${p.lat}`).join(';')
  if (routeCache.has(coordPath)) {
    return { ...routeCache.get(coordPath), resolvedWaypoints }
  }

  const url = `https://router.project-osrm.org/route/v1/driving/${coordPath}?overview=full&geometries=geojson&steps=false`
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  if (!response.ok) {
    throw new Error('Road routing service (OSRM) is temporarily unavailable. Please retry.')
  }

  const data = await response.json()
  if (data.code !== 'Ok' || !data.routes?.length) {
    throw new Error('No drivable road route was found between these locations.')
  }

  const route = data.routes[0]
  const distanceKm = Math.round((route.distance / 1000) * 10) / 10
  const durationMins = Math.max(1, Math.round(route.duration / 60))
  // OSRM returns [lon, lat]; Leaflet expects [lat, lon]
  const geometry = Array.isArray(route.geometry?.coordinates)
    ? route.geometry.coordinates.map(([lon, lat]) => [lat, lon])
    : []
  const legDistancesKm = Array.isArray(route.legs)
    ? route.legs.map((leg) => Math.round((leg.distance / 1000) * 10) / 10)
    : []

  const result = { distanceKm, durationMins, geometry, legDistancesKm }
  if (routeCache.size > 60) {
    routeCache.delete(routeCache.keys().next().value)
  }
  routeCache.set(coordPath, result)

  return { ...result, resolvedWaypoints }
}

/**
 * Computes estimated arrival time from departure date/time + actual duration minutes.
 */
export function computeArrival(dateStr, timeStr, durationMins) {
  if (!dateStr || !timeStr || !durationMins || durationMins <= 0) return null
  const start = new Date(`${dateStr}T${timeStr}:00`)
  if (Number.isNaN(start.getTime())) return null
  const end = new Date(start.getTime() + durationMins * 60000)
  const startDay = new Date(start); startDay.setHours(0, 0, 0, 0)
  const endDay = new Date(end); endDay.setHours(0, 0, 0, 0)
  const dayOffset = Math.round((endDay - startDay) / 86400000)
  const arrivalTime = `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`
  const arrivalDate = end.toISOString().slice(0, 10)
  return { arrivalTime, arrivalDate, dayOffset }
}

/**
 * Builds the exact ordered route stop list from a ride (strictly driver-entered locations only).
 */
export function buildRideRouteStops(ride) {
  if (!ride) return []
  const stops = []
  const startLabel = ride.fromPoint && ride.fromPoint !== ride.from
    ? `${ride.from} (${ride.fromPoint})`
    : ride.from
  stops.push({ key: 'start', name: ride.from, label: startLabel, role: 'pickup' })

  if (Array.isArray(ride.stops)) {
    ride.stops.forEach((s, idx) => {
      const name = typeof s === 'string' ? s : s?.name
      if (name && name.trim()) {
        stops.push({ key: `stop-${idx}`, name: name.trim(), label: name.trim(), role: 'stop' })
      }
    })
  }

  const endLabel = ride.toPoint && ride.toPoint !== ride.to
    ? `${ride.to} (${ride.toPoint})`
    : ride.to
  stops.push({ key: 'end', name: ride.to, label: endLabel, role: 'drop' })
  return stops
}

/**
 * Calculates per-seat fare for a selected pickupIndex -> dropIndex segment.
 * Uses actual OSRM leg distances when stored; otherwise falls back to stop-count proportion.
 */
export function calculateSegmentFare(ride, pickupIdx, dropIdx) {
  if (!ride || dropIdx <= pickupIdx) return Number(ride?.pricePerSeat || 0)
  const stops = buildRideRouteStops(ride)
  const totalLegs = Math.max(1, stops.length - 1)
  if (pickupIdx === 0 && dropIdx === totalLegs) {
    return Number(ride.pricePerSeat)
  }

  const legs = Array.isArray(ride.routeLegDistances) ? ride.routeLegDistances : []
  if (legs.length === totalLegs) {
    const totalKm = legs.reduce((s, d) => s + Number(d || 0), 0)
    const segKm = legs.slice(pickupIdx, dropIdx).reduce((s, d) => s + Number(d || 0), 0)
    if (totalKm > 0 && segKm > 0) {
      return Math.max(1, Math.round(Number(ride.pricePerSeat) * (segKm / totalKm)))
    }
  }

  const ratio = (dropIdx - pickupIdx) / totalLegs
  return Math.max(1, Math.round(Number(ride.pricePerSeat) * ratio))
}

/**
 * Country-aware basic phone validation (strips formatting and verifies realistic digit length).
 */
export function validatePhoneNumber(phone, countryCode = 'IN') {
  const digits = String(phone || '').replace(/\D/g, '')
  if (!digits) return 'Enter a mobile number.'
  const cc = (countryCode || 'IN').toUpperCase()
  if (cc === 'IN') {
    const local = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits
    if (!/^[6-9]\d{9}$/.test(local)) return 'Enter a valid 10-digit Indian mobile number.'
    return ''
  }
  if (cc === 'US' || cc === 'CA') {
    const local = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits
    if (local.length !== 10) return 'Enter a valid 10-digit phone number.'
    return ''
  }
  if (digits.length < 7 || digits.length > 15) {
    return 'Enter a valid phone number (7 to 15 digits).'
  }
  return ''
}

export function formatWhatsAppDigits(phone, dialCode = '') {
  const raw = String(phone || '').replace(/\D/g, '')
  const dial = String(dialCode || '').replace(/\D/g, '')
  if (!raw) return ''
  if (dial && raw.length <= 10 && !raw.startsWith(dial)) return `${dial}${raw}`
  return raw
}
