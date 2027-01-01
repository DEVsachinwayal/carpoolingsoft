import { useState, useEffect, useCallback } from 'react'
import { Car, Bike, Plus, Trash2, ShieldCheck, FileText, Upload } from 'lucide-react'
import Img from '../../components/Img'
import { Button, Input, Card, Badge, Alert, Spinner, EmptyState, PageHeading } from '../../components/ui'
import { getMyVehicles, addVehicle, removeVehicle, getMyDocuments, uploadDocument } from '../../services/rideService'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

const EMPTY_FORM = { name: '', number: '', type: 'car', seats: 4, color: '' }

const DOC_TYPES = [
  { key: 'licence', title: 'Driving licence', placeholder: 'MH1220190001234', desc: 'Required before offering car or bike rides.' },
  { key: 'rc', title: 'Registration certificate (RC)', placeholder: 'MH12AB3456', desc: 'Confirms vehicle ownership and class.' },
  { key: 'insurance', title: 'Vehicle insurance', placeholder: 'INS/2025/90901', desc: 'Valid third-party or comprehensive cover.' },
]

export default function Vehicles() {
  const { user } = useAuth()
  const toast = useToast()
  const [vehicles, setVehicles] = useState(null)
  const [docs, setDocs] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [fields, setFields] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [removingId, setRemovingId] = useState(null)
  const [docInputs, setDocInputs] = useState({})
  const [docSaving, setDocSaving] = useState(null)

  const refresh = useCallback(async () => {
    const [vList, dList] = await Promise.all([getMyVehicles(user.id), getMyDocuments(user.id)])
    setVehicles(vList)
    setDocs(dList)
  }, [user.id])

  useEffect(() => {
    refresh()
  }, [refresh])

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

  const submitDoc = async (type) => {
    setDocSaving(type)
    try {
      await uploadDocument(user.id, type, docInputs[type] || '')
      toast('Document submitted for verification.')
      setDocInputs((prev) => ({ ...prev, [type]: '' }))
      await refresh()
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setDocSaving(null)
    }
  }

  if (!vehicles || !docs) return <Spinner label="Loading vehicles & documents" />

  return (
    <div className="space-y-8">
      {/* Vehicles Section */}
      <section>
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <PageHeading
            title="Vehicles & documents"
            subtitle="Add your car or bike details, registration number, and verification documents."
          />
          <Button onClick={() => setShowForm((s) => !s)}>
            <Plus size={15} /> {showForm ? 'Close form' : 'Add vehicle'}
          </Button>
        </div>

        {showForm && (
          <Card className="mb-6 p-6">
            <h2 className="font-display text-lg font-bold text-ink-900">Add a car or bike</h2>
            <p className="mt-1 text-xs text-ink-600">Select vehicle type and enter registration details. New vehicles require approval before offering rides.</p>
            <form onSubmit={handleAdd} className="mt-4 space-y-4" noValidate>
              {error && <Alert tone="error">{error}</Alert>}

              <div className="flex gap-2">
                {[
                  { id: 'car', label: 'Car', icon: Car },
                  { id: 'bike', label: 'Bike / Scooter', icon: Bike },
                ].map((opt) => {
                  const Icon = opt.icon
                  const active = form.type === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, type: opt.id, seats: opt.id === 'bike' ? 1 : 4 }))}
                      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                        active ? 'border-teal-900 bg-teal-900 text-white' : 'border-ink-900/15 bg-cream text-ink-900'
                      }`}
                    >
                      <Icon size={15} /> {opt.label}
                    </button>
                  )
                })}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Vehicle name / model" name="name" placeholder={form.type === 'bike' ? 'Royal Enfield Classic 350' : 'Honda City'} value={form.name} onChange={set('name')} error={fields.name} />
                <Input label="Registration plate" name="number" placeholder="MH 12 AB 1234" value={form.number} onChange={set('number')} error={fields.number} />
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
                  hint={form.type === 'bike' ? 'Fixed at 1 pillion seat for bikes.' : undefined}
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
            body="Add your car or bike details so you can offer rides after verification."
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
                      <Badge tone={isBike ? 'orange' : 'teal'}>
                        {isBike ? <Bike size={12} /> : <Car size={12} />}
                        {isBike ? 'Bike' : 'Car'}
                      </Badge>
                      <Badge tone={v.approved ? 'green' : 'gold'}>
                        {v.approved ? 'Approved' : 'Pending approval'}
                      </Badge>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold text-ink-900">{v.name}</h3>
                    <p className="text-sm text-ink-600">
                      <span className="font-mono font-medium text-ink-900">{v.number}</span> · {v.seats} seat{v.seats > 1 ? 's' : ''}{v.color ? ` · ${v.color}` : ''}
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
      </section>

      {/* Document Verification Section */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck size={20} className="text-teal-900" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-ink-900">Document verification</h2>
        </div>
        <p className="text-sm text-ink-600">
          Keep your driving licence, RC, and insurance numbers up to date so admins can verify your vehicles quickly.
        </p>

        <div className="space-y-3">
          {DOC_TYPES.map((dt) => {
            const existing = docs.find((d) => d.type === dt.key)
            const tone = existing?.status === 'verified' ? 'green' : existing?.status === 'rejected' ? 'red' : existing ? 'gold' : 'gray'
            return (
              <Card key={dt.key} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-900">
                      <FileText size={18} aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-display text-sm font-bold text-ink-900">{dt.title}</h3>
                      <p className="text-xs text-ink-600">{dt.desc}</p>
                      {existing && (
                        <p className="mt-1 text-xs font-medium text-ink-900">
                          Submitted: <span className="font-mono">{existing.number}</span>
                        </p>
                      )}
                    </div>
                  </div>
                  <Badge tone={tone}>{existing ? existing.status : 'Not uploaded'}</Badge>
                </div>

                {existing?.status === 'rejected' && existing.reason && (
                  <div className="mt-3"><Alert tone="error">{existing.reason}</Alert></div>
                )}

                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
                  <Input
                    className="flex-1"
                    label={existing ? 'Update document number' : 'Document number'}
                    placeholder={dt.placeholder}
                    value={docInputs[dt.key] || ''}
                    onChange={(e) => setDocInputs((prev) => ({ ...prev, [dt.key]: e.target.value }))}
                  />
                  <Button
                    variant="secondary"
                    loading={docSaving === dt.key}
                    onClick={() => submitDoc(dt.key)}
                  >
                    <Upload size={14} /> {existing ? 'Re-submit' : 'Submit'}
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      </section>
    </div>
  )
}
