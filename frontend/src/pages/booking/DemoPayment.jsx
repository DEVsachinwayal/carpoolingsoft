import { useState, useEffect } from 'react'
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Smartphone, CreditCard, Wallet, ShieldCheck } from 'lucide-react'
import { Button, Card, Alert, Spinner, EmptyState, PageHeading } from '../../components/ui'
import { reviewBooking, createBooking } from '../../services/bookingService'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { formatMoney, formatDate, formatTime } from '../../utils/format'

const METHODS = [
  { id: 'upi', label: 'Demo UPI', desc: 'yatrio@upi (simulated)', icon: Smartphone },
  { id: 'card', label: 'Demo Card', desc: '•••• •••• •••• 4242', icon: CreditCard },
  { id: 'wallet', label: 'Demo Wallet', desc: 'Instant simulated refund on cancel', icon: Wallet },
]

export default function DemoPayment() {
  const { rideId } = useParams()
  const [params] = useSearchParams()
  const seats = Math.max(1, Number(params.get('seats') || 1))
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [summary, setSummary] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [method, setMethod] = useState('upi')
  const [simulateFailure, setSimulateFailure] = useState(false)
  const [paying, setPaying] = useState(false)
  const [payError, setPayError] = useState('')

  useEffect(() => {
    let alive = true
    reviewBooking(user.id, rideId, seats)
      .then((res) => alive && setSummary(res))
      .catch((err) => alive && setLoadError(err.message))
    return () => { alive = false }
  }, [user.id, rideId, seats])

  if (loadError) {
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState
          title="Unable to start payment"
          body={loadError}
          action={<Link to={`/rides/${rideId}`}><Button variant="outline">Back to ride</Button></Link>}
        />
      </div>
    )
  }
  if (!summary) return <Spinner label="Preparing demo checkout" />

  const { ride, total } = summary

  const handlePay = async (e) => {
    e.preventDefault()
    setPayError('')
    setPaying(true)
    try {
      const res = await createBooking({
        userId: user.id,
        rideId,
        seats,
        forceFailure: simulateFailure,
      })
      if (!res.success) {
        setPayError(res.message)
        toast(res.message, 'error')
        return
      }
      toast('Booking confirmed!')
      navigate(`/book/${rideId}/confirmation?bookingId=${encodeURIComponent(res.booking.id)}`, {
        state: { booking: res.booking, ride },
      })
    } catch (err) {
      setPayError(err.message)
    } finally {
      setPaying(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeading
        title="Demo payment"
        subtitle="Simulated checkout — no real card, UPI or bank account is charged."
        back={<Link to={`/book/${rideId}/review?seats=${seats}`} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-teal-900 hover:underline"><ArrowLeft size={15} /> Back to review</Link>}
      />

      <div className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
        <Card className="p-6">
          <form onSubmit={handlePay} className="space-y-4">
            <h2 className="font-display text-base font-semibold text-ink-900">Choose a demo payment method</h2>

            {payError && <Alert tone="error">{payError}</Alert>}

            <div className="space-y-2.5">
              {METHODS.map((m) => {
                const Icon = m.icon
                const active = method === m.id
                return (
                  <label
                    key={m.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition ${
                      active ? 'border-teal-900 bg-teal-50/70' : 'border-ink-900/15 bg-white hover:border-teal-700/40'
                    }`}
                  >
                    <input
                      type="radio"
                      name="method"
                      value={m.id}
                      checked={active}
                      onChange={() => setMethod(m.id)}
                      className="accent-teal-900"
                    />
                    <Icon size={18} className="text-teal-900" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-ink-900">{m.label}</p>
                      <p className="text-xs text-ink-600">{m.desc}</p>
                    </div>
                  </label>
                )
              })}
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-marigold-400/50 bg-marigold-100/60 p-3 text-xs text-ink-900">
              <input
                type="checkbox"
                checked={simulateFailure}
                onChange={(e) => setSimulateFailure(e.target.checked)}
                className="mt-0.5 accent-teal-900"
              />
              <span>
                <strong className="block font-semibold">Simulate payment failure</strong>
                Check this to test the failed-payment alert without reserving seats.
              </span>
            </label>

            <Button type="submit" loading={paying} className="w-full py-3">
              Pay {formatMoney(total)} (demo)
            </Button>
          </form>
        </Card>

        <Card className="h-fit">
          <h2 className="font-display text-base font-semibold text-ink-900">Trip summary</h2>
          <p className="mt-3 text-sm font-semibold text-ink-900">{ride.from} → {ride.to}</p>
          <p className="text-xs text-ink-600">{formatDate(ride.date)} · {formatTime(ride.time)}</p>
          <div className="mt-4 space-y-1.5 border-t border-ink-900/10 pt-3 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-600">Seats</span>
              <span className="font-medium">{seats}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-600">Price / seat</span>
              <span className="font-medium">{formatMoney(ride.pricePerSeat)}</span>
            </div>
            <div className="flex justify-between border-t border-ink-900/10 pt-2 font-display font-bold text-teal-900">
              <span>Total</span>
              <span>{formatMoney(total)}</span>
            </div>
          </div>
          <p className="mt-4 flex items-center gap-1.5 text-xs text-ink-400">
            <ShieldCheck size={13} /> Safe demo sandbox
          </p>
        </Card>
      </div>
    </div>
  )
}
