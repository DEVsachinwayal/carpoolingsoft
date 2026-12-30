import { Link } from 'react-router-dom'
import { MapPinOff } from 'lucide-react'
import { Button } from '../../components/ui'

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center py-20 text-center">
      <MapPinOff size={44} className="text-teal-900" aria-hidden="true" />
      <h1 className="mt-4 font-display text-3xl font-bold text-teal-900">404. Route not found.</h1>
      <p className="mt-2 text-sm text-ink-600">This road does not exist on the MULUKH map. Let's get you back on track.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/"><Button variant="secondary">Go home</Button></Link>
        <Link to="/search"><Button>Find a ride</Button></Link>
      </div>
    </div>
  )
}
