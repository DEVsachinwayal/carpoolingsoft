import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Car, Bike, Plus, Pencil, Trash2, ShieldCheck, FileText, Upload, CheckCircle2, AlertTriangle } from 'lucide-react'
import Img from '../../components/Img'
import { Button, Input, Card, Badge, Alert, Spinner, EmptyState, PageHeading } from '../../components/ui'
import { getMyVehicles, addVehicle, updateVehicle, removeVehicle, getMyDocuments, uploadDocument } from '../../services/rideService'
import {
  getDocumentStatus,
  getStatusMeta,
  getVehiclePublishEligibility,
  getVehicleVerificationStatus,
} from '../../utils/verification'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

const EMPTY_FORM = {
  name: '',
  number: '',
  type: 'car',
  seats: 4,
  color: '',
  photo: '',
  rcNumber: '',
  rcExpiryDate: '',
  insuranceNumber: '',
  insuranceExpiryDate: '',
}

const DOC_TYPES = [
  { key: 'licence', title: 'Driving licence', placeholder: 'MH1220190001234', desc: 'Your valid driving licence number for car or bike pooling.' },
  { key: 'rc', title: 'Registration certificate (RC)', placeholder: 'MH12AB3456', desc: 'Confirms vehicle ownership and class.' },
  { key: 'insurance', title: 'Vehicle insurance', placeholder: 'INS/2025/90901', desc: 'Valid third-party or comprehensive cover.' },
]

export default function Vehicles() {
  const { user } = useAuth()
  const toast = useToast()
  const [vehicles, setVehicles] = useState(null)
  const [docs, setDocs] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [fields, setFields] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [removingId, setRemovingId] = useState(null)
  const [docInputs, setDocInputs] = useState({})
  const [docExpiry, setDocExpiry] = useState({})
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

  const openNewForm = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setError('')
    setFields({})
    setShowForm(true)
  }

  const openEditForm = (v) => {
    setEditingId(v.id)
    setForm({
      name: v.name || '',
      number: v.number || '',
      type: v.type || 'car',
      seats: v.type === 'bike' ? 1 : (v.seats || 4),
      color: v.color || '',
      photo: v.photo || '',
      rcNumber: v.rcNumber || '',
      rcExpiryDate: v.rcExpiryDate || '',
      insuranceNumber: v.insuranceNumber || '',
      insuranceExpiryDate: v.insuranceExpiryDate || '',
    })
    setError('')
    setFields({})
    setShowForm(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    setFields({})
    setSaving(true)
    try {
      if (editingId) {
        await updateVehicle(user.id, editingId, form)
        toast('Vehicle updated.')
      } else {
        await addVehicle(user.id, form)
        toast('Vehicle registered! You can publish eligible rides right away while verification is reviewed separately.')
      }
      setForm(EMPTY_FORM)
      setEditingId(null)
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
      await uploadDocument(user.id, type, docInputs[type] || '', docExpiry[type] || '')
      toast('Document submitted — status is Pending Verification until reviewed.')
      setDocInputs((prev) => ({ ...prev, [type]: '' }))
      setDocExpiry((prev) => ({ ...prev, [type]: '' }))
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
            subtitle="Manage your car or bike details, RC, insurance, and independent document verification."
          />
          <Button onClick={() => (showForm ? setShowForm(false) : openNewForm())}>
            <Plus size={15} /> {showForm ? 'Close form' : 'Add vehicle'}
          </Button>
        </div>

        <div className="mb-5">
          <Alert tone="info">
            Vehicle verification is independent from ride publishing. You can publish rides as soon as your vehicle is registered and its documents are not expired — submitting documents shows <strong>Pending Verification</strong>, never automatically Verified.
          </Alert>
        </div>

        {showForm && (
          <Card className="mb-6 p-6">
            <h2 className="font-display text-lg font-bold text-ink-900">
              {editingId ? 'Edit vehicle details' : 'Add a car or bike'}
            </h2>
            <p className="mt-1 text-xs text-ink-600">
              Enter your vehicle information and optional RC/insurance details. Bikes are strictly limited to 1 passenger seat.
            </p>
            <form onSubmit={handleSave} className="mt-4 space-y-4" noValidate>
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
                <Input label="Brand & model" name="name" placeholder={form.type === 'bike' ? 'Royal Enfield Classic 350' : 'Maruti Swift Dzire'} value={form.name} onChange={set('name')} error={fields.name} />
                <Input label="Registration number" name="number" placeholder="MH 12 AB 1234" value={form.number} onChange={set('number')} error={fields.number} />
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
                <Input label="Colour (optional)" name="color" placeholder="White" value={form.color} onChange={set('color')} />
                <Input label="Vehicle photo URL (optional)" name="photo" placeholder="https://..." value={form.photo} onChange={set('photo')} className="sm:col-span-2" />
                <Input label="RC number (optional)" name="rcNumber" placeholder="MH12AB1234" value={form.rcNumber} onChange={set('rcNumber')} />
                <Input label="RC expiry date (optional)" name="rcExpiryDate" type="date" value={form.rcExpiryDate} onChange={set('rcExpiryDate')} />
                <Input label="Insurance policy number (optional)" name="insuranceNumber" placeholder="INS/2026/12345" value={form.insuranceNumber} onChange={set('insuranceNumber')} />
                <Input label="Insurance expiry date (optional)" name="insuranceExpiryDate" type="date" value={form.insuranceExpiryDate} onChange={set('insuranceExpiryDate')} />
              </div>
              <div className="flex gap-2">
                <Button type="submit" loading={saving}>{editingId ? 'Save changes' : 'Register vehicle'}</Button>
                <Button type="button" variant="outline" onClick={() => { setShowForm(false); setEditingId(null) }}>Cancel</Button>
              </div>
            </form>
          </Card>
        )}

        {vehicles.length === 0 ? (
          <EmptyState
            icon={<Car size={32} />}
            title="No vehicles added yet"
            body="Register your car or bike to start offering carpool or bikepool rides."
            action={<Button onClick={openNewForm}>Add vehicle</Button>}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {vehicles.map((v) => {
              const isBike = v.type === 'bike'
              const vStatus = getVehicleVerificationStatus(v)
              const vMeta = getStatusMeta(vStatus)
              const eligibility = getVehiclePublishEligibility(v)
              return (
                <Card key={v.id} className="overflow-hidden p-0">
                  <Img src={v.photo} alt={v.name} className="h-40 w-full object-cover" />
                  <div className="p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={isBike ? 'orange' : 'teal'}>
                        {isBike ? <Bike size={12} /> : <Car size={12} />}
                        {isBike ? 'Bike' : 'Car'}
                      </Badge>
                      <Badge tone={vMeta.tone}>{vMeta.label}</Badge>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold text-ink-900">{v.name}</h3>
                    <p className="text-sm text-ink-600">
                      <span className="font-mono font-medium text-ink-900">{v.number}</span> · {v.seats} seat{v.seats > 1 ? 's' : ''}{v.color ? ` · ${v.color}` : ''}
                    </p>

                    {(v.rcNumber || v.insuranceNumber) && (
                      <div className="mt-2 space-y-0.5 text-xs text-ink-600">
                        {v.rcNumber && <p>RC: <span className="font-mono text-ink-900">{v.rcNumber}</span>{v.rcExpiryDate ? ` (exp ${v.rcExpiryDate})` : ''}</p>}
                        {v.insuranceNumber && <p>Insurance: <span className="font-mono text-ink-900">{v.insuranceNumber}</span>{v.insuranceExpiryDate ? ` (exp ${v.insuranceExpiryDate})` : ''}</p>}
                      </div>
                    )}

                    {v.verificationReason && ['rejected', 'expired'].includes(vStatus) && (
                      <p className="mt-2 text-xs font-medium text-red-600">{v.verificationReason}</p>
                    )}

                    <div className={`mt-3 flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium ${
                      eligibility.eligible ? 'bg-teal-50 text-teal-900' : 'bg-red-50 text-red-700'
                    }`}>
                      {eligibility.eligible ? <CheckCircle2 size={14} className="shrink-0" /> : <AlertTriangle size={14} className="shrink-0" />}
                      <span>{eligibility.eligible ? 'Ready to publish rides' : eligibility.reason}</span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                      {eligibility.eligible ? (
                        <Link to="/offer-ride">
                          <Button variant="secondary" className="px-3 py-1.5 text-xs">Offer ride</Button>
                        </Link>
                      ) : <span />}
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" className="px-3 py-1.5 text-xs" onClick={() => openEditForm(v)}>
                          <Pencil size={13} /> Edit
                        </Button>
                        <Button
                          variant="ghost"
                          className="px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                          loading={removingId === v.id}
                          onClick={() => handleRemove(v.id)}
                        >
                          <Trash2 size={13} /> Remove
                        </Button>
                      </div>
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
          Keep your driving licence, RC, and insurance details current. Statuses reflect actual admin review: Not Submitted, Pending Verification, Verified, Rejected, or Expired.
        </p>

        <div className="space-y-3">
          {DOC_TYPES.map((dt) => {
            const existing = docs.find((d) => d.type === dt.key)
            const status = getDocumentStatus(existing)
            const meta = getStatusMeta(status)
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
                          {existing.expiresAt && <span className="ml-2 text-ink-600">· Exp: {existing.expiresAt}</span>}
                        </p>
                      )}
                    </div>
                  </div>
                  <Badge tone={meta.tone}>{meta.label}</Badge>
                </div>

                {['rejected', 'expired'].includes(status) && existing?.reason && (
                  <div className="mt-3"><Alert tone="error">{existing.reason}</Alert></div>
                )}

                <div className="mt-4 grid gap-2 sm:grid-cols-[1.4fr_1fr_auto] sm:items-end">
                  <Input
                    label={existing ? 'Update document number' : 'Document number'}
                    placeholder={dt.placeholder}
                    value={docInputs[dt.key] || ''}
                    onChange={(e) => setDocInputs((prev) => ({ ...prev, [dt.key]: e.target.value }))}
                  />
                  <Input
                    label="Expiry date (optional)"
                    type="date"
                    value={docExpiry[dt.key] || ''}
                    onChange={(e) => setDocExpiry((prev) => ({ ...prev, [dt.key]: e.target.value }))}
                  />
                  <Button
                    variant="secondary"
                    loading={docSaving === dt.key}
                    onClick={() => submitDoc(dt.key)}
                  >
                    <Upload size={14} /> {existing ? 'Replace' : 'Submit'}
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
