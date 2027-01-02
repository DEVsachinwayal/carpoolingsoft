import { ShieldCheck, BadgeCheck, Star, Flag, MessageSquare, Lock } from 'lucide-react'
import { Link } from 'react-router-dom'

const pillars = [
  { icon: BadgeCheck, title: 'Independent document checks', body: 'Driving licence, RC, and insurance are reviewed separately by our team with honest statuses (Not Submitted, Pending Verification, Verified, Rejected, or Expired). Expired documents block publishing.' },
  { icon: Star, title: 'Two-way ratings', body: 'Drivers and passengers rate each other after every trip. Repeat troublemakers are removed.' },
  { icon: MessageSquare, title: 'In-app chat', body: 'Agree pickup points and timings in the app before you travel. No need to share your personal number.' },
  { icon: Flag, title: 'One-tap reporting', body: 'Every ride and profile has a report button. Our team reviews every complaint.' },
  { icon: Lock, title: 'Limited personal data', body: 'We only show your first name and avatar to co-travellers. Contact details stay private.' },
  { icon: ShieldCheck, title: 'People only', body: 'YATRIO never carries parcels or goods. If someone offers a parcel ride, report it.' },
]

export default function Safety() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-display text-3xl font-bold text-teal-900 sm:text-4xl">Safety</h1>
      <p className="mt-2 max-w-2xl text-ink-600">Sharing a ride should feel as safe as sharing it with a friend. These are the safeguards behind every YATRIO trip.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {pillars.map((p) => (
          <div key={p.title} className="rounded-2xl border border-ink-900/10 bg-white p-5 shadow-sm">
            <p.icon size={22} className="text-teal-900" aria-hidden="true" />
            <h2 className="mt-3 font-display text-base font-semibold">{p.title}</h2>
            <p className="mt-1 text-sm text-ink-600">{p.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-2xl bg-marigold-100 p-6">
        <h2 className="font-display text-xl font-bold">Safety tips for every trip</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink-600">
          <li>Check the driver's rating and reviews before booking.</li>
          <li>Share your trip details with family or friends.</li>
          <li>Meet at a public, well-lit pickup point.</li>
          <li>Trust your instincts. Cancel and report if something feels wrong.</li>
        </ul>
        <Link to="/help" className="mt-4 inline-block text-sm font-semibold text-teal-900 hover:underline">More questions? Visit Help</Link>
      </div>
    </div>
  )
}
