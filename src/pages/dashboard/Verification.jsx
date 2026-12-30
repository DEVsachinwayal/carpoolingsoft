import { useState, useEffect } from 'react'
import { ShieldCheck, FileText, Upload } from 'lucide-react'
import { Button, Input, Card, Badge, Alert, Spinner, PageHeading } from '../../components/ui'
import { getMyDocuments, uploadDocument } from '../../services/rideService'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

const DOC_TYPES = [
  { key: 'licence', title: 'Driving licence', placeholder: 'MH1220190001234', desc: 'Required to publish carpool or bikepool rides.' },
  { key: 'rc', title: 'Registration certificate (RC)', placeholder: 'MH12AB3456', desc: 'Confirms ownership and vehicle class.' },
  { key: 'insurance', title: 'Vehicle insurance', placeholder: 'INS/2025/90901', desc: 'Valid third-party or comprehensive cover.' },
]

export default function Verification() {
  const { user } = useAuth()
  const toast = useToast()
  const [docs, setDocs] = useState(null)
  const [inputs, setInputs] = useState({})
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
      await uploadDocument(user.id, type, inputs[type] || '')
      toast('Document submitted for review.')
      setInputs((prev) => ({ ...prev, [type]: '' }))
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
        subtitle="Submit your licence, RC and insurance numbers for admin verification (simulated)."
      />

      {error && <div className="mb-4"><Alert tone="error">{error}</Alert></div>}

      <div className="mb-6 flex items-center gap-3 rounded-2xl border border-teal-200 bg-teal-50 p-4">
        <ShieldCheck size={24} className="shrink-0 text-teal-900" aria-hidden="true" />
        <p className="text-sm text-teal-900">
          Documents are checked by the MULUKH team in the <strong>Admin → Verification</strong> panel. Demo mode stores document numbers locally only.
        </p>
      </div>

      <div className="space-y-4">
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
                    <h2 className="font-display text-base font-bold text-ink-900">{dt.title}</h2>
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
                <div className="mt-3"><Alert tone="error">Rejected: {existing.reason}</Alert></div>
              )}

              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
                <Input
                  className="flex-1"
                  label={existing ? 'Re-submit document number' : 'Document number'}
                  placeholder={dt.placeholder}
                  value={inputs[dt.key] || ''}
                  onChange={(e) => setInputs((prev) => ({ ...prev, [dt.key]: e.target.value }))}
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
