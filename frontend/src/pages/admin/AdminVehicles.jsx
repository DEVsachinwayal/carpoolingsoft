import { useState, useEffect } from 'react'
import DataTable from '../../components/DataTable'
import { Badge, Button, Spinner, PageHeading } from '../../components/ui'
import { getAllVehicles, setVehicleVerification } from '../../services/rideService'
import { getStatusMeta, getVehicleVerificationStatus } from '../../utils/verification'
import { useToast } from '../../context/ToastContext'

const COLUMNS = [
  { key: 'name', label: 'Vehicle' },
  { key: 'ownerName', label: 'Owner' },
  { key: 'type', label: 'Type' },
  { key: 'docs', label: 'RC / Insurance' },
  { key: 'status', label: 'Verification' },
  { key: 'actions', label: 'Actions' },
]

export default function AdminVehicles() {
  const toast = useToast()
  const [vehicles, setVehicles] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const refresh = () => getAllVehicles().then((list) => setVehicles(list))

  useEffect(() => {
    let alive = true
    getAllVehicles().then((list) => alive && setVehicles(list))
    return () => { alive = false }
  }, [])

  const updateStatus = async (v, status) => {
    setBusyId(v.id)
    try {
      let reason = null
      if (status === 'rejected') {
        reason = window.prompt('Enter rejection reason for this vehicle:', 'RC or insurance details could not be verified.')
        if (reason === null) { setBusyId(null); return }
      }
      if (status === 'expired') {
        reason = 'One or more vehicle documents have expired.'
      }
      await setVehicleVerification(v.id, status, reason)
      const meta = getStatusMeta(status)
      toast(`${v.name} marked ${meta.label}.`)
      await refresh()
    } finally {
      setBusyId(null)
    }
  }

  if (!vehicles) return <Spinner label="Loading vehicles" />

  return (
    <div>
      <PageHeading
        title="Vehicle records & verification"
        subtitle="Verify vehicle records independently. Unverified vehicles are not blocked from publishing unless documents are expired."
      />

      <DataTable
        columns={COLUMNS}
        rows={vehicles}
        renderCell={(row, key) => {
          if (key === 'name') {
            return (
              <div>
                <p className="font-semibold text-ink-900">{row.name}</p>
                <p className="text-xs text-ink-400">{row.number} · {row.seats} seat{row.seats > 1 ? 's' : ''}{row.color ? ` · ${row.color}` : ''}</p>
              </div>
            )
          }
          if (key === 'ownerName') return row.ownerName || row.ownerId
          if (key === 'type') return <Badge tone={row.type === 'bike' ? 'orange' : 'teal'}>{row.type}</Badge>
          if (key === 'docs') {
            if (!row.rcNumber && !row.insuranceNumber) {
              return <span className="text-xs text-ink-400">Not Submitted</span>
            }
            return (
              <div className="space-y-0.5 text-xs">
                {row.rcNumber && <p>RC: <span className="font-mono">{row.rcNumber}</span>{row.rcExpiryDate ? ` (${row.rcExpiryDate})` : ''}</p>}
                {row.insuranceNumber && <p>Ins: <span className="font-mono">{row.insuranceNumber}</span>{row.insuranceExpiryDate ? ` (${row.insuranceExpiryDate})` : ''}</p>}
              </div>
            )
          }
          if (key === 'status') {
            const st = getVehicleVerificationStatus(row)
            const meta = getStatusMeta(st)
            return (
              <div>
                <Badge tone={meta.tone}>{meta.label}</Badge>
                {row.verificationReason && <p className="mt-1 text-xs text-ink-400">{row.verificationReason}</p>}
              </div>
            )
          }
          if (key === 'actions') {
            const st = getVehicleVerificationStatus(row)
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
