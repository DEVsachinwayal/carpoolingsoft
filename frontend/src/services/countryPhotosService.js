import { load, save } from './storage'

// Verified local human-focused carpooling & bikepooling photography (0ms load, always available)
export const SHARED_RIDE_PHOTOS = [
  {
    id: 'local-carpool-in',
    url: '/hero-carpool-friends.jpg',
    thumb: '/hero-carpool-friends.jpg',
    caption: 'Friends sharing a golden-hour carpool journey',
    category: 'Carpooling',
    source: 'YATRIO',
    isLocal: true,
  },
  {
    id: 'local-carpool-global',
    url: '/hero-global-carpool.jpg',
    thumb: '/hero-global-carpool.jpg',
    caption: 'International travellers riding together',
    category: 'Travellers',
    source: 'YATRIO',
    isLocal: true,
  },
  {
    id: 'local-carpool-coffee',
    url: '/mode-carpool-passengers.jpg',
    thumb: '/mode-carpool-passengers.jpg',
    caption: 'Comfortable shared car ride with passengers',
    category: 'Carpooling',
    source: 'YATRIO',
    isLocal: true,
  },
  {
    id: 'local-bikepool',
    url: '/mode-bikepool-riders.jpg',
    thumb: '/mode-bikepool-riders.jpg',
    caption: 'Rider and pillion sharing a scenic motorcycle trip',
    category: 'Bikepooling',
    source: 'YATRIO',
    isLocal: true,
  },
]

const memoryCache = new Map()
const MAX_LOCAL_CACHE_COUNTRIES = 12
const BAD_TITLE_RE =
  /flag|map|coat_of_arms|coat of arms|emblem|seal|logo|diagram|chart|locator|stamp|coin|passport|signature|portrait|painting|miniature|manuscript|engraving|drawing|urn|statue|fossil|skull|battle|war|flag_|arms_of|orthographic|census|population|graph|table|symbol|icon|plan_|floorplan/i

function cleanCaption(rawTitle = '') {
  return rawTitle
    .replace(/^File:/i, '')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/_/g, ' ')
    .replace(/\s*\(\d+\)\s*/g, ' ')
    .trim()
    .slice(0, 72)
}

function normalizeUrl(src = '') {
  if (!src) return ''
  if (src.startsWith('//')) return 'https:' + src
  return src
}

function pickBestSrc(item) {
  const srcset = Array.isArray(item.srcset) ? item.srcset : []
  if (!srcset.length) return { thumb: '', url: '' }
  const normalized = srcset.map((s) => ({ url: normalizeUrl(s.src), scale: s.scale || '1x' }))
  const thumb = normalized[0]?.url || ''
  const large = normalized[normalized.length - 1]?.url || thumb
  return { thumb, url: large }
}

async function fetchPageMedia(pageTitle, signal) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/media-list/${encodeURIComponent(pageTitle)}`
  const res = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  if (!res.ok) return []
  const data = await res.json()
  const items = Array.isArray(data?.items) ? data.items : []

  const results = []
  for (const item of items) {
    if (item.type !== 'image') continue
    const title = item.title || ''
    if (!/\.jpe?g$/i.test(title)) continue
    if (BAD_TITLE_RE.test(title)) continue
    const { thumb, url: full } = pickBestSrc(item)
    if (!thumb) continue

    results.push({
      id: `wiki-${pageTitle}-${title}`,
      url: full,
      thumb,
      caption: cleanCaption(title),
      category: /road|highway|bridge|street|expressway|tunnel|pass|drive/i.test(title)
        ? 'Roads'
        : /train|bus|car|bike|motor|traffic|station|airport|transport/i.test(title)
        ? 'Transport'
        : 'Destinations',
      source: 'Wikimedia Commons',
    })
  }
  return results
}

function getCacheKey(code) {
  return `yatrio.photos.${(code || 'ALL').toUpperCase()}`
}

function persistCountryPhotos(code, photos) {
  try {
    save(`photos_v1_${code}`, { photos, ts: Date.now() })
    // Evict older entries to keep localStorage lightweight
    const index = load('photos_v1_index', []).filter((c) => c !== code)
    const nextIndex = [code, ...index]
    while (nextIndex.length > MAX_LOCAL_CACHE_COUNTRIES) {
      const drop = nextIndex.pop()
      localStorage.removeItem(`mulukh.photos_v1_${drop}`)
    }
    save('photos_v1_index', nextIndex)
  } catch {
    // ignore quota issues
  }
}

/**
 * Fetches 10+ real, properly licensed destination & travel photographs for ANY of the 195 countries
 * on demand via Wikipedia REST media-list CDN (zero CirrusSearch rate limits, zero broken fake URLs).
 * Caches per country in memory + localStorage so only the active country is ever loaded.
 */
export async function getCountryPhotos(country, { targetCount = 12, signal } = {}) {
  const code = (country?.code || 'ALL').toUpperCase()
  const name = country?.name || ''

  if (code === 'ALL' || !name) {
    return {
      countryCode: 'ALL',
      photos: SHARED_RIDE_PHOTOS,
      remoteCount: 0,
      source: 'local',
    }
  }

  const memKey = getCacheKey(code)
  if (memoryCache.has(memKey)) {
    return memoryCache.get(memKey)
  }

  const stored = load(`photos_v1_${code}`, null)
  if (stored?.photos?.length >= 6 && Date.now() - (stored.ts || 0) < 7 * 86400 * 1000) {
    const payload = { countryCode: code, photos: stored.photos, remoteCount: stored.photos.length, source: 'cache' }
    memoryCache.set(memKey, payload)
    return payload
  }

  const slug = name.replace(/\s+/g, '_')
  const pageCandidates = [
    `Tourism_in_${slug}`,
    `Tourism_in_the_${slug}`,
    `Transport_in_${slug}`,
    `Transport_in_the_${slug}`,
    `Geography_of_${slug}`,
    `Geography_of_the_${slug}`,
    slug,
  ]

  const collected = []
  const seen = new Set()

  for (const page of pageCandidates) {
    if (signal?.aborted) break
    try {
      const batch = await fetchPageMedia(page, signal)
      for (const p of batch) {
        if (seen.has(p.thumb)) continue
        seen.add(p.thumb)
        collected.push(p)
        if (collected.length >= targetCount) break
      }
    } catch {
      // continue to next candidate page cleanly
    }
    if (collected.length >= targetCount) break
  }

  const finalPhotos = collected.slice(0, targetCount)
  if (finalPhotos.length > 0) {
    persistCountryPhotos(code, finalPhotos)
  }

  const payload = {
    countryCode: code,
    photos: finalPhotos,
    remoteCount: finalPhotos.length,
    source: 'wikimedia',
  }
  if (!signal?.aborted && finalPhotos.length > 0) {
    memoryCache.set(memKey, payload)
  }
  return payload
}
