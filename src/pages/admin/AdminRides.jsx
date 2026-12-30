import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import DataTable from '../../components/DataTable'
import { Badge, Button, Spinner, PageHeading } from '../../components/ui'
import { getAllRides, setRideStatus } from '../../services/rideService'
import { useToast } from '../../context/ToastContext'
import { formatMoney, formatDate, formatTime } from '../../utils/format'

const COLUMNS = [
  { key: 'route', label: 'Route' },
  { key: 'driverName', label: 'Driver' },
  { key: 'when', label: 'Schedule' },
  { key: 'seats', label: 'Seats' },
  { key: 'price', label: 'Price' },
  { key: 'status', label: 'Status' },
  { key: 'actions', label: 'Action' },
]

export default function AdminRides() {
  const toast = useToast()
  const [rides, setRides] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const refresh = () => getAllRides().then((list) => setRides(list))

  useEffect(() => {
    let alive = true
    getAllRides().then((list) => alive && setRides(list))
    return () => { alive = false }
  }, [])

  const handleStatus = async (ride, nextStatus) => {
    setBusyId(ride.id)
    try {
      await setRideStatus(ride.id, nextStatus)
      toast(`Ride marked ${nextStatus}.`)
      await refresh()
    } finally {
      setBusyId(null)
    }
  }

  if (!rides) return <Spinner label="Loading rides" />

  return (
    <div>
      <PageHeading
        title="Rides"
        subtitle={`${rides.length} total rides across MULUKH.`}
      />

      <DataTable
        columns={COLUMNS}
        rows={rides}
        renderCell={(row, key) => {
          if (key === 'route') {
            return (
              <div>
                <Link to={`/rides/${row.id}`} className="font-semibold text-teal-900 hover:underline">
                  {row.from} → {row.to}
                </Link>
                <p className="text-xs text-ink-400">{row.kind === 'bikepool' ? 'Bikepool' : 'Carpool'}</p>
              </div>
            )
          }
          if (key === 'driverName') return row.driverName
          if (key === 'when') return <span className="text-xs">{formatDate(row.date)} · {formatTime(row.time)}</span>
          if (key === 'seats') return `${row.seatsBooked}/${row.seatsTotal}`
          if (key === 'price') return formatMoney(row.pricePerSeat)
          if (key === 'status') {
            const tone = row.status === 'cancelled' ? 'red' : row.status === 'completed' ? 'gray' : 'green'
            return <Badge tone={tone}>{row.status}</Badge>
          }
          if (key === 'actions') {
            return row.status === 'cancelled' ? (
              <Button
                variant="outline"
                className="px-3 py-1.5 text-xs"
                loading={busyId === row.id}
                onClick={() => handleStatus(row, 'active')}
              >
                Restore
              </Button>
            ) : row.status === 'completed' ? (
              <span className="text-xs text-ink-400">Closed</span>
            ) : (
              <Button
                variant="danger"
                className="px-3 py-1.5 text-xs"
                loading={busyId === row.id}
                onClick={() => handleStatus(row, 'cancelled')}
              >
                Cancel
              </Button>
            )
          }
          return null
        }}
      />
    </div>
  )
}
