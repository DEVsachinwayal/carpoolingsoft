import { useState, useRef, useEffect } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Car, PlusCircle, Search, ChevronDown, UserCircle, LogOut,
  Ticket, ShieldCheck, Bell, Star, Settings, HelpCircle, LayoutDashboard,
  Sun, Moon, Globe, Sparkles,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useRegion } from '../context/RegionContext'
import { useTheme } from '../context/ThemeContext'
import { useLanguage } from '../context/LanguageContext'
import Img from './Img'

function CountryFlag({ country, className = 'h-3.5 w-5' }) {
  const [imgFailed, setImgFailed] = useState(false)
  useEffect(() => { setImgFailed(false) }, [country?.code])
  if (!country || country.code === 'ALL' || imgFailed) {
    return (
      <span className="inline-flex items-center justify-center text-base leading-none" role="img" aria-label={country?.name || 'Globe'}>
        {country?.flag || '🌍'}
      </span>
    )
  }
  return (
    <img
      src={`https://flagcdn.com/w40/${country.code.toLowerCase()}.png`}
      alt={`${country.name} flag`}
      loading="lazy"
      onError={() => setImgFailed(true)}
      className={`shrink-0 rounded-[2px] object-cover ring-1 ring-ink-900/10 ${className}`}
    />
  )
}

export default function Layout() {
  const { user, logout } = useAuth()
  const { countries, selectedCountry, setSelectedCountry, selectedState, allOption, availableLanguageCodes, officialLanguageNames } = useRegion()
  const { isDark, toggleTheme } = useTheme()
  const { lang, setLang, t, languages } = useLanguage()
  const navigate = useNavigate()

  const [countryOpen, setCountryOpen] = useState(false)
  const [countryQuery, setCountryQuery] = useState('')
  const [langOpen, setLangOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  const countryRef = useRef(null)
  const countryInputRef = useRef(null)
  const langRef = useRef(null)
  const profileRef = useRef(null)

  useEffect(() => {
    const handleClick = (e) => {
      if (countryRef.current && !countryRef.current.contains(e.target)) {
        setCountryOpen(false)
        setCountryQuery('')
      }
      if (langRef.current && !langRef.current.contains(e.target)) {
        setLangOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false)
      }
    }
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setCountryOpen(false)
        setCountryQuery('')
        setLangOpen(false)
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [])

  useEffect(() => {
    if (countryOpen && countryInputRef.current) {
      countryInputRef.current.focus()
    }
  }, [countryOpen])

  const prevCountryCodeRef = useRef(selectedCountry.code)
  useEffect(() => {
    if (prevCountryCodeRef.current !== selectedCountry.code) {
      prevCountryCodeRef.current = selectedCountry.code
      if (availableLanguageCodes?.length && !availableLanguageCodes.includes(lang)) {
        setLang(availableLanguageCodes[0])
      }
    }
  }, [selectedCountry.code, availableLanguageCodes, lang, setLang])

  const handleLogout = async () => {
    setProfileOpen(false)
    await logout()
    navigate('/')
  }

  const countryLanguages = languages.filter((l) =>
    availableLanguageCodes?.length ? availableLanguageCodes.includes(l.code) : true
  )
  const activeLanguage = languages.find((l) => l.code === lang) || languages[0]

  const filteredCountries = countries.filter((c) => {
    const q = countryQuery.trim().toLowerCase()
    if (!q) return true
    return (
      c.name.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      (c.dialCode || '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:shadow"
      >
        Skip to content
      </a>

      {/* Minimal Navbar */}
      <header className="sticky top-0 z-40 border-b border-ink-900/8 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6">
          <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="YATRIO home">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-900 text-marigold-400">
              <Car size={17} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-teal-900">YATRIO</span>
          </Link>

          <div className="flex items-center gap-1 sm:gap-1.5">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `inline-flex items-center rounded-full px-2.5 py-2 text-sm font-semibold transition sm:px-3 ${
                  isActive ? 'bg-teal-50 text-teal-900' : 'text-ink-600 hover:bg-cream hover:text-teal-900'
                }`
              }
            >
              {t('nav.home')}
            </NavLink>

            <NavLink
              to="/find-ride"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-sm font-semibold transition sm:px-3 ${
                  isActive ? 'bg-teal-50 text-teal-900' : 'text-ink-600 hover:bg-cream hover:text-teal-900'
                }`
              }
            >
              <Search size={16} aria-hidden="true" />
              <span className="hidden md:inline">{t('nav.findRide')}</span>
            </NavLink>

            <NavLink
              to="/offer-ride"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-sm font-semibold transition sm:px-3 ${
                  isActive ? 'bg-teal-50 text-teal-900' : 'text-teal-900 hover:bg-teal-50'
                }`
              }
            >
              <PlusCircle size={17} className="text-marigold-600" aria-hidden="true" />
              <span className="hidden sm:inline">{t('nav.offerRide')}</span>
            </NavLink>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? t('nav.lightMode') : t('nav.darkMode')}
              title={isDark ? t('nav.lightMode') : t('nav.darkMode')}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-teal-900 hover:bg-teal-50"
            >
              {isDark ? <Sun size={17} className="text-marigold-400" aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
            </button>

            {/* Searchable 195-Country Selector */}
            <div className="relative" ref={countryRef}>
              <button
                type="button"
                onClick={() => { setCountryOpen((o) => !o); setLangOpen(false); setProfileOpen(false) }}
                aria-expanded={countryOpen}
                aria-label={`Select country (${selectedCountry.name})`}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-ink-900/10 bg-cream/60 px-2 text-sm hover:border-teal-700/30 hover:bg-cream sm:px-2.5"
              >
                <CountryFlag country={selectedCountry} />
                <span className="hidden text-xs font-semibold text-ink-900 md:inline">
                  {selectedCountry.code === 'ALL' ? 'ALL' : selectedCountry.code}
                </span>
                <ChevronDown size={13} className="text-ink-400" aria-hidden="true" />
              </button>

              {countryOpen && (
                <div className="dropdown-in absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-ink-900/10 bg-white p-2.5 shadow-2xl">
                  <input
                    ref={countryInputRef}
                    type="text"
                    value={countryQuery}
                    onChange={(e) => setCountryQuery(e.target.value)}
                    placeholder="Search country, ISO code or +dial…"
                    aria-label="Search countries"
                    className="w-full rounded-xl border border-ink-900/15 bg-cream/60 px-3 py-2 text-xs text-ink-900 placeholder:text-ink-400 focus:border-teal-900 focus:bg-white focus:outline-none"
                  />

                  <p className="px-2 py-2 text-[11px] font-medium text-ink-400">
                    {countryQuery.trim()
                      ? `${filteredCountries.length} match${filteredCountries.length === 1 ? '' : 'es'}`
                      : `All ${countries.length} countries`}
                  </p>

                  <div className="max-h-72 overflow-y-auto" role="listbox" aria-label="Countries">
                    {!countryQuery.trim() && (
                      <button
                        type="button"
                        role="option"
                        aria-selected={selectedCountry.code === 'ALL'}
                        onClick={() => { setSelectedCountry(allOption); setCountryOpen(false); setCountryQuery('') }}
                        className={`mb-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm ${
                          selectedCountry.code === 'ALL' ? 'bg-teal-50 font-semibold text-teal-900' : 'text-ink-900 hover:bg-cream'
                        }`}
                      >
                        <CountryFlag country={allOption} />
                        <span className="flex-1">{t('nav.allCountries')}</span>
                        <span className="font-mono text-[10px] text-ink-400">GLOBAL</span>
                      </button>
                    )}

                    {filteredCountries.length === 0 ? (
                      <p className="px-3 py-6 text-center text-xs text-ink-400">No country found.</p>
                    ) : (
                      filteredCountries.map((c) => {
                        const isSelected = c.code === selectedCountry.code
                        return (
                          <button
                            key={c.code}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => { setSelectedCountry(c); setCountryOpen(false); setCountryQuery('') }}
                            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm ${
                              isSelected ? 'bg-teal-50 font-semibold text-teal-900' : 'text-ink-900 hover:bg-cream'
                            }`}
                          >
                            <CountryFlag country={c} />
                            <span className="min-w-0 flex-1 truncate">{c.name}</span>
                            <span className="shrink-0 font-mono text-[10px] text-ink-400">
                              {c.code}{c.dialCode ? ` ${c.dialCode}` : ''} · {c.currency}
                            </span>
                          </button>
                        )
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Country-Scoped Language Dropdown (next to Country Selector) */}
            <div className="relative" ref={langRef}>
              <button
                type="button"
                onClick={() => { setLangOpen((o) => !o); setCountryOpen(false); setCountryQuery(''); setProfileOpen(false) }}
                aria-expanded={langOpen}
                aria-label={`${t('nav.language')}: ${activeLanguage.label}`}
                title={t('nav.language')}
                className="inline-flex h-9 items-center gap-1 rounded-full border border-ink-900/10 bg-cream/60 px-2 text-xs font-semibold text-ink-900 hover:border-teal-700/30 hover:bg-cream sm:px-2.5"
              >
                <Globe size={14} className="text-teal-700" aria-hidden="true" />
                <span>{activeLanguage.short}</span>
                <ChevronDown size={12} className="text-ink-400" aria-hidden="true" />
              </button>

              {langOpen && (
                <div className="dropdown-in absolute right-0 mt-2 w-52 rounded-2xl border border-ink-900/10 bg-white p-1.5 shadow-xl" role="listbox" aria-label={t('nav.language')}>
                  <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-ink-400">
                    {selectedState ? `${selectedState} · ${t('nav.language')}` : selectedCountry.code === 'ALL' ? t('nav.language') : `${selectedCountry.name} · ${t('nav.language')}`}
                  </p>
                  {countryLanguages.map((l) => {
                    const active = lang === l.code
                    return (
                      <button
                        key={l.code}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => { setLang(l.code); setLangOpen(false) }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
                          active ? 'bg-teal-50 font-semibold text-teal-900' : 'text-ink-900 hover:bg-cream'
                        }`}
                      >
                        <span>{l.label}</span>
                        <span className="font-mono text-[10px] text-ink-400">{l.code.toUpperCase()}</span>
                      </button>
                    )
                  })}
                  {officialLanguageNames?.length > 0 && (
                    <p className="mt-1 border-t border-ink-900/8 px-3 pt-1.5 text-[10px] text-ink-400">
                      Official: {officialLanguageNames.join(', ')}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Login (public) or Profile Avatar Menu (signed in) — never exposes Admin publicly */}
            {!user && (
              <Link
                to="/login"
                className="inline-flex h-9 items-center rounded-full bg-teal-900 px-3.5 text-xs font-semibold text-white transition hover:bg-teal-800 sm:text-sm"
              >
                {t('nav.login')}
              </Link>
            )}

            <div className="relative" ref={profileRef}>
              {user && (
                <button
                  type="button"
                  onClick={() => { setProfileOpen((o) => !o); setCountryOpen(false); setCountryQuery(''); setLangOpen(false) }}
                  aria-expanded={profileOpen}
                  aria-label="Account menu"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-ink-900/10 bg-cream/60 py-0.5 pl-0.5 pr-2 hover:bg-cream"
                >
                  {user.avatar ? (
                    <Img src={user.avatar} alt={user.name} className="h-8 w-8 rounded-full object-cover ring-1 ring-ink-900/10" />
                  ) : (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-50 text-teal-900">
                      <UserCircle size={20} aria-hidden="true" />
                    </span>
                  )}
                  <ChevronDown size={13} className="hidden text-ink-400 sm:inline" aria-hidden="true" />
                </button>
              )}

              {profileOpen && user && (
                <div className="dropdown-in absolute right-0 mt-2 w-60 rounded-2xl border border-ink-900/10 bg-white p-1.5 shadow-xl">
                  <div className="border-b border-ink-900/8 px-3 py-2.5">
                    <p className="truncate font-display text-sm font-bold text-ink-900">{user.name}</p>
                    <p className="truncate text-xs text-ink-400">{user.email}</p>
                  </div>
                  <div className="py-1">
                    {user.role === 'admin' ? (
                      <>
                        <MenuLink to="/admin" icon={LayoutDashboard} label={t('nav.admin')} onClick={() => setProfileOpen(false)} />
                        <MenuLink to="/admin/users" icon={UserCircle} label="User management" onClick={() => setProfileOpen(false)} />
                        <MenuLink to="/admin/vehicles" icon={Car} label="Vehicle records" onClick={() => setProfileOpen(false)} />
                        <MenuLink to="/admin/verification" icon={ShieldCheck} label="Document verification" onClick={() => setProfileOpen(false)} />
                        <div className="my-1 border-t border-ink-900/8" />
                      </>
                    ) : null}
                    <MenuLink to="/dashboard/bookings" icon={Ticket} label={t('nav.myBookings')} onClick={() => setProfileOpen(false)} />
                    <MenuLink to="/dashboard/rides" icon={Car} label={t('nav.myRides')} onClick={() => setProfileOpen(false)} />
                    <MenuLink to="/dashboard/vehicles" icon={ShieldCheck} label={t('nav.vehiclesDocs')} onClick={() => setProfileOpen(false)} />
                    <MenuLink to="/dashboard/verification" icon={ShieldCheck} label="Verification status" onClick={() => setProfileOpen(false)} />
                    <MenuLink to="/ai-search" icon={Sparkles} label={t('nav.aiAssistant')} onClick={() => setProfileOpen(false)} />
                    <MenuLink to="/dashboard/notifications" icon={Bell} label={t('nav.notifications')} onClick={() => setProfileOpen(false)} />
                    <MenuLink to="/dashboard/reviews" icon={Star} label={t('nav.reviews')} onClick={() => setProfileOpen(false)} />
                    <MenuLink to="/dashboard/profile" icon={UserCircle} label={t('nav.profile')} onClick={() => setProfileOpen(false)} />
                    <MenuLink to="/dashboard/settings" icon={Settings} label={t('nav.settings')} onClick={() => setProfileOpen(false)} />
                    <MenuLink to="/help" icon={HelpCircle} label={t('nav.help')} onClick={() => setProfileOpen(false)} />
                  </div>
                  <div className="border-t border-ink-900/8 pt-1">
                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-ink-900 hover:bg-teal-50"
                    >
                      {isDark ? <Sun size={15} className="text-marigold-400" /> : <Moon size={15} className="text-teal-700" />}
                      <span>{isDark ? t('nav.lightMode') : t('nav.darkMode')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                    >
                      <LogOut size={15} aria-hidden="true" /> {t('nav.logout')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="mt-16 bg-teal-950 text-teal-100">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Link to="/" className="inline-flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-marigold-500 text-ink-900">
                  <Car size={17} strokeWidth={2.2} aria-hidden="true" />
                </span>
                <span className="font-display text-lg font-bold tracking-tight text-white">YATRIO</span>
              </Link>
              <p className="mt-3 max-w-xs text-sm leading-relaxed text-teal-200/75">
                {selectedCountry.code === 'ALL'
                  ? t('footer.tagline')
                  : `${t('footer.tagline')} (${selectedCountry.name} · ${selectedCountry.currency})`}
              </p>

              <div className="mt-5 flex items-center gap-2.5">
                <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-marigold-500 hover:text-ink-900">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="2" y="2" width="20" height="20" rx="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                  </svg>
                </a>
                <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-marigold-500 hover:text-ink-900">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                  </svg>
                </a>
                <a href="https://youtube.com" target="_blank" rel="noreferrer" aria-label="YouTube"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-marigold-500 hover:text-ink-900">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
                    <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
                  </svg>
                </a>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-teal-200/60">{t('footer.travel')}</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><Link to="/find-ride" className="text-white/85 hover:text-marigold-400">{t('nav.findRide')}</Link></li>
                <li><Link to="/offer-ride" className="text-white/85 hover:text-marigold-400">{t('nav.offerRide')}</Link></li>
                <li><Link to="/ai-search" className="text-white/85 hover:text-marigold-400">{t('nav.aiAssistant')}</Link></li>
                <li><Link to="/carpooling" className="text-white/85 hover:text-marigold-400">{t('home.carpooling')}</Link></li>
                <li><Link to="/bikepooling" className="text-white/85 hover:text-marigold-400">{t('home.bikepooling')}</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-teal-200/60">{t('footer.company')}</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><Link to="/about" className="text-white/85 hover:text-marigold-400">{t('nav.about')}</Link></li>
                <li><Link to="/how-it-works" className="text-white/85 hover:text-marigold-400">{t('footer.howItWorks')}</Link></li>
                <li><Link to="/safety" className="text-white/85 hover:text-marigold-400">{t('footer.safety')}</Link></li>
                <li><Link to="/help" className="text-white/85 hover:text-marigold-400">{t('nav.help')}</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-teal-200/60">{t('footer.legal')}</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><Link to="/terms" className="text-white/85 hover:text-marigold-400">{t('footer.terms')}</Link></li>
                <li><Link to="/privacy" className="text-white/85 hover:text-marigold-400">{t('footer.privacy')}</Link></li>
                <li><Link to="/contact" className="text-white/85 hover:text-marigold-400">{t('footer.contact')}</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-2 border-t border-teal-800/50 pt-6 text-xs text-teal-200/55 sm:flex-row">
            <p>© {new Date().getFullYear()} YATRIO</p>
            <p className="inline-flex items-center gap-1.5">
              <CountryFlag country={selectedCountry} className="h-3 w-4" />
              <span>
                {selectedCountry.name}
                {selectedCountry.dialCode ? ` (${selectedCountry.dialCode})` : ''} · {selectedCountry.currency} · {t('footer.peopleOnly')}
              </span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

function MenuLink({ to, icon: Icon, label, onClick }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink-900 hover:bg-teal-50 hover:text-teal-900"
    >
      <Icon size={15} className="text-teal-700" aria-hidden="true" />
      <span>{label}</span>
    </Link>
  )
}
