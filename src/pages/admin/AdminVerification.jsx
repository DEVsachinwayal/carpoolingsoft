import { useState, useEffect } from 'react'
import DataTable from '../../components/DataTable'
import { Badge, Button, Spinner, PageHeading } from '../../components/ui'
import { getAllDocuments, setDocumentStatus } from '../../services/rideService'
import { useToast } from '../../context/ToastContext'

const COLUMNS = [
  { key: 'userName', label: 'Member' },
  { key: 'type', label: 'Document' },
  { key: 'number', label: 'Number' },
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
      const reason = status === 'rejected' ? 'Please re-upload a clearer document number.' : undefined
      await setDocumentStatus(doc.id, status, reason)
      toast(`Document marked ${status}.`)
      await refresh()
    } finally {
      setBusyId(null)
    }
  }

  if (!docs) return <Spinner label="Loading verification documents" />

  return (
    <div>
      <PageHeading
        title="Verification"
        subtitle="Review driving licences, RC books and insurance documents."
      />

      <DataTable
        columns={COLUMNS}
        rows={docs}
        renderCell={(row, key) => {
          if (key === 'userName') return <span className="font-semibold text-ink-900">{row.userName}</span>
          if (key === 'type') return <span className="uppercase text-xs font-semibold text-teal-900">{row.type}</span>
          if (key === 'number') return <span className="font-mono text-xs">{row.number}</span>
          if (key === 'status') {
            const tone = row.status === 'verified' ? 'green' : row.status === 'rejected' ? 'red' : 'gold'
            return (
              <div>
                <Badge tone={tone}>{row.status}</Badge>
                {row.reason && <p className="mt-1 text-xs text-ink-400">{row.reason}</p>}
              </div>
            )
          }
          if (key === 'actions') {
            return (
              <div className="flex flex-wrap gap-1.5">
                {row.status !== 'verified' && (
                  <Button
                    variant="secondary"
                    className="px-3 py-1.5 text-xs"
                    loading={busyId === row.id}
                    onClick={() => updateStatus(row, 'verified')}
                  >
                    Approve
                  </Button>
                )}
                {row.status !== 'rejected' && (
                  <Button
                    variant="danger"
                    className="px-3 py-1.5 text-xs"
                    loading={busyId === row.id}
                    onClick={() => updateStatus(row, 'rejected')}
                  >
                    Reject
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
