import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { FAQS } from '../../data/constants'

export default function Help() {
  const [open, setOpen] = useState(null)
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-3xl font-bold text-teal-900 sm:text-4xl">Help & FAQs</h1>
      <p className="mt-2 text-ink-600">Quick answers to the questions we hear the most.</p>

      <div className="mt-8 divide-y divide-ink-900/10 rounded-2xl border border-ink-900/10 bg-white shadow-sm">
        {FAQS.map((f, i) => (
          <div key={f.q}>
            <button
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
              onClick={() => setOpen(open === i ? null : i)}
              aria-expanded={open === i}
            >
              <span className="font-medium text-ink-900">{f.q}</span>
              <ChevronDown size={18} className={`shrink-0 text-teal-900 transition-transform ${open === i ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            {open === i && <p className="px-5 pb-4 text-sm text-ink-600">{f.a}</p>}
          </div>
        ))}
      </div>

      <p className="mt-6 text-sm text-ink-600">
        Still stuck? <Link to="/contact" className="font-semibold text-teal-900 hover:underline">Contact our team</Link>.
      </p>
    </div>
  )
}
