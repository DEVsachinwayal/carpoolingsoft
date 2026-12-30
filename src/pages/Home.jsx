import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Car, Bike, ShieldCheck, Users, TrendingDown, ArrowRight, Sparkles } from 'lucide-react'
import SearchForm from '../components/SearchForm'
import RideCard from '../components/RideCard'
import Img from '../components/Img'
import { Spinner, Alert } from '../components/ui'
import { searchRides } from '../services/rideService'
import { getUser } from '../services/authService'
import { HOW_IT_WORKS_STEPS } from '../data/constants'
import { formatDate } from '../utils/format'

const heroImg = 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1600&q=60'
const heroFallback = 'https://images.pexels.com/photos/1149137/pexels-photo-1149137.jpeg?auto=compress&cs=tinysrgb&w=1600'

export default function Home() {
  const [rides, setRides] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    searchRides({}).then(async (list) => {
      if (!alive) return
      const withDrivers = await Promise.all(list.slice(0, 6).map(async (r) => ({
        ...r,
        driverName: (await getUser(r.driverId))?.name || '',
      })))
      if (alive) setRides(withDrivers)
    }).catch(() => alive && setError('Could not load rides. Refresh to try again.'))
    return () => { alive = false }
  }, [])

  return (
    <div className="-mx-4 sm:-mx-6">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <Img src={heroImg} fallbackSrc={heroFallback} alt="Western Ghats highway in India" className="h-[420px] w-full object-cover sm:h-[480px]" />
        <div className="absolute inset-0 bg-teal-950/70" aria-hidden="true" />
        <div className="absolute inset-0 flex items-center">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-marigold-400 backdrop-blur">
                <Sparkles size={13} aria-hidden="true" /> Demo build. Login, payment and AI search are simulated.
              </p>
              <h1 className="font-display text-3xl font-bold text-white sm:text-5xl sm:leading-tight">
                Going the same way? <span className="text-marigold-400">Share the ride.</span>
              </h1>
              <p className="mt-3 max-w-lg text-sm text-teal-100 sm:text-base">
                MULUKH connects drivers and travellers across India. Split the cost of Pune to Mumbai, or hop on a bike to Lonavala. People only, never parcels.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Search */}
      <section className="relative z-10 mx-auto -mt-16 max-w-5xl px-4 sm:px-6" aria-label="Ride search">
        <SearchForm />
      </section>

      {/* Stats */}
      <section className="mx-auto grid max-w-7xl grid-cols-3 gap-3 px-4 py-10 sm:px-6 sm:py-14">
        {[
          { icon: Users, big: '12,400+', small: 'travellers onboard' },
          { icon: Car, big: '3,100+', small: 'carpool seats shared' },
          { icon: TrendingDown, big: 'Up to 60%', small: 'saved on travel cost' },
        ].map((s) => (
          <div key={s.small} className="rounded-2xl border border-ink-900/10 bg-white p-4 text-center shadow-sm sm:p-6">
            <s.icon size={20} className="mx-auto text-marigold-600" aria-hidden="true" />
            <p className="mt-2 font-display text-lg font-bold text-teal-900 sm:text-2xl">{s.big}</p>
            <p className="text-xs text-ink-600 sm:text-sm">{s.small}</p>
          </div>
        ))}
      </section>

      {/* Two modes */}
      <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Link to="/carpooling" className="group relative overflow-hidden rounded-2xl">
            <Img src="https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=60" alt="Friends in a car on a road trip" className="h-52 w-full object-cover transition group-hover:scale-105" />
            <div className="absolute inset-0 flex flex-col justify-end bg-teal-950/60 p-5">
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white"><Car size={20} aria-hidden="true" /> Carpooling</h2>
              <p className="mt-1 text-sm text-teal-100">Split fuel and tolls on four wheels.</p>
            </div>
          </Link>
          <Link to="/bikepooling" className="group relative overflow-hidden rounded-2xl">
            <Img src="https://images.unsplash.com/photo-1558980664-10e7170b5df9?auto=format&fit=crop&w=800&q=60" alt="Rider on a motorcycle through hills" className="h-52 w-full object-cover transition group-hover:scale-105" />
            <div className="absolute inset-0 flex flex-col justify-end bg-teal-950/60 p-5">
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white"><Bike size={20} aria-hidden="true" /> Bikepooling</h2>
              <p className="mt-1 text-sm text-teal-100">One seat, one pillion, pure ghat roads.</p>
            </div>
          </Link>
        </div>
      </section>

      {/* Upcoming rides */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-ink-900 sm:text-2xl">Rides going soon</h2>
          <Link to="/search" className="inline-flex items-center gap-1 text-sm font-semibold text-teal-900 hover:underline">
            See all <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
        {error && <Alert tone="error">{error}</Alert>}
        {!rides && !error && <Spinner label="Finding rides" />}
        {rides && rides.length === 0 && <Alert>Fresh rides are published every day. Check back soon.</Alert>}
        {rides && rides.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rides.map((r) => (
              <div key={r.id}>
                <span className="sr-only">{formatDate(r.date)}</span>
                <RideCard ride={r} driverName={r.driverName} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* How it works teaser */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h2 className="text-center font-display text-xl font-bold text-ink-900 sm:text-2xl">How MULUKH works</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS_STEPS.map((step, i) => (
            <div key={step.title} className="rounded-2xl border border-ink-900/10 bg-white p-5 shadow-sm">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-marigold-100 font-display text-sm font-bold text-ink-900">{i + 1}</span>
              <h3 className="mt-3 font-display text-base font-semibold text-ink-900">{step.title}</h3>
              <p className="mt-1 text-sm text-ink-600">{step.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 text-center">
          <Link to="/how-it-works"><button className="rounded-xl border border-teal-900/20 bg-white px-5 py-2.5 text-sm font-semibold text-teal-900 hover:bg-teal-50">Learn more</button></Link>
        </div>
      </section>

      {/* Safety strip */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
        <div className="flex flex-col items-center gap-4 rounded-2xl bg-teal-900 p-8 text-center sm:flex-row sm:text-left">
          <ShieldCheck size={36} className="text-marigold-400" aria-hidden="true" />
          <div className="flex-1">
            <h2 className="font-display text-xl font-bold text-white">Safety first, always</h2>
            <p className="mt-1 text-sm text-teal-100">Verified licences, approved vehicles, ratings on every trip and one-tap reporting.</p>
          </div>
          <Link to="/safety"><button className="rounded-xl bg-marigold-500 px-5 py-2.5 text-sm font-semibold text-ink-900 hover:bg-marigold-400">Read about safety</button></Link>
        </div>
      </section>
    </div>
  )
}
