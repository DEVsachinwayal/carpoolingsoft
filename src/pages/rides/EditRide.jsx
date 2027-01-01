import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react'
import LocationInput from '../../components/LocationInput'
import { Button, Input, Textarea, Card, Alert, Badge, Spinner, EmptyState, PageHeading } from '../../components/ui'
import { getRide, updateRide, cancelRide, completeRide } from '../../services/rideService'
import { useAuth } from '../../context/AuthContext'
import { useRegion } from '../../context/RegionContext'
import { useToast } from '../../context/ToastContext'
import { AMENITIES } from '../../data/constants'

export default function EditRide() {
  const { id } = useParams()
  const { user } = useAuth()
  const { selectedCountry } = useRegion()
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
          fromMeta: r.fromMeta || null,
          toMeta: r.toMeta || null,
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
        action={<Link to="/dashboard/rides"><Button>Back to my rides</Button></Link>}
      />
    )
  }

  const isClosed = ['cancelled', 'completed'].includes(ride.status)
  const isBike = ride.kind === 'bikepool'
  const scope = ride.countryCode || selectedCountry?.code || 'ALL'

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
        countryCode: form.fromMeta?.countryCode || ride.countryCode || 'IN',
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
        subtitle={`${ride.from} → ${ride.to} · ${ride.seatsBooked} seat(s) confirmed`}
        back={<Link to="/dashboard/rides" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-teal-900 hover:underline"><ArrowLeft size={15} /> Back to my rides</Link>}
      />

      {isClosed && (
        <div className="mb-4">
          <Alert tone="warn">This ride is {ride.status}.</Alert>
        </div>
      )}

      <Card className="p-6">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge tone={isBike ? 'orange' : 'teal'}>{isBike ? 'Bikepool' : 'Carpool'}</Badge>
          <Badge tone={ride.status === 'cancelled' ? 'red' : ride.status === 'completed' ? 'gray' : 'green'}>
            {ride.status || 'active'}
          </Badge>
        </div>

        <form onSubmit={submit} className="space-y-4">
          {error && <Alert tone="error">{error}</Alert>}

          <div className="grid gap-4 sm:grid-cols-2">
            <LocationInput
              id="edit-from"
              label="From"
              value={form.from}
              onChange={(val) => setForm((prev) => ({ ...prev, from: val }))}
              onSelect={(place) => setForm((prev) => ({ ...prev, fromMeta: place }))}
              countryCode={scope}
              placeholder="City, town or district"
            />
            <LocationInput
              id="edit-to"
              label="To"
              value={form.to}
              onChange={(val) => setForm((prev) => ({ ...prev, to: val }))}
              onSelect={(place) => setForm((prev) => ({ ...prev, toMeta: place }))}
              countryCode={scope}
              placeholder="City, town or district"
              iconColor="text-orange-500"
            />
            <LocationInput
              id="edit-pickup"
              label="Pickup point"
              value={form.fromPoint}
              onChange={(val) => setForm((prev) => ({ ...prev, fromPoint: val }))}
              countryCode={scope}
              placeholder="Pickup landmark"
            />
            <LocationInput
              id="edit-drop"
              label="Drop point"
              value={form.toPoint}
              onChange={(val) => setForm((prev) => ({ ...prev, toPoint: val }))}
              countryCode={scope}
              placeholder="Drop landmark"
              iconColor="text-orange-500"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Date" type="date" value={form.date} onChange={set('date')} disabled={isClosed} />
            <Input label="Time" type="time" value={form.time} onChange={set('time')} disabled={isClosed} />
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
            />
            <Input label="Price per seat" type="number" min="1" value={form.pricePerSeat} onChange={set('pricePerSeat')} disabled={isClosed} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Distance (km)" type="number" min="1" value={form.distanceKm} onChange={set('distanceKm')} disabled={isClosed} />
            <Input label="Duration (mins)" type="number" min="10" value={form.durationMins} onChange={set('durationMins')} disabled={isClosed} />
          </div>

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
