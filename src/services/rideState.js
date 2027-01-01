// Shared mutable ride state so booking and ride services see the same seats.
import { load, save } from './storage'
import { rides as seedRides } from '../data/rides'

function hydrateRides() {
  const stored = load('rides', null)
  if (!Array.isArray(stored) || stored.length === 0) return seedRides

  // Ensure legacy cached Indian rides carry countryCode: 'IN' and merge newly added international demo rides.
  const normalized = stored.map((r) => ({
    ...r,
    countryCode: r.countryCode || r.fromMeta?.countryCode || 'IN',
  }))
  const existingIds = new Set(normalized.map((r) => r.id))
  const missingSeeds = seedRides.filter((s) => !existingIds.has(s.id))
  const merged = missingSeeds.length ? [...normalized, ...missingSeeds] : normalized
  if (missingSeeds.length || normalized.some((r, i) => r.countryCode !== stored[i].countryCode)) {
    save('rides', merged)
  }
  return merged
}

let rides = hydrateRides()

export function getRides() {
  return rides
}

export function persistRides(next) {
  rides = next
  save('rides', rides)
}
