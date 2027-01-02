import { Bike, Wind, CircleDollarSign, ShieldCheck, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import Img from '../../components/Img'
import SearchForm from '../../components/SearchForm'

export default function Bikepooling() {
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-display text-3xl font-bold text-teal-900 sm:text-4xl">Bikepooling</h1>
      <p className="mt-2 max-w-2xl text-ink-600">
        One pillion seat, endless ghat roads. Hop on a bikepool for quick hops like Pune to Lonavala, and split the fuel with the rider.
      </p>

      <Img src="https://images.unsplash.com/photo-1558980664-10e7170b5df9?auto=format&fit=crop&w=1200&q=60" alt="Motorcycle ride on a hill road"
        fallbackSrc="https://images.pexels.com/photos/2116475/pexels-photo-2116475.jpeg?auto=compress&cs=tinysrgb&w=1200"
        className="mt-6 h-64 w-full rounded-2xl object-cover sm:h-80" />

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          { icon: Bike, title: 'Exactly one seat', body: 'Every bikepool carries one passenger. No overbooking, ever.' },
          { icon: CircleDollarSign, title: 'Cheapest way to travel', body: 'Bikepools often cost half of a carpool for the same route.' },
          { icon: Wind, title: 'Beat the traffic', body: 'Zip past peak-hour jams on the way to work or the weekend hills.' },
        ].map((f) => (
          <div key={f.title} className="rounded-2xl border border-ink-900/10 bg-white p-5 shadow-sm">
            <f.icon size={22} className="text-teal-900" aria-hidden="true" />
            <h2 className="mt-3 font-display text-base font-semibold">{f.title}</h2>
            <p className="mt-1 text-sm text-ink-600">{f.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-2xl bg-marigold-100 p-6">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ink-900"><ShieldCheck size={20} aria-hidden="true" /> Ride safe as a pillion</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink-600">
          <li>Wear a helmet. Carry your own if you can.</li>
          <li>Wear closed shoes and avoid loose dupattas or scarves.</li>
          <li>Confirm the pickup point in the chat before you leave.</li>
        </ul>
      </div>

      <div className="mt-8">
        <h2 className="mb-3 font-display text-xl font-bold">Find your bikepool</h2>
        <SearchForm initial={{ kind: 'bikepool' }} />
      </div>

      <p className="mt-6 text-sm text-ink-600">
        Driving instead? <Link to="/publish" className="inline-flex items-center gap-1 font-semibold text-teal-900 hover:underline">Publish a bikepool <ArrowRight size={13} aria-hidden="true" /></Link>
      </p>
    </div>
  )
}
