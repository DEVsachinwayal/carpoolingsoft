import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import DataTable from '../../components/DataTable'
import { Badge, Button, Spinner, PageHeading } from '../../components/ui'
import { getComplaints, resolveComplaint } from '../../services/rideService'
import { useToast } from '../../context/ToastContext'
import { formatDate } from '../../utils/format'

const COLUMNS = [
  { key: 'subject', label: 'Report' },
  { key: 'reportedBy', label: 'Reported by' },
  { key: 'againstName', label: 'Against' },
  { key: 'rideId', label: 'Ride' },
  { key: 'status', label: 'Status' },
  { key: 'actions', label: 'Action' },
]

export default function AdminComplaints() {
  const toast = useToast()
  const [complaints, setComplaints] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const refresh = () => getComplaints().then((list) => setComplaints(list))

  useEffect(() => {
    let alive = true
    getComplaints().then((list) => alive && setComplaints(list))
    return () => { alive = false }
  }, [])

  const toggleStatus = async (c) => {
    const next = c.status === 'resolved' ? 'open' : 'resolved'
    setBusyId(c.id)
    try {
      await resolveComplaint(c.id, next)
      toast(`Complaint marked ${next}.`)
      await refresh()
    } finally {
      setBusyId(null)
    }
  }

  if (!complaints) return <Spinner label="Loading complaints" />

  return (
    <div>
      <PageHeading
        title="Complaints"
        subtitle="Review ride safety reports and member complaints."
      />

      <DataTable
        columns={COLUMNS}
        rows={complaints}
        renderCell={(row, key) => {
          if (key === 'subject') {
            return (
              <div className="max-w-xs">
                <p className="font-semibold text-ink-900">{row.subject}</p>
                <p className="mt-0.5 text-xs text-ink-600">{row.message}</p>
                <p className="mt-0.5 text-[11px] text-ink-400">{formatDate(row.createdAt)}</p>
              </div>
            )
          }
          if (key === 'reportedBy') return row.reportedBy
          if (key === 'againstName') return row.againstName
          if (key === 'rideId') {
            return (
              <Link to={`/rides/${row.rideId}`} className="text-xs font-semibold text-teal-900 hover:underline">
                {row.rideId}
              </Link>
            )
          }
          if (key === 'status') return <Badge tone={row.status === 'resolved' ? 'green' : 'red'}>{row.status}</Badge>
          if (key === 'actions') {
            return (
              <Button
                variant={row.status === 'resolved' ? 'outline' : 'secondary'}
                className="px-3 py-1.5 text-xs"
                loading={busyId === row.id}
                onClick={() => toggleStatus(row)}
              >
                {row.status === 'resolved' ? 'Reopen' : 'Resolve'}
              </Button>
            )
          }
          return null
        }}
      />
    </div>
  )
}
