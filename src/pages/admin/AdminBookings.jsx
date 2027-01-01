import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import DataTable from '../../components/DataTable'
import { Badge, Spinner, PageHeading } from '../../components/ui'
import { getAllBookings } from '../../services/bookingService'
import { getAllUsers } from '../../services/rideService'
import { formatMoney, formatDate } from '../../utils/format'

const STATUS_TONES = {
  pending: 'gold',
  confirmed: 'green',
  rejected: 'red',
  cancelled: 'gray',
  completed: 'teal',
}

const COLUMNS = [
  { key: 'id', label: 'Booking' },
  { key: 'passenger', label: 'Passenger' },
  { key: 'route', label: 'Ride' },
  { key: 'seats', label: 'Seats' },
  { key: 'total', label: 'Cost share' },
  { key: 'status', label: 'Status' },
]

export default function AdminBookings() {
  const [rows, setRows] = useState(null)

  useEffect(() => {
    let alive = true
    Promise.all([getAllBookings(), getAllUsers()]).then(([bookings, users]) => {
      if (!alive) return
      const enriched = bookings.map((b) => ({
        ...b,
        passengerName: users.find((u) => u.id === b.userId)?.name || b.userId,
      }))
      setRows(enriched)
    })
    return () => { alive = false }
  }, [])

  if (!rows) return <Spinner label="Loading bookings" />

  return (
    <div>
      <PageHeading
        title="Bookings"
        subtitle={`${rows.length} booking request${rows.length === 1 ? '' : 's'} across all statuses.`}
      />

      <DataTable
        columns={COLUMNS}
        rows={rows}
        renderCell={(row, key) => {
          if (key === 'id') {
            return (
              <div>
                <p className="font-mono text-xs font-semibold text-ink-900">#{row.id}</p>
                <p className="text-[11px] text-ink-400">{formatDate(row.createdAt)}</p>
              </div>
            )
          }
          if (key === 'passenger') return row.passengerName
          if (key === 'route') {
            return row.ride ? (
              <Link to={`/rides/${row.rideId}`} className="font-medium text-teal-900 hover:underline">
                {row.ride.from} → {row.ride.to}
              </Link>
            ) : (
              <span className="text-ink-400">{row.rideId}</span>
            )
          }
          if (key === 'seats') return row.seats
          if (key === 'total') return <span className="font-semibold">{formatMoney(row.total)}</span>
          if (key === 'status') return <Badge tone={STATUS_TONES[row.status] || 'gray'}>{row.status}</Badge>
          return null
        }}
      />
    </div>
  )
}
