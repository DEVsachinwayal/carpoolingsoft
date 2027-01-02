import { useState, useEffect } from 'react'
import DataTable from '../../components/DataTable'
import { Badge, Button, Spinner, PageHeading } from '../../components/ui'
import { getAllDocuments, setDocumentStatus } from '../../services/rideService'
import { getDocumentStatus, getStatusMeta } from '../../utils/verification'
import { useToast } from '../../context/ToastContext'

const COLUMNS = [
  { key: 'userName', label: 'Member' },
  { key: 'type', label: 'Document' },
  { key: 'number', label: 'Number & expiry' },
  { key: 'status', label: 'Status' },
  { key: 'actions', label: 'Actions' },
]

export default function AdminVerification() {
  const toast = useToast()
  const [docs, setDocs] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const refresh = () => getAllDocuments().then((list) => setDocs(list))

  useEffect(() => {
    let alive = true
    getAllDocuments().then((list) => alive && setDocs(list))
    return () => { alive = false }
  }, [])

  const updateStatus = async (doc, status) => {
    setBusyId(doc.id)
    try {
      let reason = null
      if (status === 'rejected') {
        reason = window.prompt('Enter rejection reason for this document:', 'Please submit a valid, readable document.')
        if (reason === null) { setBusyId(null); return }
      }
      if (status === 'expired') {
        reason = 'Document expiry date has passed.'
      }
      await setDocumentStatus(doc.id, status, reason)
      toast(`Document marked ${getStatusMeta(status).label}.`)
      await refresh()
    } finally {
      setBusyId(null)
    }
  }

  if (!docs) return <Spinner label="Loading verification documents" />

  return (
    <div>
      <PageHeading
        title="Document verification"
        subtitle="Review submitted driving licences, RC books, and insurance records. Approve, reject with a reason, or mark expired."
      />

      <DataTable
        columns={COLUMNS}
        rows={docs}
        renderCell={(row, key) => {
          if (key === 'userName') return <span className="font-semibold text-ink-900">{row.userName}</span>
          if (key === 'type') return <span className="uppercase text-xs font-semibold text-teal-900">{row.type}</span>
          if (key === 'number') {
            return (
              <div>
                <p className="font-mono text-xs">{row.number}</p>
                {row.expiresAt && <p className="text-[11px] text-ink-400">Exp: {row.expiresAt}</p>}
              </div>
            )
          }
          if (key === 'status') {
            const st = getDocumentStatus(row)
            const meta = getStatusMeta(st)
            return (
              <div>
                <Badge tone={meta.tone}>{meta.label}</Badge>
                {row.reason && <p className="mt-1 text-xs text-ink-400">{row.reason}</p>}
              </div>
            )
          }
          if (key === 'actions') {
            const st = getDocumentStatus(row)
            return (
              <div className="flex flex-wrap gap-1.5">
                {st !== 'verified' && (
                  <Button variant="secondary" className="px-2.5 py-1 text-xs" loading={busyId === row.id} onClick={() => updateStatus(row, 'verified')}>
                    Verify
                  </Button>
                )}
                {st !== 'rejected' && (
                  <Button variant="danger" className="px-2.5 py-1 text-xs" loading={busyId === row.id} onClick={() => updateStatus(row, 'rejected')}>
                    Reject
                  </Button>
                )}
                {st !== 'expired' && (
                  <Button variant="outline" className="px-2.5 py-1 text-xs" loading={busyId === row.id} onClick={() => updateStatus(row, 'expired')}>
                    Expired
                  </Button>
                )}
              </div>
            )
          }
          return null
        }}
      />
    </div>
  )
}
