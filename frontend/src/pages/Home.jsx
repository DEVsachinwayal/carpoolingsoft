import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Car, Bike, ShieldCheck, Wallet, ArrowRight, ChevronDown,
  Clock, Heart, PlusCircle, Search, Sparkles, BadgeCheck,
} from 'lucide-react'
import SearchForm from '../components/SearchForm'
import RideCard from '../components/RideCard'
import Img from '../components/Img'
import Reveal from '../components/Reveal'
import HeroCarousel from '../components/HeroCarousel'
import CountryPhotoGallery from '../components/CountryPhotoGallery'
import { RideCardSkeleton, Alert } from '../components/ui'
import { searchRides, getVehicleSync } from '../services/rideService'
import { getUser } from '../services/authService'
import { getCountryPhotos, SHARED_RIDE_PHOTOS } from '../services/countryPhotosService'
import {
  getRecentSearches, clearRecentSearches, getFavouriteRoutes, toggleFavouriteRoute,
} from '../services/preferencesService'
import { useRegion } from '../context/RegionContext'
import { useLanguage } from '../context/LanguageContext'
import { getPopularRoutesForCountry } from '../data/countryRoutes'
import { FAQS } from '../data/constants'
import { formatMoney } from '../utils/format'

export default function Home() {
  const { selectedCountry, setSelectedCountry, allOption, experience } = useRegion()
  const { t, lang } = useLanguage()
  const [rides, setRides] = useState(null)
  const [error, setError] = useState('')
  const [openFaq, setOpenFaq] = useState(null)
  const [recent, setRecent] = useState(() => getRecentSearches(selectedCountry.code))
  const [favs, setFavs] = useState(() => getFavouriteRoutes(selectedCountry.code))
  const [parallaxY, setParallaxY] = useState(0)
  const [countryPhotos, setCountryPhotos] = useState([])
  const [photosLoading, setPhotosLoading] = useState(false)

  const popularRoutes = getPopularRoutesForCountry(selectedCountry.code)

  // Lazy-load 10+ real destination photos for ONLY the active country (aborts stale requests on switch)
  useEffect(() => {
    const controller = new AbortController()
    setCountryPhotos([])
    setPhotosLoading(true)
    getCountryPhotos(selectedCountry, { targetCount: 12, signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) {
          setCountryPhotos(res.photos || [])
          setPhotosLoading(false)
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setCountryPhotos([])
          setPhotosLoading(false)
        }
      })
    return () => controller.abort()
  }, [selectedCountry])

  // Build hero slides: country-specific ride hero + top country destination slides
  const heroSlides = [
    { id: `hero-main-${selectedCountry.code}`, url: experience.heroImage, caption: experience.heroAlt },
    ...countryPhotos.slice(0, 3).map((p) => ({ id: p.id, url: p.url || p.thumb, caption: p.caption })),
    ...(countryPhotos.length === 0 ? [SHARED_RIDE_PHOTOS[2], SHARED_RIDE_PHOTOS[3]] : []),
  ]

  // Subtle GPU parallax on hero background (disabled under prefers-reduced-motion)
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const onScroll = () => {
      const y = window.scrollY
      if (y < 600) setParallaxY(Math.round(y * 0.22))
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setRecent(getRecentSearches(selectedCountry.code))
    setFavs(getFavouriteRoutes(selectedCountry.code))
  }, [selectedCountry.code])

  useEffect(() => {
    let alive = true
    setRides(null)
    searchRides({ countryCode: selectedCountry.code })
      .then(async (list) => {
        if (!alive) return
        const enriched = await Promise.all(
          list.slice(0, 6).map(async (r) => {
            const driver = await getUser(r.driverId)
            const vehicle = getVehicleSync(r.vehicleId)
            return {
              ...r,
              driverName: driver?.name || '',
              driverAvatar: driver?.avatar || null,
              driverRating: driver?.rating || 0,
              driverVerified: !!driver?.verified,
              vehicleName: vehicle?.name || '',
            }
          })
        )
        if (alive) setRides(enriched)
      })
      .catch(() => alive && setError('Could not load rides. Refresh to try again.'))
    return () => { alive = false }
  }, [selectedCountry.code])

  const isFav = (from, to) =>
    favs.some((f) => f.from.toLowerCase() === from.toLowerCase() && f.to.toLowerCase() === to.toLowerCase())

  const handleToggleFav = (e, route) => {
    e.preventDefault()
    e.stopPropagation()
    setFavs(toggleFavouriteRoute({ ...route, countryCode: route.countryCode || selectedCountry.code }))
  }

  return (
    <div className="-mx-4 -mt-8 sm:-mx-6 sm:-mt-10">
      {/* Dynamic Country Hero Carousel with Parallax & 3D Floating Badges */}
      <HeroCarousel slides={heroSlides} parallaxY={parallaxY}>
        <div className="pointer-events-none absolute inset-0 mx-auto hidden max-w-7xl px-6 lg:block" aria-hidden="true">
          <div className="hero-float glass-3d absolute right-10 top-24 flex items-center gap-2.5 rounded-2xl px-4 py-3 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-marigold-500 text-ink-900 shadow-lg">
              <Car size={18} strokeWidth={2.2} />
            </span>
            <div>
              <p className="font-display text-xs font-bold leading-tight">{t('home.carpooling')}</p>
              <p className="text-[11px] text-white/80">Split fuel &amp; tolls</p>
            </div>
          </div>

          <div className="hero-float-delay glass-3d absolute left-10 top-28 flex items-center gap-2.5 rounded-2xl px-4 py-3 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white shadow-lg">
              <Bike size={18} strokeWidth={2.2} />
            </span>
            <div>
              <p className="font-display text-xs font-bold leading-tight">{t('home.bikepooling')}</p>
              <p className="text-[11px] text-white/80">1 pillion · verified</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex h-full items-center">
          <div className="mx-auto w-full max-w-4xl px-4 pb-20 text-center sm:px-6">
            <p className="fade-up inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-marigold-400 backdrop-blur-md">
              <BadgeCheck size={13} aria-hidden="true" />
              {selectedCountry.name} · {selectedCountry.currency}
            </p>
            <h1 className="fade-up fade-up-1 mt-4 font-display text-3xl font-extrabold tracking-tight text-white drop-shadow-sm sm:text-5xl lg:text-6xl">
              {t('home.heroTitle1')} <span className="text-marigold-400">{t('home.heroTitle2')}</span>
            </h1>
            <p className="fade-up fade-up-2 mx-auto mt-3.5 max-w-xl text-sm font-medium text-white/90 sm:text-base">
              {lang === 'en' ? experience.promoSub : t('home.heroSub')}
            </p>
          </div>
        </div>
      </HeroCarousel>

      {/* Overlapping Search Panel */}
      <section className="fade-up fade-up-3 relative z-20 mx-auto -mt-20 max-w-5xl px-4 sm:px-6" aria-label="Ride search">
        <SearchForm onSearched={() => setRecent(getRecentSearches(selectedCountry.code))} />

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Link to="/search" className="inline-flex items-center gap-1.5 rounded-full border border-ink-900/10 bg-white px-4 py-1.5 text-xs font-semibold text-teal-900 shadow-sm hover:-translate-y-0.5 hover:bg-teal-50">
            <Search size={13} /> {t('home.quickFind')}
          </Link>
          <Link to="/publish" className="inline-flex items-center gap-1.5 rounded-full border border-ink-900/10 bg-white px-4 py-1.5 text-xs font-semibold text-teal-900 shadow-sm hover:-translate-y-0.5 hover:bg-teal-50">
            <PlusCircle size={13} className="text-marigold-600" /> {t('home.quickOffer')}
          </Link>
          <Link to="/ai-search" className="inline-flex items-center gap-1.5 rounded-full border border-marigold-400/50 bg-marigold-100/80 px-4 py-1.5 text-xs font-semibold text-ink-900 shadow-sm hover:-translate-y-0.5 hover:bg-marigold-400/40">
            <Sparkles size={13} className="text-orange-500" /> {t('home.quickAI')}
          </Link>
        </div>
      </section>

      {/* Recent Searches & Favourite Routes */}
      {(recent.length > 0 || favs.length > 0) && (
        <Reveal className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
          <div className="grid gap-4 md:grid-cols-2">
            {favs.length > 0 && (
              <div className="rounded-2xl border border-ink-900/10 bg-white p-4 shadow-sm">
                <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-400">
                  <Heart size={13} className="fill-orange-500 text-orange-500" /> {t('home.favouriteRoutes')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {favs.map((f) => (
                    <div key={f.id} className="inline-flex items-center gap-1 rounded-full bg-cream pl-3 pr-1.5 py-1 text-xs font-semibold text-ink-900">
                      <Link
                        to={`/search?from=${encodeURIComponent(f.from)}&to=${encodeURIComponent(f.to)}${f.kind && f.kind !== 'all' ? `&kind=${f.kind}` : ''}&country=${f.countryCode || selectedCountry.code}`}
                        className="hover:text-teal-900"
                      >
                        {f.from} → {f.to}
                      </Link>
                      <button
                        type="button"
                        aria-label={`Remove ${f.from} to ${f.to} from favourites`}
                        onClick={(e) => handleToggleFav(e, f)}
                        className="rounded-full p-0.5 text-ink-400 hover:text-red-600"
                      >×</button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {recent.length > 0 && (
              <div className="rounded-2xl border border-ink-900/10 bg-white p-4 shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-400">
                    <Clock size={13} /> {t('home.recentSearches')}
                  </p>
                  <button
                    type="button"
                    onClick={() => setRecent(clearRecentSearches(selectedCountry.code))}
                    className="text-[11px] font-semibold text-teal-900 hover:underline"
                  >
                    {t('home.clearAll')}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {recent.map((r, i) => (
                    <Link
                      key={`${r.from}-${r.to}-${i}`}
                      to={`/search?from=${encodeURIComponent(r.from || '')}&to=${encodeURIComponent(r.to || '')}${r.kind && r.kind !== 'all' ? `&kind=${r.kind}` : ''}${r.date ? `&date=${r.date}` : ''}&country=${r.countryCode || selectedCountry.code}`}
                      className="rounded-full bg-cream px-3 py-1 text-xs font-medium text-ink-900 hover:bg-teal-50 hover:text-teal-900"
                    >
                      {r.from || 'Any'} → {r.to || 'Any'}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Reveal>
      )}

      {/* Popular Routes with 3D Depth Cards */}
      <Reveal className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-ink-900 sm:text-2xl">
            {t('home.popularRoutes')} · {selectedCountry.name}
          </h2>
          <Link to="/search" className="text-sm font-semibold text-teal-900 hover:underline">
            {t('home.allRides')}
          </Link>
        </div>

        {popularRoutes.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-ink-900/15 bg-white px-5 py-7 text-center text-sm text-ink-600">
            No popular routes listed in <strong>{selectedCountry.name}</strong> yet.{' '}
            <Link to="/publish" className="font-semibold text-teal-900 hover:underline">{t('home.offerFirst')}</Link>
          </div>
        ) : (
          <div className="perspective-container mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {popularRoutes.map((route) => {
              const isBike = route.kind === 'bikepool'
              const fav = isFav(route.from, route.to)
              return (
                <Link
                  key={`${route.countryCode}-${route.from}-${route.to}`}
                  to={`/search?from=${encodeURIComponent(route.from)}&to=${encodeURIComponent(route.to)}&kind=${route.kind}&country=${route.countryCode}`}
                  className="card-3d group flex items-center justify-between gap-3 rounded-2xl border border-ink-900/10 bg-white px-5 py-4 hover:border-teal-700/40"
                >
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-ink-900">
                      {route.from} <span className="text-marigold-600">→</span> {route.to}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-400">
                      {isBike ? <Bike size={12} className="text-orange-500" /> : <Car size={12} className="text-teal-700" />}
                      {route.duration}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="font-display text-sm font-bold text-teal-900">{formatMoney(route.price, selectedCountry.currency)}</span>
                    <button
                      type="button"
                      aria-label={fav ? 'Remove favourite' : 'Save favourite'}
                      onClick={(e) => handleToggleFav(e, route)}
                      className="rounded-full p-1 hover:bg-cream"
                    >
                      <Heart size={15} className={fav ? 'fill-orange-500 text-orange-500' : 'text-ink-400'} />
                    </button>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </Reveal>

      {/* Leaving Soon Rides */}
      <Reveal className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-ink-900 sm:text-2xl">{t('home.leavingSoon')}</h2>
          <Link to="/search" className="inline-flex items-center gap-1 text-sm font-semibold text-teal-900 hover:underline">
            {t('home.explore')} <ArrowRight size={14} />
          </Link>
        </div>

        <div className="perspective-container mt-5">
          {error && <Alert tone="error">{error}</Alert>}
          {!rides && !error && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => <RideCardSkeleton key={n} />)}
            </div>
          )}
          {rides && rides.length === 0 && (
            <Alert>
              No rides available in <strong>{selectedCountry.name}</strong> yet.{' '}
              <Link to="/publish" className="font-semibold underline">{t('home.offerFirst')}</Link> ·{' '}
              <button type="button" onClick={() => setSelectedCountry(allOption)} className="font-semibold underline">
                {t('home.viewAllCountries')}
              </button>
            </Alert>
          )}
          {rides && rides.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {rides.map((r) => (
                <RideCard
                  key={r.id}
                  ride={r}
                  driverName={r.driverName}
                  driverAvatar={r.driverAvatar}
                  driverRating={r.driverRating}
                  driverVerified={r.driverVerified}
                  vehicleName={r.vehicleName}
                />
              ))}
            </div>
          )}
        </div>
      </Reveal>

      {/* Human-Focused Carpool / Bikepool Visual Cards */}
      <Reveal className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <div className="perspective-container grid gap-5 md:grid-cols-2">
          <Link to="/carpooling" className="card-3d group relative overflow-hidden rounded-3xl shadow-md">
            <Img
              key={experience.carpoolImage}
              src={experience.carpoolImage}
              alt="Friends smiling inside a shared carpool ride"
              className="h-72 w-full object-cover object-[center_25%] transition duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-teal-950/90 via-teal-950/25 to-transparent p-7">
              <span className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                <Car size={13} /> {t('search.car')}
              </span>
              <p className="font-display text-2xl font-bold text-white">{t('home.carpooling')}</p>
              <p className="mt-1 text-sm text-white/85">{t('home.carpoolingDesc')}</p>
            </div>
          </Link>

          <Link to="/bikepooling" className="card-3d group relative overflow-hidden rounded-3xl shadow-md">
            <Img
              key={experience.bikepoolImage}
              src={experience.bikepoolImage}
              alt="Rider and pillion passenger enjoying a bikepool ride"
              className="h-72 w-full object-cover object-[center_25%] transition duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-teal-950/90 via-teal-950/25 to-transparent p-7">
              <span className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-orange-500/85 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                <Bike size={13} /> {t('search.bike')}
              </span>
              <p className="font-display text-2xl font-bold text-white">{t('home.bikepooling')}</p>
              <p className="mt-1 text-sm text-white/85">{t('home.bikepoolingDesc')}</p>
            </div>
          </Link>
        </div>

        <div className="mt-5 flex flex-col items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-teal-900 to-teal-800 px-6 py-8 text-center shadow-lg sm:flex-row sm:px-10 sm:text-left">
          <div>
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">{t('home.emptySeats')}</h2>
            <p className="mt-1 text-sm text-teal-100/90">{experience.travelTip}</p>
          </div>
          <Link
            to="/publish"
            className="shrink-0 rounded-full bg-marigold-500 px-7 py-3 text-sm font-bold text-ink-900 shadow-md hover:-translate-y-0.5 hover:bg-marigold-400"
          >
            {t('nav.offerRide')}
          </Link>
        </div>
      </Reveal>

      {/* Lazy-Loaded Country Destination Photography Gallery */}
      <Reveal>
        <CountryPhotoGallery
          countryName={selectedCountry.name}
          photos={countryPhotos}
          loading={photosLoading}
        />
      </Reveal>

      {/* Quiet Trust Strip */}
      <Reveal className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <div className="grid gap-6 border-y border-ink-900/10 py-10 sm:grid-cols-3">
          <div className="flex items-start gap-3.5">
            <ShieldCheck size={22} className="mt-0.5 shrink-0 text-teal-900" aria-hidden="true" />
            <div>
              <h3 className="font-display text-sm font-bold text-ink-900">{t('home.trustVerified')}</h3>
              <p className="mt-1 text-sm text-ink-600">{t('home.trustVerifiedSub')}</p>
            </div>
          </div>
          <div className="flex items-start gap-3.5">
            <Wallet size={22} className="mt-0.5 shrink-0 text-marigold-600" aria-hidden="true" />
            <div>
              <h3 className="font-display text-sm font-bold text-ink-900">{t('home.trustFair')}</h3>
              <p className="mt-1 text-sm text-ink-600">{t('home.trustFairSub')}</p>
            </div>
          </div>
          <div className="flex items-start gap-3.5">
            <Car size={22} className="mt-0.5 shrink-0 text-teal-900" aria-hidden="true" />
            <div>
              <h3 className="font-display text-sm font-bold text-ink-900">{t('home.trustOne')}</h3>
              <p className="mt-1 text-sm text-ink-600">{t('home.trustOneSub')}</p>
            </div>
          </div>
        </div>
      </Reveal>

      {/* Concise FAQ */}
      <Reveal className="mx-auto max-w-3xl px-4 pt-16 sm:px-6">
        <h2 className="text-center font-display text-xl font-bold text-ink-900 sm:text-2xl">{t('home.questions')}</h2>
        <div className="mt-6 divide-y divide-ink-900/10 rounded-2xl border border-ink-900/10 bg-white shadow-sm">
          {FAQS.slice(0, 4).map((faq, i) => (
            <div key={faq.q}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-cream/60"
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                aria-expanded={openFaq === i}
              >
                <span className="font-display text-sm font-semibold text-ink-900">{faq.q}</span>
                <ChevronDown
                  size={17}
                  className={`shrink-0 text-ink-400 transition-transform ${openFaq === i ? 'rotate-180 text-teal-900' : ''}`}
                  aria-hidden="true"
                />
              </button>
              {openFaq === i && <p className="px-5 pb-4 text-sm leading-relaxed text-ink-600">{faq.a}</p>}
            </div>
          ))}
        </div>
      </Reveal>
    </div>
  )
}
