import { useState, useEffect } from 'react'
import { Car, Bike, Plus, Trash2 } from 'lucide-react'
import Img from '../../components/Img'
import { Button, Input, Select, Card, Badge, Alert, Spinner, EmptyState, PageHeading } from '../../components/ui'
import { getMyVehicles, addVehicle, removeVehicle } from '../../services/rideService'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

const EMPTY_FORM = { name: '', number: '', type: 'car', seats: 4, color: '' }

export default function Vehicles() {
  const { user } = useAuth()
  const toast = useToast()
  const [vehicles, setVehicles] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [fields, setFields] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [removingId, setRemovingId] = useState(null)

  const refresh = () => getMyVehicles(user.id).then((list) => setVehicles(list))

  useEffect(() => {
    let alive = true
    getMyVehicles(user.id).then((list) => alive && setVehicles(list))
    return () => { alive = false }
  }, [user.id])

  const set = (key) => (e) => {
    const val = e.target.value
    setFields((f) => ({ ...f, [key]: undefined }))
    if (key === 'type') {
      setForm((prev) => ({ ...prev, type: val, seats: val === 'bike' ? 1 : 4 }))
    } else {
      setForm((prev) => ({ ...prev, [key]: val }))
    }
  }

  const handleAdd = async (e) => {
    e.preventDefault()
    setError('')
    setFields({})
    setSaving(true)
    try {
      await addVehicle(user.id, form)
      toast('Vehicle added! Waiting for admin approval.')
      setForm(EMPTY_FORM)
      setShowForm(false)
      await refresh()
    } catch (err) {
      setError(err.message)
      if (err.fields) setFields(err.fields)
    } finally {
      setSaving(false)
    }
  }

  const handleRemove = async (id) => {
    setRemovingId(id)
    try {
      await removeVehicle(user.id, id)
      toast('Vehicle removed.')
      await refresh()
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setRemovingId(null)
    }
  }

  if (!vehicles) return <Spinner label="Loading your vehicles" />

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <PageHeading
          title="My vehicles"
          subtitle="Only admin-approved vehicles can be used to publish rides."
        />
        <Button onClick={() => setShowForm((s) => !s)}>
          <Plus size={15} /> {showForm ? 'Close form' : 'Add vehicle'}
        </Button>
      </div>

      {showForm && (
        <Card className="mb-6 p-6">
          <h2 className="font-display text-lg font-bold text-ink-900">Add a new vehicle</h2>
          <p className="mt-1 text-xs text-ink-600">New vehicles start as pending until an admin approves them.</p>
          <form onSubmit={handleAdd} className="mt-4 space-y-4" noValidate>
            {error && <Alert tone="error">{error}</Alert>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="Type" name="type" value={form.type} onChange={set('type')}>
                <option value="car">Car</option>
                <option value="bike">Bike / Scooter</option>
              </Select>
              <Input label="Vehicle name / model" name="name" placeholder="Honda City" value={form.name} onChange={set('name')} error={fields.name} />
              <Input label="Number plate" name="number" placeholder="MH 12 AB 1234" value={form.number} onChange={set('number')} error={fields.number} />
              <Input
                label="Passenger seats"
                name="seats"
                type="number"
                min="1"
                max={form.type === 'bike' ? 1 : 7}
                disabled={form.type === 'bike'}
                value={form.type === 'bike' ? 1 : form.seats}
                onChange={set('seats')}
                error={fields.seats}
              />
              <Input label="Color (optional)" name="color" placeholder="White" value={form.color} onChange={set('color')} />
            </div>
            <div className="flex gap-2">
              <Button type="submit" loading={saving}>Save vehicle</Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </form>
        </Card>
      )}

      {vehicles.length === 0 ? (
        <EmptyState
          icon={<Car size={32} />}
          title="No vehicles added yet"
          body="Add your car or bike so you can publish rides after approval."
          action={<Button onClick={() => setShowForm(true)}>Add vehicle</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {vehicles.map((v) => {
            const isBike = v.type === 'bike'
            return (
              <Card key={v.id} className="overflow-hidden p-0">
                <Img src={v.photo} alt={v.name} className="h-40 w-full object-cover" />
                <div className="p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={isBike ? 'gold' : 'teal'}>
                      {isBike ? <Bike size={12} /> : <Car size={12} />}
                      {isBike ? 'Bike' : 'Car'}
                    </Badge>
                    <Badge tone={v.approved ? 'green' : 'gold'}>
                      {v.approved ? 'Approved' : 'Pending approval'}
                    </Badge>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-ink-900">{v.name}</h3>
                  <p className="text-sm text-ink-600">
                    {v.number} · {v.seats} seat{v.seats > 1 ? 's' : ''}{v.color ? ` · ${v.color}` : ''}
                  </p>
                  <div className="mt-4 flex justify-end">
                    <Button
                      variant="ghost"
                      className="text-red-600 hover:bg-red-50"
                      loading={removingId === v.id}
                      onClick={() => handleRemove(v.id)}
                    >
                      <Trash2 size={14} /> Remove
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
