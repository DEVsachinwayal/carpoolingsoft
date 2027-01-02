import { Car, Luggage, CircleDollarSign, ShieldCheck, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import Img from '../../components/Img'
import SearchForm from '../../components/SearchForm'

export default function Carpooling() {
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-display text-3xl font-bold text-teal-900 sm:text-4xl">Carpooling</h1>
      <p className="mt-2 max-w-2xl text-ink-600">
        Four wheels, shared cost. Drivers going your way publish their empty seats, you contribute a fair share of the fuel and tolls, and everyone reaches happier.
      </p>

      <Img src="https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=60" alt="Carpool on an Indian highway"
        fallbackSrc="https://images.pexels.com/photos/1592384/pexels-photo-1592384.jpeg?auto=compress&cs=tinysrgb&w=1200"
        className="mt-6 h-64 w-full rounded-2xl object-cover sm:h-80" />

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          { icon: CircleDollarSign, title: 'Pay your share only', body: 'Prices are per seat and set to split costs, never to profit.' },
          { icon: Luggage, title: 'Space for bags', body: 'Most cars keep room for 1 to 2 bags. Filters help you find luggage-friendly rides.' },
          { icon: ShieldCheck, title: 'Verified drivers', body: 'Licence, RC and insurance checked by the YATRIO team before a ride goes live.' },
        ].map((f) => (
          <div key={f.title} className="rounded-2xl border border-ink-900/10 bg-white p-5 shadow-sm">
            <f.icon size={22} className="text-teal-900" aria-hidden="true" />
            <h2 className="mt-3 font-display text-base font-semibold">{f.title}</h2>
            <p className="mt-1 text-sm text-ink-600">{f.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-2xl bg-teal-50 p-6">
        <h2 className="font-display text-xl font-bold text-teal-900">Popular carpool routes</h2>
        <ul className="mt-3 flex flex-wrap gap-2 text-sm">
          {['Pune to Mumbai', 'Mumbai to Nashik', 'Delhi to Chandigarh', 'Bengaluru to Mysuru'].map((r) => (
            <li key={r}>
              <Link to={'/search?q=' + encodeURIComponent(r)} className="inline-flex items-center gap-1 rounded-full border border-teal-900/15 bg-white px-3 py-1.5 font-medium text-teal-900 hover:bg-teal-100">
                {r} <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8">
        <h2 className="mb-3 font-display text-xl font-bold">Find your carpool</h2>
        <SearchForm kind="carpool" initial={{ kind: 'carpool' }} />
      </div>
    </div>
  )
}
