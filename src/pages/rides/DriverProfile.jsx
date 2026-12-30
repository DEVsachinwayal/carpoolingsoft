import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, MapPin, Calendar, Star, MessageSquare } from 'lucide-react'
import Img from '../../components/Img'
import RideCard from '../../components/RideCard'
import { Badge, Card, Spinner, EmptyState, Button, Stars } from '../../components/ui'
import { getDriverProfile } from '../../services/rideService'
import { formatDate } from '../../utils/format'

export default function DriverProfile() {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    let alive = true
    getDriverProfile(id).then((d) => {
      if (!alive) return
      if (!d.driver) setNotFound(true)
      else setData(d)
    })
    return () => { alive = false }
  }, [id])

  if (notFound) {
    return <EmptyState title="Driver not found" body="This profile does not exist." action={<Link to="/search"><Button>Back to search</Button></Link>} />
  }
  if (!data) return <Spinner label="Loading profile" />

  const { driver, rides, reviews, vehicles } = data
  const avg = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : null

  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/search" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-teal-900 hover:underline">
        <ArrowLeft size={15} aria-hidden="true" /> Back to search
      </Link>

      <Card className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        <Img src={driver.avatar} alt="" className="h-20 w-20 rounded-full object-cover" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl font-bold text-ink-900">{driver.name}</h1>
          <p className="mt-1 flex flex-wrap items-center justify-center gap-2 text-sm text-ink-600 sm:justify-start">
            <MapPin size={14} aria-hidden="true" /> {driver.city || 'India'}
            <span aria-hidden="true">·</span>
            <Star size={14} className="text-marigold-600" aria-hidden="true" />
            {avg ? `${avg} (${reviews.length} review${reviews.length > 1 ? 's' : ''})` : 'New driver'}
            <span aria-hidden="true">·</span> {driver.trips} trips
          </p>
          {driver.bio && <p className="mt-2 text-sm text-ink-600">{driver.bio}</p>}
        </div>
        {driver.verified && <Badge tone="green">Verified member</Badge>}
      </Card>

      {vehicles.length > 0 && (
        <Card className="mt-4">
          <h2 className="font-display text-base font-semibold">Approved vehicles</h2>
          <div className="mt-3 flex flex-wrap gap-3">
            {vehicles.map((v) => (
              <div key={v.id} className="flex items-center gap-3 rounded-xl border border-ink-900/10 p-3">
                <Img src={v.photo} alt="" className="h-12 w-16 rounded-lg object-cover" />
                <div>
                  <p className="text-sm font-semibold">{v.name}</p>
                  <p className="text-xs text-ink-400">{v.number} · {v.type === 'bike' ? 'Bike' : 'Car'}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <h2 className="mt-6 font-display text-xl font-bold">Upcoming rides by {driver.name.split(' ')[0]}</h2>
      {rides.length === 0 ? (
        <div className="mt-3"><EmptyState title="No upcoming rides" body={`${driver.name.split(' ')[0]} has no live rides right now.`} /></div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {rides.map((r) => <RideCard key={r.id} ride={r} />)}
        </div>
      )}

      <h2 className="mt-6 font-display text-xl font-bold">Reviews</h2>
      {reviews.length === 0 ? (
        <p className="mt-3 text-sm text-ink-400">No reviews yet.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {reviews.map((r) => (
            <li key={r.id} className="rounded-2xl border border-ink-900/10 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold">{r.author}</p>
                <Stars rating={r.rating} />
                <span className="ml-auto text-xs text-ink-400"><Calendar size={12} className="mr-1 inline" aria-hidden="true" />{formatDate(r.date)}</span>
              </div>
              <p className="mt-1 text-sm text-ink-600">{r.text}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
