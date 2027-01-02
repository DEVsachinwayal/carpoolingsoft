import { Search, Car, Shield, Route } from 'lucide-react'
import { Link } from 'react-router-dom'
import { HOW_IT_WORKS_STEPS } from '../../data/constants'

const icons = { search: Search, car: Car, shield: Shield, route: Route }

export default function HowItWorks() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-display text-3xl font-bold text-teal-900 sm:text-4xl">How it works</h1>
      <p className="mt-2 text-ink-600">Four steps between you and a cheaper, friendlier trip.</p>

      <ol className="mt-8 space-y-4">
        {HOW_IT_WORKS_STEPS.map((step, i) => {
          const Icon = icons[step.icon] || Search
          return (
            <li key={step.title} className="flex gap-4 rounded-2xl border border-ink-900/10 bg-white p-5 shadow-sm">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-900 text-white" aria-hidden="true">
                <Icon size={20} />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-marigold-600">Step {i + 1}</p>
                <h2 className="font-display text-lg font-semibold">{step.title}</h2>
                <p className="mt-1 text-sm text-ink-600">{step.body}</p>
              </div>
            </li>
          )
        })}
      </ol>

      <div className="mt-8 rounded-2xl bg-teal-900 p-6 text-white">
        <h2 className="font-display text-xl font-bold">Rules that keep it fair</h2>
        <ul className="mt-3 grid gap-2 text-sm text-teal-100 sm:grid-cols-2">
          <li>One account works as passenger and driver.</li>
          <li>A bikepool carries exactly 1 passenger.</li>
          <li>Seats update live; no overbooking possible.</li>
          <li>Expired RC or insurance documents block publishing.</li>
          <li>You cannot book your own ride.</li>
          <li>No past dates, no parcels, people only.</li>
        </ul>
        <Link to="/search" className="mt-5 inline-block rounded-xl bg-marigold-500 px-5 py-2.5 text-sm font-semibold text-ink-900 hover:bg-marigold-400">Find your first ride</Link>
      </div>
    </div>
  )
}
