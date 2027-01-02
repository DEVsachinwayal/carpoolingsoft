import { useState, useEffect } from 'react'
import { ShieldCheck, FileText, Upload } from 'lucide-react'
import { Button, Input, Card, Badge, Alert, Spinner, PageHeading } from '../../components/ui'
import { getMyDocuments, uploadDocument } from '../../services/rideService'
import { getDocumentStatus, getStatusMeta } from '../../utils/verification'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

const DOC_TYPES = [
  { key: 'licence', title: 'Driving licence', placeholder: 'MH1220190001234', desc: 'Your valid driving licence for carpool or bikepool rides.' },
  { key: 'rc', title: 'Registration certificate (RC)', placeholder: 'MH12AB3456', desc: 'Confirms ownership and vehicle class.' },
  { key: 'insurance', title: 'Vehicle insurance', placeholder: 'INS/2025/90901', desc: 'Valid third-party or comprehensive cover.' },
]

export default function Verification() {
  const { user } = useAuth()
  const toast = useToast()
  const [docs, setDocs] = useState(null)
  const [inputs, setInputs] = useState({})
  const [expiries, setExpiries] = useState({})
  const [savingKey, setSavingKey] = useState(null)
  const [error, setError] = useState('')

  const refresh = () => getMyDocuments(user.id).then((list) => setDocs(list))

  useEffect(() => {
    let alive = true
    getMyDocuments(user.id).then((list) => alive && setDocs(list))
    return () => { alive = false }
  }, [user.id])

  const submitDoc = async (type) => {
    setError('')
    setSavingKey(type)
    try {
      await uploadDocument(user.id, type, inputs[type] || '', expiries[type] || '')
      toast('Document submitted — marked Pending Verification until reviewed.')
      setInputs((prev) => ({ ...prev, [type]: '' }))
      setExpiries((prev) => ({ ...prev, [type]: '' }))
      await refresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingKey(null)
    }
  }

  if (!docs) return <Spinner label="Loading verification status" />

  return (
    <div>
      <PageHeading
        title="Verification"
        subtitle="Track your driving licence, RC, and insurance verification status independently from ride publishing."
      />

      {error && <div className="mb-4"><Alert tone="error">{error}</Alert></div>}

      <div className="mb-6 flex items-center gap-3 rounded-2xl border border-teal-200 bg-teal-50 p-4">
        <ShieldCheck size={24} className="shrink-0 text-teal-900" aria-hidden="true" />
        <p className="text-sm text-teal-900">
          Submitting a document sets its status to <strong>Pending Verification</strong>. Only an admin review marks it <strong>Verified</strong> or <strong>Rejected</strong>. Expired documents block ride publishing until updated.
        </p>
      </div>

      <div className="space-y-4">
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
                    <h2 className="font-display text-base font-bold text-ink-900">{dt.title}</h2>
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
                <div className="mt-3"><Alert tone="error">{status === 'expired' ? 'Expired: ' : 'Rejected: '}{existing.reason}</Alert></div>
              )}

              <div className="mt-4 grid gap-2 sm:grid-cols-[1.4fr_1fr_auto] sm:items-end">
                <Input
                  label={existing ? 'Replace document number' : 'Document number'}
                  placeholder={dt.placeholder}
                  value={inputs[dt.key] || ''}
                  onChange={(e) => setInputs((prev) => ({ ...prev, [dt.key]: e.target.value }))}
                />
                <Input
                  label="Expiry date (optional)"
                  type="date"
                  value={expiries[dt.key] || ''}
                  onChange={(e) => setExpiries((prev) => ({ ...prev, [dt.key]: e.target.value }))}
                />
                <Button
                  variant="secondary"
                  loading={savingKey === dt.key}
                  onClick={() => submitDoc(dt.key)}
                >
                  <Upload size={14} /> {existing ? 'Update' : 'Submit'}
                </Button>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
