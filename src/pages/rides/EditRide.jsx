import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react'
import { Button, Input, Textarea, Card, Alert, Badge, Spinner, EmptyState, PageHeading } from '../../components/ui'
import { getRide, updateRide, cancelRide, completeRide } from '../../services/rideService'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { CITIES, AMENITIES } from '../../data/constants'

export default function EditRide() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [ride, setRide] = useState(undefined)
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [acting, setActing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    getRide(id).then((r) => {
      if (!alive) return
      setRide(r)
      if (r) {
        setForm({
          from: r.from,
          to: r.to,
          fromPoint: r.fromPoint || '',
          toPoint: r.toPoint || '',
          date: r.date,
          time: r.time,
          seatsTotal: r.seatsTotal,
          pricePerSeat: r.pricePerSeat,
          distanceKm: r.distanceKm,
          durationMins: r.durationMins,
          amenities: r.amenities || [],
          note: r.note || '',
        })
      }
    })
    return () => { alive = false }
  }, [id])

  if (ride === undefined) return <Spinner label="Loading ride" />
  if (!ride || ride.driverId !== user.id) {
    return (
      <EmptyState
        title="Ride not found"
        body="You can only edit rides that you published."
        action={<Link to="/dashboard/rides"><Button>Back to published rides</Button></Link>}
      />
    )
  }

  const isClosed = ['cancelled', 'completed'].includes(ride.status)
  const isBike = ride.kind === 'bikepool'

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const toggleAmenity = (amenity) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await updateRide(id, user.id, {
        ...form,
        seatsTotal: isBike ? 1 : Number(form.seatsTotal),
        pricePerSeat: Number(form.pricePerSeat),
        distanceKm: Number(form.distanceKm),
        durationMins: Number(form.durationMins),
      })
      toast('Ride updated.')
      navigate('/dashboard/rides')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = async () => {
    setActing(true)
    try {
      await cancelRide(id, user.id)
      toast('Ride cancelled.')
      navigate('/dashboard/rides')
    } catch (err) {
      setError(err.message)
    } finally {
      setActing(false)
    }
  }

  const handleComplete = async () => {
    setActing(true)
    try {
      await completeRide(id, user.id)
      toast('Ride marked as completed.')
      navigate('/dashboard/rides')
    } catch (err) {
      setError(err.message)
    } finally {
      setActing(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeading
        title="Edit ride"
        subtitle={`${ride.from} to ${ride.to} · ${ride.seatsBooked} seat(s) already booked`}
        back={<Link to="/dashboard/rides" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-teal-900 hover:underline"><ArrowLeft size={15} /> Back to published rides</Link>}
      />

      {isClosed && (
        <div className="mb-4">
          <Alert tone="warn">This ride is {ride.status}. You can review its details below, or return to your dashboard.</Alert>
        </div>
      )}

      <Card className="p-6">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge tone={isBike ? 'gold' : 'teal'}>{isBike ? 'Bikepool' : 'Carpool'}</Badge>
          <Badge tone={ride.status === 'cancelled' ? 'red' : ride.status === 'completed' ? 'gray' : 'green'}>
            {ride.status || 'active'}
          </Badge>
        </div>

        <form onSubmit={submit} className="space-y-4">
          {error && <Alert tone="error">{error}</Alert>}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="From city" list="mulukh-cities-edit" value={form.from} onChange={set('from')} disabled={isClosed} />
            <Input label="To city" list="mulukh-cities-edit" value={form.to} onChange={set('to')} disabled={isClosed} />
            <Input label="Pickup point" value={form.fromPoint} onChange={set('fromPoint')} disabled={isClosed} />
            <Input label="Drop point" value={form.toPoint} onChange={set('toPoint')} disabled={isClosed} />
          </div>
          <datalist id="mulukh-cities-edit">
            {CITIES.map((c) => <option key={c} value={c} />)}
          </datalist>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Date" type="date" value={form.date} onChange={set('date')} disabled={isClosed} />
            <Input label="Departure time" type="time" value={form.time} onChange={set('time')} disabled={isClosed} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Total seats"
              type="number"
              min={Math.max(1, ride.seatsBooked)}
              max={isBike ? 1 : 6}
              disabled={isClosed || isBike}
              value={isBike ? 1 : form.seatsTotal}
              onChange={set('seatsTotal')}
              hint={`Minimum ${Math.max(1, ride.seatsBooked)} (${ride.seatsBooked} already booked)`}
            />
            <Input label="Price per seat (₹)" type="number" min="1" value={form.pricePerSeat} onChange={set('pricePerSeat')} disabled={isClosed} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Distance (km)" type="number" min="1" value={form.distanceKm} onChange={set('distanceKm')} disabled={isClosed} />
            <Input label="Duration (mins)" type="number" min="10" value={form.durationMins} onChange={set('durationMins')} disabled={isClosed} />
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-ink-900">Amenities</p>
            <div className="flex flex-wrap gap-2">
              {AMENITIES.map((a) => {
                const active = form.amenities.includes(a)
                return (
                  <button
                    key={a}
                    type="button"
                    disabled={isClosed}
                    onClick={() => toggleAmenity(a)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition disabled:opacity-50 ${
                      active ? 'border-teal-900 bg-teal-900 text-white' : 'border-ink-900/15 bg-white text-ink-600'
                    }`}
                  >
                    {a}
                  </button>
                )
              })}
            </div>
          </div>

          <Textarea label="Ride note" rows={3} value={form.note} onChange={set('note')} disabled={isClosed} />

          {!isClosed && (
            <div className="flex flex-wrap gap-3 pt-2">
              <Button type="submit" loading={saving}>Save changes</Button>
              <Button type="button" variant="secondary" loading={acting} onClick={handleComplete}>
                <CheckCircle2 size={15} /> Mark completed
              </Button>
              <Button type="button" variant="danger" loading={acting} onClick={handleCancel}>
                <XCircle size={15} /> Cancel ride
              </Button>
            </div>
          )}
        </form>
      </Card>
    </div>
  )
}
