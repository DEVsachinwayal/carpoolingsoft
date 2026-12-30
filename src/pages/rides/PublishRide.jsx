import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Car, Bike, ShieldAlert, Sparkles } from 'lucide-react'
import { Button, Input, Select, Textarea, Card, Alert, Badge, Spinner, EmptyState, PageHeading } from '../../components/ui'
import { getMyVehicles, publishRide } from '../../services/rideService'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { CITIES, AMENITIES } from '../../data/constants'
import { formatMoney } from '../../utils/format'

const tomorrow = () => {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d.toISOString().slice(0, 10)
}

export default function PublishRide() {
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [vehicles, setVehicles] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [fields, setFields] = useState({})
  const [form, setForm] = useState({
    vehicleId: '',
    from: '',
    to: '',
    fromPoint: '',
    toPoint: '',
    date: tomorrow(),
    time: '08:00',
    seatsTotal: 3,
    pricePerSeat: 400,
    distanceKm: 150,
    durationMins: 210,
    amenities: ['AC'],
    note: '',
  })

  useEffect(() => {
    let alive = true
    getMyVehicles(user.id).then((list) => {
      if (!alive) return
      setVehicles(list)
      const firstApproved = list.find((v) => v.approved)
      if (firstApproved) {
        setForm((f) => ({
          ...f,
          vehicleId: firstApproved.id,
          seatsTotal: firstApproved.type === 'bike' ? 1 : Math.min(3, firstApproved.seats),
          amenities: firstApproved.type === 'bike' ? [] : ['AC'],
        }))
      }
    })
    return () => { alive = false }
  }, [user.id])

  if (!vehicles) return <Spinner label="Loading your vehicles" />

  const approvedVehicles = vehicles.filter((v) => v.approved)
  const selectedVehicle = approvedVehicles.find((v) => v.id === form.vehicleId)
  const isBike = selectedVehicle?.type === 'bike'

  const set = (key) => (e) => {
    const val = e.target.value
    setFields((f) => ({ ...f, [key]: undefined }))
    setForm((prev) => ({ ...prev, [key]: val }))
  }

  const handleVehicleChange = (e) => {
    const id = e.target.value
    const v = approvedVehicles.find((x) => x.id === id)
    setFields((f) => ({ ...f, vehicleId: undefined }))
    setForm((prev) => ({
      ...prev,
      vehicleId: id,
      seatsTotal: v?.type === 'bike' ? 1 : (v?.seats || 4),
      amenities: v?.type === 'bike' ? prev.amenities.filter((a) => a !== 'AC' && a !== 'Music') : prev.amenities,
    }))
  }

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
    setFields({})
    setSaving(true)
    try {
      const ride = await publishRide(form, user.id)
      toast('Ride published successfully!')
      navigate(`/rides/${ride.id}`)
    } catch (err) {
      setError(err.message)
      if (err.fields) setFields(err.fields)
    } finally {
      setSaving(false)
    }
  }

  if (approvedVehicles.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeading
          title="Publish a ride"
          subtitle="Share your journey and split fuel costs."
          back={<Link to="/dashboard/rides" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-teal-900 hover:underline"><ArrowLeft size={15} /> Back to published rides</Link>}
        />
        <EmptyState
          icon={<ShieldAlert size={36} />}
          title="No approved vehicle yet"
          body="You need at least one admin-approved vehicle before you can publish a ride. Add a vehicle or check pending approvals in your dashboard."
          action={<Link to="/dashboard/vehicles"><Button>Manage vehicles</Button></Link>}
        />
      </div>
    )
  }

  const maxCostRecovery = (Number(form.seatsTotal) || 0) * (Number(form.pricePerSeat) || 0)

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeading
        title="Publish a ride"
        subtitle="Set your route, timing and fair per-seat contribution. Publishing is free."
        back={<Link to="/dashboard/rides" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-teal-900 hover:underline"><ArrowLeft size={15} /> Back to published rides</Link>}
      />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-6">
          <form onSubmit={submit} className="space-y-5" noValidate>
            {error && <Alert tone="error">{error}</Alert>}

            <Select label="Approved vehicle" name="vehicleId" value={form.vehicleId} onChange={handleVehicleChange} error={fields.vehicleId}>
              {approvedVehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.number}) — {v.type === 'bike' ? 'Bike · 1 seat' : `Car · ${v.seats} seats`}
                </option>
              ))}
            </Select>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="From city" name="from" list="mulukh-cities" placeholder="Pune" value={form.from} onChange={set('from')} error={fields.from} />
              <Input label="To city" name="to" list="mulukh-cities" placeholder="Mumbai" value={form.to} onChange={set('to')} error={fields.to} />
              <Input label="Pickup point" name="fromPoint" placeholder="Wakad Bridge, Pune" value={form.fromPoint} onChange={set('fromPoint')} />
              <Input label="Drop point" name="toPoint" placeholder="Bandra East, Mumbai" value={form.toPoint} onChange={set('toPoint')} />
            </div>
            <datalist id="mulukh-cities">
              {CITIES.map((c) => <option key={c} value={c} />)}
            </datalist>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Date" name="date" type="date" value={form.date} onChange={set('date')} error={fields.date} />
              <Input label="Departure time" name="time" type="time" value={form.time} onChange={set('time')} error={fields.time} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label={isBike ? 'Passenger seats (fixed for bikes)' : 'Available seats'}
                name="seatsTotal"
                type="number"
                min="1"
                max={isBike ? 1 : selectedVehicle?.seats || 6}
                disabled={isBike}
                value={isBike ? 1 : form.seatsTotal}
                onChange={set('seatsTotal')}
                error={fields.seatsTotal}
                hint={isBike ? 'Bikepool allows 1 pillion rider only.' : `Vehicle capacity: ${selectedVehicle?.seats || 4} seats`}
              />
              <Input
                label="Contribution per seat (₹)"
                name="pricePerSeat"
                type="number"
                min="1"
                value={form.pricePerSeat}
                onChange={set('pricePerSeat')}
                error={fields.pricePerSeat}
                hint="Keep it fair to cover fuel and tolls."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Distance (km)" name="distanceKm" type="number" min="1" value={form.distanceKm} onChange={set('distanceKm')} />
              <Input label="Estimated duration (mins)" name="durationMins" type="number" min="10" value={form.durationMins} onChange={set('durationMins')} />
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-ink-900">Amenities & preferences</p>
              <div className="flex flex-wrap gap-2">
                {AMENITIES.map((a) => {
                  const active = form.amenities.includes(a)
                  return (
                    <button
                      key={a}
                      type="button"
                      onClick={() => toggleAmenity(a)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                        active ? 'border-teal-900 bg-teal-900 text-white' : 'border-ink-900/15 bg-white text-ink-600 hover:border-teal-700'
                      }`}
                    >
                      {a}
                    </button>
                  )
                })}
              </div>
            </div>

            <Textarea
              label="Note for co-travellers"
              name="note"
              rows={3}
              placeholder="Share pickup landmarks, luggage space or planned tea breaks..."
              value={form.note}
              onChange={set('note')}
            />

            <Button type="submit" loading={saving} className="w-full py-3">
              Publish ride
            </Button>
          </form>
        </Card>

        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card>
            <div className="flex items-center gap-2">
              <Badge tone={isBike ? 'gold' : 'teal'}>
                {isBike ? <Bike size={12} /> : <Car size={12} />}
                {isBike ? 'Bikepool' : 'Carpool'}
              </Badge>
              {selectedVehicle && <span className="text-xs text-ink-400">{selectedVehicle.name}</span>}
            </div>

            <h2 className="mt-4 font-display text-lg font-bold text-ink-900">
              {form.from || 'Start city'} → {form.to || 'Destination'}
            </h2>
            <p className="mt-1 text-xs text-ink-600">
              {form.date || 'Pick date'} · {form.time || 'Pick time'} · {form.distanceKm || 0} km
            </p>

            <div className="mt-4 rounded-xl bg-teal-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-900/70">Max cost share if full</p>
              <p className="mt-1 font-display text-2xl font-bold text-teal-900">{formatMoney(maxCostRecovery)}</p>
              <p className="mt-1 text-xs text-ink-600">
                {isBike ? 1 : form.seatsTotal || 0} seat(s) × {formatMoney(form.pricePerSeat || 0)}
              </p>
            </div>
          </Card>

          <Alert tone="info">
            <p className="flex items-center gap-1.5 font-semibold"><Sparkles size={14} /> MULUKH rules</p>
            <p className="mt-1 text-xs">People only — never parcels or commercial goods. Keep your per-seat contribution non-profit to cover fuel and tolls.</p>
          </Alert>
        </div>
      </div>
    </div>
  )
}
