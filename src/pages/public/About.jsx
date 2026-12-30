import { Users, MapPin, HeartHandshake } from 'lucide-react'
import Img from '../../components/Img'

export default function About() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-display text-3xl font-bold text-teal-900 sm:text-4xl">About MULUKH</h1>
      <p className="mt-3 max-w-2xl text-ink-600">
        Mulukh means "towards" in Marathi. Every day millions of Indians travel the same roads in separate vehicles. MULUKH matches people going the same way so the seats that already exist get used, and the cost of the trip is shared fairly.
      </p>

      <Img src="https://images.unsplash.com/photo-1524492412937-b28074a5d6da?auto=format&fit=crop&w=1200&q=60" alt="India Gate, New Delhi"
        fallbackSrc="https://images.pexels.com/photos/2004357/pexels-photo-2004357.jpeg?auto=compress&cs=tinysrgb&w=1200"
        className="mt-6 h-64 w-full rounded-2xl object-cover sm:h-80" />

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          { icon: Users, title: 'Community first', body: 'Ratings and reviews after every trip keep the community honest and warm.' },
          { icon: MapPin, title: 'Built for India', body: 'Routes, rupee pricing and city coverage designed around how India actually travels.' },
          { icon: HeartHandshake, title: 'Cost, not profit', body: 'Drivers recover fuel and tolls. This is sharing, not a taxi business.' },
        ].map((f) => (
          <div key={f.title} className="rounded-2xl border border-ink-900/10 bg-white p-5 shadow-sm">
            <f.icon size={22} className="text-teal-900" aria-hidden="true" />
            <h2 className="mt-3 font-display text-base font-semibold">{f.title}</h2>
            <p className="mt-1 text-sm text-ink-600">{f.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-2xl border border-dashed border-teal-900/30 bg-teal-50 p-6 text-sm text-teal-900">
        <p><strong>Demo notice:</strong> This is a demonstration build. All rides, users and payments are simulated with mock data, and no real money ever moves.</p>
      </div>
    </div>
  )
}
