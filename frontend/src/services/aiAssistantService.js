import { searchRides, getVehicleSync } from './rideService'
import { getUser } from './authService'
import { estimateDistanceKm } from './locationService'
import { resolveCoords } from './preferencesService'
import { getPopularRoutesForCountry } from '../data/countryRoutes'
import { formatMoney } from '../utils/format'
import { apiRequest, isBackendEnabled } from './apiClient'

/**
 * Country-aware Demo AI Travel Assistant service.
 * Only searches and suggests rides belonging to the selected country.
 * Future Spring Boot integration: replace with `POST /api/assistant/chat`.
 */
export function getSuggestedQuestionsForCountry(country) {
  const code = (country?.code || 'IN').toUpperCase()
  const name = country?.name || 'India'
  const routes = getPopularRoutesForCountry(code)
  if (routes.length > 0) {
    const r = routes[0]
    return [
      `Find rides from ${r.from} to ${r.to}`,
      `Estimate travel cost from ${r.from} to ${r.to}`,
      `Show available rides in ${name}`,
      'Safety tips for first-time riders',
    ]
  }
  return [
    `Show available rides in ${name}`,
    'Safety tips for first-time riders',
    'How does cost sharing work?',
  ]
}

export async function askTravelAssistant(prompt, selectedCountry) {
  if (isBackendEnabled()) {
    const res = await apiRequest('/api/ai/chat', {
      method: 'POST',
      body: { query: prompt.trim(), countryCode: (selectedCountry?.code || 'IN').toUpperCase() },
      auth: false,
    })
    return {
      isDemo: !res.aiConfigured,
      text: res.message,
      rides: res.rides || [],
      estimate: null,
    }
  }
  await new Promise((r) => setTimeout(r, 650))

  const countryCode = (selectedCountry?.code || 'IN').toUpperCase()
  const countryName = selectedCountry?.name || 'India'
  const currency = selectedCountry?.currency || 'INR'
  const q = prompt.trim().toLowerCase()
  const kind = q.includes('bike') ? 'bikepool' : q.includes('car') ? 'carpool' : 'all'

  // Extract cities from rides/popular routes of the selected country ONLY (never leak other countries!)
  const countryRides = await searchRides({ countryCode })
  const countryPopular = getPopularRoutesForCountry(countryCode)
  const knownCitySet = new Set()
  countryRides.forEach((r) => { knownCitySet.add(r.from); knownCitySet.add(r.to) })
  countryPopular.forEach((r) => { knownCitySet.add(r.from); knownCitySet.add(r.to) })

  const found = []
  for (const city of knownCitySet) {
    const idx = q.indexOf(city.toLowerCase())
    if (idx !== -1) found.push({ city, idx })
  }
  found.sort((a, b) => a.idx - b.idx)
  const from = found[0]?.city || ''
  const to = found[1]?.city || ''

  // Safety guidance
  if (q.includes('safety') || q.includes('safe') || q.includes('trust') || q.includes('tip')) {
    return {
      isDemo: true,
      text: 'Essential safety tips for every YATRIO trip:\n• Check verification badges (licence, RC, insurance) and ratings before requesting a seat.\n• Choose well-lit, public pickup and drop points.\n• Share your trip details and departure time with a friend or family member.\n• Never send unaccompanied parcels — people only.\n• Use Report or Block on any member’s Trust & Safety profile if needed.',
      rides: [],
      estimate: null,
    }
  }

  // Cost estimation (scoped strictly to selected country)
  if (q.includes('cost') || q.includes('price') || q.includes('fare') || q.includes('estimate') || q.includes('save')) {
    const refRoute = (from && to) ? { from, to } : countryPopular[0] || null
    if (!refRoute) {
      return {
        isDemo: true,
        text: `No sample routes are available yet in ${countryName} to compute a demo cost estimate. Offer the first ride in ${countryName} or switch to another country.`,
        rides: [],
        estimate: null,
      }
    }

    const origin = refRoute.from
    const dest = refRoute.to
    const dist = estimateDistanceKm(resolveCoords(origin), resolveCoords(dest)) || 120
    const unitPerKm = currency === 'INR' ? 7.5 : currency === 'GBP' ? 0.14 : 0.16
    const soloFuel = Math.max(5, Math.round(dist * unitPerKm))
    const carShare = Math.max(2, Math.round(soloFuel / 3))
    const bikeShare = Math.max(2, Math.round(soloFuel * 0.45))
    const cabEst = Math.max(10, Math.round(soloFuel * 2.2))

    const matching = await searchRides({ from: origin, to: dest, kind, countryCode })
    const rides = await enrichRides(matching.slice(0, 3))

    return {
      isDemo: true,
      text: `Estimated demo cost share for ${origin} → ${dest} (~${dist} km) in ${countryName} (${currency}): sharing a car cuts solo fuel expense by ~60%.`,
      rides,
      estimate: {
        route: `${origin} → ${dest}`,
        distanceKm: dist,
        currency,
        soloFuel,
        carShare,
        bikeShare,
        cabEst,
        savingsText: `Save roughly ${formatMoney(soloFuel - carShare, currency)} vs driving solo`,
      },
    }
  }

  // Ride search strictly within selected country
  const matching = await searchRides({ from, to, kind, countryCode })
  const rides = await enrichRides(matching.slice(0, 4))

  if (rides.length === 0) {
    return {
      isDemo: true,
      text: `No rides are available in ${countryName}${from ? ` from ${from}` : ''}${to ? ` to ${to}` : ''} yet. Offer the first ride in ${countryName} or select All countries to explore global demo rides.`,
      rides: [],
      estimate: null,
    }
  }

  return {
    isDemo: true,
    text: `Found ${rides.length} demo ${kind === 'all' ? '' : kind + ' '}ride${rides.length === 1 ? '' : 's'} in ${countryName}${from ? ` from ${from}` : ''}${to ? ` to ${to}` : ''}. Select any card to view pickup points and request a seat.`,
    rides,
    estimate: null,
  }
}

async function enrichRides(list) {
  return Promise.all(
    list.map(async (r) => {
      const driver = await getUser(r.driverId)
      const vehicle = getVehicleSync(r.vehicleId)
      return {
        ...r,
        driverName: driver?.name || 'Member',
        driverAvatar: driver?.avatar || null,
        driverRating: driver?.rating || 0,
        driverVerified: !!driver?.verified,
        vehicleName: vehicle?.name || '',
      }
    })
  )
}
