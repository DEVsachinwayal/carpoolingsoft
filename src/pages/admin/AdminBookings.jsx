import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import DataTable from '../../components/DataTable'
import { Badge, Spinner, PageHeading } from '../../components/ui'
import { getAllBookings } from '../../services/bookingService'
import { getAllUsers } from '../../services/rideService'
import { formatMoney, formatDate } from '../../utils/format'

const COLUMNS = [
  { key: 'id', label: 'Booking' },
  { key: 'passenger', label: 'Passenger' },
  { key: 'route', label: 'Ride' },
  { key: 'seats', label: 'Seats' },
  { key: 'total', label: 'Amount' },
  { key: 'status', label: 'Booking status' },
  { key: 'paymentStatus', label: 'Payment' },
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
        subtitle={`${rows.length} passenger booking${rows.length === 1 ? '' : 's'} recorded.`}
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
          if (key === 'status') return <Badge tone={row.status === 'confirmed' ? 'green' : 'gray'}>{row.status}</Badge>
          if (key === 'paymentStatus') return <Badge tone={row.paymentStatus === 'refunded' ? 'gold' : 'teal'}>{row.paymentStatus}</Badge>
          return null
        }}
      />
    </div>
  )
}
