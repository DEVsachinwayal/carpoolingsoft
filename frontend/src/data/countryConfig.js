import countryLanguages from './countryLanguages.json'

/**
 * Modular Country Configuration System — human-focused carpooling & bikepooling imagery.
 * Ready to swap directly with a future Spring Boot endpoint: GET /api/config/country/{iso2}
 */

export const GLOBAL_DEFAULT_EXPERIENCE = {
  locale: 'en-US',
  heroImage: '/hero-global-carpool.jpg',
  heroFallback: '/hero-carpool-friends.jpg',
  heroAlt: 'Diverse friends smiling together inside a modern car during a shared road trip',
  carpoolImage: '/mode-carpool-passengers.jpg',
  bikepoolImage: '/mode-bikepool-riders.jpg',
  promoTitle: 'Share the road. Split the cost.',
  promoSub: 'Carpooling and bikepooling across the world — simple, trusted, fair.',
  defaultLang: 'en',
  travelTip: 'Meet at public pickup points and share your trip plan with family.',
}

export const COUNTRY_EXPERIENCE = {
  IN: {
    locale: 'en-IN',
    heroImage: '/hero-carpool-friends.jpg',
    heroFallback: '/hero-global-carpool.jpg',
    heroAlt: 'Young Indian friends smiling together during a carpool journey',
    carpoolImage: '/mode-carpool-passengers.jpg',
    bikepoolImage: '/mode-bikepool-riders.jpg',
    promoSub: 'Carpooling and bikepooling across India and the world — simple, trusted, fair.',
    defaultLang: 'en',
    extraLanguages: ['en', 'hi', 'mr', 'gu', 'ta', 'bn'],
    travelTip: 'Split highway tolls and fuel directly — ideal for expressway commutes and weekend trips.',
  },
  AF: {
    locale: 'en-AF',
    heroImage: '/mode-carpool-passengers.jpg',
    heroFallback: '/hero-global-carpool.jpg',
    heroAlt: 'Passengers sharing a comfortable intercity car journey together',
    carpoolImage: '/hero-global-carpool.jpg',
    bikepoolImage: '/mode-bikepool-riders.jpg',
    promoSub: 'Trusted intercity ridesharing across Afghanistan — simple, safe, fair.',
    defaultLang: 'en',
    extraLanguages: ['fa', 'ps', 'en'],
    travelTip: 'Confirm daytime departure windows and clear landmark pickup points across provinces.',
  },
  PK: {
    locale: 'en-PK',
    heroImage: '/hero-carpool-friends.jpg',
    heroFallback: '/hero-global-carpool.jpg',
    heroAlt: 'Friends sharing a motorway carpool ride together',
    carpoolImage: '/mode-carpool-passengers.jpg',
    bikepoolImage: '/mode-bikepool-riders.jpg',
    promoSub: 'Carpooling and bikepooling across Pakistan — affordable, verified, shared.',
    defaultLang: 'en',
    extraLanguages: ['en', 'ur', 'ps'],
    travelTip: 'Share motorway fuel costs between Lahore, Islamabad, Karachi and beyond.',
  },
  US: {
    locale: 'en-US',
    heroImage: '/hero-global-carpool.jpg',
    heroFallback: '/mode-carpool-passengers.jpg',
    heroAlt: 'Friends laughing together on a sunlit American road trip',
    carpoolImage: '/mode-carpool-passengers.jpg',
    bikepoolImage: '/mode-bikepool-riders.jpg',
    promoSub: 'Coast-to-coast carpooling across the United States — split gas and tolls easily.',
    defaultLang: 'en',
    extraLanguages: ['en', 'es'],
    travelTip: 'Check luggage space and highway rest stops before confirming long interstate rides.',
  },
  GB: {
    locale: 'en-GB',
    heroImage: '/hero-global-carpool.jpg',
    heroFallback: '/mode-carpool-passengers.jpg',
    heroAlt: 'Passengers sharing a comfortable carpool trip across the UK',
    carpoolImage: '/mode-carpool-passengers.jpg',
    bikepoolImage: '/mode-bikepool-riders.jpg',
    promoSub: 'Smart ridesharing across the UK — travel between cities for less.',
    defaultLang: 'en',
    extraLanguages: ['en'],
    travelTip: 'Ideal for sharing motorway fuel costs between London, Oxford, Manchester and Edinburgh.',
  },
  FR: {
    locale: 'fr-FR',
    heroImage: '/hero-global-carpool.jpg',
    heroFallback: '/mode-carpool-passengers.jpg',
    heroAlt: 'Travellers enjoying a shared road trip in France',
    carpoolImage: '/mode-carpool-passengers.jpg',
    bikepoolImage: '/mode-bikepool-riders.jpg',
    promoSub: 'Covoiturage simple, fiable et économique partout en France.',
    defaultLang: 'fr',
    extraLanguages: ['fr', 'en'],
    travelTip: 'Share autoroute tolls and fuel fairly with verified drivers.',
  },
  DE: {
    locale: 'de-DE',
    heroImage: '/hero-global-carpool.jpg',
    heroFallback: '/mode-carpool-passengers.jpg',
    heroAlt: 'Friends travelling together by car across Germany',
    carpoolImage: '/mode-carpool-passengers.jpg',
    bikepoolImage: '/mode-bikepool-riders.jpg',
    promoSub: 'Clever mitfahren in ganz Deutschland — Kosten teilen, nachhaltig reisen.',
    defaultLang: 'de',
    extraLanguages: ['de', 'en'],
    travelTip: 'Plan clear Bahnhof or city-centre pickup spots across Bundesländer.',
  },
  ES: {
    locale: 'es-ES',
    heroImage: '/hero-global-carpool.jpg',
    heroFallback: '/mode-carpool-passengers.jpg',
    heroAlt: 'Friends sharing a sunny drive across Spain',
    carpoolImage: '/mode-carpool-passengers.jpg',
    bikepoolImage: '/mode-bikepool-riders.jpg',
    promoSub: 'Viaja compartido por toda España — ahorra combustible y peajes.',
    defaultLang: 'es',
    extraLanguages: ['es', 'en'],
    travelTip: 'Meet at well-connected stations and confirm luggage details ahead of time.',
  },
  AE: {
    locale: 'en-AE',
    heroImage: '/mode-carpool-passengers.jpg',
    heroFallback: '/hero-global-carpool.jpg',
    heroAlt: 'Passengers sharing a comfortable inter-emirate commute',
    carpoolImage: '/hero-global-carpool.jpg',
    bikepoolImage: '/mode-bikepool-riders.jpg',
    promoSub: 'Comfortable inter-emirate carpooling across Dubai, Abu Dhabi and Sharjah.',
    defaultLang: 'en',
    extraLanguages: ['en', 'ar'],
    travelTip: 'Coordinate metro-adjacent pickup points to beat peak commuter traffic.',
  },
}

const ISO3_TO_UI = {
  eng: 'en', hin: 'hi', mar: 'mr', guj: 'gu', tam: 'ta', ben: 'bn',
  prs: 'fa', fas: 'fa', pus: 'ps', urd: 'ur', fra: 'fr', deu: 'de',
  spa: 'es', ara: 'ar',
}

const STATE_LANGUAGES = {
  IN: {
    maharashtra: ['mr', 'hi', 'en'],
    gujarat: ['gu', 'hi', 'en'],
    'tamil nadu': ['ta', 'en'],
    'west bengal': ['bn', 'en', 'hi'],
    delhi: ['hi', 'en'],
    'uttar pradesh': ['hi', 'en', 'ur'],
    rajasthan: ['hi', 'en'],
    'madhya pradesh': ['hi', 'en'],
    bihar: ['hi', 'en'],
    'jammu and kashmir': ['ur', 'hi', 'en'],
    telangana: ['en', 'hi', 'ur'],
    karnataka: ['en', 'hi'],
  },
  AF: {
    kabul: ['fa', 'ps', 'en'],
    herat: ['fa', 'ps', 'en'],
    balkh: ['fa', 'ps', 'en'],
    bamyan: ['fa', 'en'],
    kandahar: ['ps', 'fa', 'en'],
    nangarhar: ['ps', 'fa', 'en'],
    helmand: ['ps', 'fa', 'en'],
    paktia: ['ps', 'fa', 'en'],
  },
  PK: {
    'khyber pakhtunkhwa': ['ps', 'ur', 'en'],
    punjab: ['ur', 'en'],
    sindh: ['ur', 'en'],
    balochistan: ['ur', 'ps', 'en'],
    'islamabad capital territory': ['ur', 'en'],
  },
}

export function getCountryExperience(countryCode) {
  const code = (countryCode || 'ALL').toUpperCase()
  const specific = COUNTRY_EXPERIENCE[code]
  return { ...GLOBAL_DEFAULT_EXPERIENCE, ...(specific || {}) }
}

export function getLanguageCodesForSelection(countryCode, stateName = '', allBundledLanguages = []) {
  const bundledSet = new Set(allBundledLanguages.map((l) => l.code))
  const cc = (countryCode || 'ALL').toUpperCase()
  if (cc === 'ALL') return allBundledLanguages.map((l) => l.code)

  const ordered = []
  const push = (code) => {
    if (code && bundledSet.has(code) && !ordered.includes(code)) ordered.push(code)
  }

  const stKey = (stateName || '').trim().toLowerCase()
  const stateMap = STATE_LANGUAGES[cc]
  if (stKey && stateMap?.[stKey]) stateMap[stKey].forEach(push)

  const cfg = COUNTRY_EXPERIENCE[cc]
  if (cfg?.extraLanguages) cfg.extraLanguages.forEach(push)

  const official = countryLanguages[cc] || []
  official.forEach((langObj) => {
    const mapped = ISO3_TO_UI[langObj.code]
    if (mapped) push(mapped)
  })

  push('en')
  return ordered
}

export function getOfficialLanguageNames(countryCode) {
  const cc = (countryCode || 'ALL').toUpperCase()
  if (cc === 'ALL') return []
  return (countryLanguages[cc] || []).map((l) => l.name)
}
