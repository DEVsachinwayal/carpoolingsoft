import { Link } from 'react-router-dom'
import { Car, Bike, Target, Eye, HeartHandshake, ShieldCheck, ArrowRight } from 'lucide-react'
import Img from '../../components/Img'
import { Button } from '../../components/ui'

export default function About() {
  return (
    <div className="mx-auto max-w-5xl space-y-14">
      <section className="grid items-center gap-8 lg:grid-cols-2">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-teal-900 sm:text-5xl">
            One road. Shared seats.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-ink-600">
            <strong>YATRIO</strong> is inspired by <em>yatra</em> — the spirit of shared journeys. We match drivers and passengers heading the same way around the world so empty seats get used and travel stays affordable.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/search"><Button className="rounded-full px-6">Find a ride <ArrowRight size={15} /></Button></Link>
            <Link to="/publish"><Button variant="outline" className="rounded-full px-6">Offer a ride</Button></Link>
          </div>
        </div>
        <div className="overflow-hidden rounded-3xl shadow-md">
          <Img
            src="/hero-carpool-friends.jpg"
            fallbackSrc="/hero-global-carpool.jpg"
            alt="Friends sharing a joyful carpool road trip together"
            className="h-72 w-full object-cover object-[center_25%] sm:h-80"
          />
        </div>
      </section>

      <section className="grid gap-8 border-y border-ink-900/10 py-10 sm:grid-cols-2">
        <div>
          <Target size={22} className="text-teal-900" aria-hidden="true" />
          <h2 className="mt-3 font-display text-xl font-bold text-ink-900">Mission</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-600">
            Make daily and intercity travel cheaper, lighter on traffic, and genuinely friendly by turning empty car and bike seats into shared journeys.
          </p>
        </div>
        <div>
          <Eye size={22} className="text-marigold-600" aria-hidden="true" />
          <h2 className="mt-3 font-display text-xl font-bold text-ink-900">Vision</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-600">
            A trusted Indian ridesharing community powered by one unified account for both passengers and drivers.
          </p>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        <div className="overflow-hidden rounded-3xl border border-ink-900/10 bg-white">
          <Img
            src="/mode-carpool-passengers.jpg"
            alt="Passengers smiling during a shared carpool ride"
            className="h-48 w-full object-cover object-[center_25%]"
          />
          <div className="p-6">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-ink-900">
              <Car size={18} className="text-teal-900" /> Carpooling
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-600">
              Share comfortable highway drives based on your car&apos;s capacity and split petrol and tolls fairly.
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-ink-900/10 bg-white">
          <Img
            src="/mode-bikepool-riders.jpg"
            alt="Rider and pillion sharing a motorcycle journey"
            className="h-48 w-full object-cover object-[center_25%]"
          />
          <div className="p-6">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-ink-900">
              <Bike size={18} className="text-orange-500" /> Bikepooling
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-600">
              One pillion passenger per bike — built for quick commutes and scenic weekend routes.
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-6 sm:grid-cols-2">
        <div className="rounded-3xl bg-white p-7 shadow-sm border border-ink-900/10">
          <HeartHandshake size={24} className="text-marigold-600" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-bold text-ink-900">Cost sharing, not profit</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-600">
            Drivers recover a fair portion of fuel and tolls directly from passengers — no taxi pricing, no hidden commissions.
          </p>
        </div>

        <div className="rounded-3xl bg-white p-7 shadow-sm border border-ink-900/10">
          <ShieldCheck size={24} className="text-teal-900" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-bold text-ink-900">Built on trust</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-600">
            Driving licence, RC, and insurance checks, two-way ratings, and people-only rides with zero parcel delivery.
          </p>
        </div>
      </section>
    </div>
  )
}
