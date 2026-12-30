import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, AlertTriangle } from 'lucide-react'
import { Button, Card, Select, Textarea, Alert, Spinner, EmptyState, PageHeading } from '../../components/ui'
import { getMyBookings, cancelBooking } from '../../services/bookingService'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { formatMoney, formatDate, formatTime } from '../../utils/format'

const REASONS = ['Change of plans', 'Booked wrong date or time', 'Found another ride', 'Price mismatch', 'Other']

export default function CancelBooking() {
  const { bookingId } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [booking, setBooking] = useState(undefined)
  const [reason, setReason] = useState(REASONS[0])
  const [note, setNote] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    getMyBookings(user.id).then((list) => {
      if (!alive) return
      setBooking(list.find((b) => b.id === bookingId) || null)
    })
    return () => { alive = false }
  }, [bookingId, user.id])

  if (booking === undefined) return <Spinner label="Loading booking" />
  if (!booking) {
    return (
      <div className="mx-auto max-w-xl">
        <EmptyState
          title="Booking not found"
          body="This booking does not exist in your account."
          action={<Link to="/dashboard"><Button>Back to bookings</Button></Link>}
        />
      </div>
    )
  }

  const alreadyCancelled = booking.status === 'cancelled'

  const handleConfirm = async (e) => {
    e.preventDefault()
    setError('')
    setCancelling(true)
    try {
      await cancelBooking(bookingId, user.id)
      toast('Booking cancelled. Demo payment refunded and seat released.')
      navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setCancelling(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <PageHeading
        title="Cancel booking"
        subtitle={`Booking #${booking.id}`}
        back={<Link to="/dashboard" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-teal-900 hover:underline"><ArrowLeft size={15} /> Back to my bookings</Link>}
      />

      <Card className="p-6">
        {booking.ride && (
          <div className="mb-5 rounded-xl bg-teal-50/70 p-4">
            <p className="font-display text-base font-bold text-ink-900">{booking.ride.from} → {booking.ride.to}</p>
            <p className="mt-1 text-xs text-ink-600">{formatDate(booking.ride.date)} · {formatTime(booking.ride.time)}</p>
            <p className="mt-2 text-sm text-ink-900">
              {booking.seats} seat{booking.seats > 1 ? 's' : ''} · <strong>{formatMoney(booking.total)}</strong>
            </p>
          </div>
        )}

        {alreadyCancelled ? (
          <div className="space-y-4">
            <Alert tone="info">This booking has already been cancelled and refunded to your demo wallet.</Alert>
            <Link to="/dashboard"><Button variant="outline" className="w-full">Back to bookings</Button></Link>
          </div>
        ) : (
          <form onSubmit={handleConfirm} className="space-y-4">
            {error && <Alert tone="error">{error}</Alert>}

            <div className="flex items-start gap-2.5 rounded-xl border border-marigold-400/50 bg-marigold-100/60 p-3 text-xs text-ink-900">
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-marigold-600" />
              <span>Your {booking.seats} seat{booking.seats > 1 ? 's' : ''} will return to the ride immediately and {formatMoney(booking.total)} will be marked refunded in demo mode.</span>
            </div>

            <Select label="Why are you cancelling?" value={reason} onChange={(e) => setReason(e.target.value)}>
              {REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </Select>

            <Textarea
              label="Additional note (optional)"
              rows={3}
              placeholder="Let the driver know anything helpful..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="submit" variant="danger" loading={cancelling} className="flex-1">Confirm cancellation</Button>
              <Link to="/dashboard" className="flex-1"><Button type="button" variant="outline" className="w-full">Keep booking</Button></Link>
            </div>
          </form>
        )}
      </Card>
    </div>
  )
}
