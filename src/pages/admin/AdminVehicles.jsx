import { useState, useEffect } from 'react'
import DataTable from '../../components/DataTable'
import { Badge, Button, Spinner, PageHeading } from '../../components/ui'
import { getAllVehicles, setVehicleApproval } from '../../services/rideService'
import { useToast } from '../../context/ToastContext'

const COLUMNS = [
  { key: 'name', label: 'Vehicle' },
  { key: 'ownerName', label: 'Owner' },
  { key: 'type', label: 'Type' },
  { key: 'seats', label: 'Seats' },
  { key: 'approved', label: 'Status' },
  { key: 'actions', label: 'Action' },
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

  const toggleApproval = async (v) => {
    setBusyId(v.id)
    try {
      await setVehicleApproval(v.id, !v.approved)
      toast(v.approved ? `${v.name} approval revoked.` : `${v.name} approved for rides.`)
      await refresh()
    } finally {
      setBusyId(null)
    }
  }

  if (!vehicles) return <Spinner label="Loading vehicles" />

  return (
    <div>
      <PageHeading
        title="Vehicles"
        subtitle="Approve cars and bikes before owners can publish rides."
      />

      <DataTable
        columns={COLUMNS}
        rows={vehicles}
        renderCell={(row, key) => {
          if (key === 'name') {
            return (
              <div>
                <p className="font-semibold text-ink-900">{row.name}</p>
                <p className="text-xs text-ink-400">{row.number}{row.color ? ` · ${row.color}` : ''}</p>
              </div>
            )
          }
          if (key === 'ownerName') return row.ownerName
          if (key === 'type') return <Badge tone={row.type === 'bike' ? 'gold' : 'teal'}>{row.type}</Badge>
          if (key === 'seats') return row.seats
          if (key === 'approved') return <Badge tone={row.approved ? 'green' : 'gold'}>{row.approved ? 'Approved' : 'Pending'}</Badge>
          if (key === 'actions') {
            return (
              <Button
                variant={row.approved ? 'outline' : 'secondary'}
                className="px-3 py-1.5 text-xs"
                loading={busyId === row.id}
                onClick={() => toggleApproval(row)}
              >
                {row.approved ? 'Revoke' : 'Approve'}
              </Button>
            )
          }
          return null
        }}
      />
    </div>
  )
}
