import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Car, Bike, PlusCircle, Edit3, CheckCircle2, XCircle, Calendar } from 'lucide-react'
import { Button, Card, Badge, Spinner, EmptyState } from '../../components/ui'
import { getMyPublishedRides, cancelRide, completeRide } from '../../services/rideService'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { formatMoney, formatDate, formatTime } from '../../utils/format'

export default function PublishedRides() {
  const { user } = useAuth()
  const toast = useToast()
  const [rides, setRides] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const load = () => getMyPublishedRides(user.id).then((list) => setRides(list))

  useEffect(() => {
    let alive = true
    getMyPublishedRides(user.id).then((list) => alive && setRides(list))
    return () => { alive = false }
  }, [user.id])

  const handleAction = async (id, fn, msg) => {
    setBusyId(id)
    try {
      await fn(id, user.id)
      toast(msg)
      await load()
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setBusyId(null)
    }
  }

  if (!rides) return <Spinner label="Loading your published rides" />

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">Published rides</h1>
          <p className="mt-1 text-sm text-ink-600">Manage rides you offer as a driver or rider.</p>
        </div>
        <Link to="/publish"><Button><PlusCircle size={15} /> Publish new ride</Button></Link>
      </div>

      {rides.length === 0 ? (
        <EmptyState
          icon={<Car size={32} />}
          title="You have not published any rides"
          body="Have empty seats on your next trip? Share them and split the fuel cost."
          action={<Link to="/publish"><Button>Publish your first ride</Button></Link>}
        />
      ) : (
        <div className="space-y-4">
          {rides.map((r) => {
            const status = r.status || 'active'
            const isBike = r.kind === 'bikepool'
            const closed = status === 'cancelled' || status === 'completed'
            return (
              <Card key={r.id} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={isBike ? 'gold' : 'teal'}>
                      {isBike ? <Bike size={12} /> : <Car size={12} />}
                      {isBike ? 'Bikepool' : 'Carpool'}
                    </Badge>
                    <Badge tone={status === 'cancelled' ? 'red' : status === 'completed' ? 'gray' : 'green'}>
                      {status}
                    </Badge>
                  </div>

                  <h2 className="mt-2 font-display text-lg font-bold text-ink-900">{r.from} → {r.to}</h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-600">
                    <span className="inline-flex items-center gap-1"><Calendar size={12} /> {formatDate(r.date)} · {formatTime(r.time)}</span>
                    <span>{r.seatsBooked}/{r.seatsTotal} seats booked</span>
                    <span>{formatMoney(r.pricePerSeat)} / seat</span>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link to={`/rides/${r.id}`}>
                    <Button variant="outline" className="px-3 py-1.5 text-xs">View</Button>
                  </Link>
                  {!closed && (
                    <>
                      <Link to={`/rides/${r.id}/edit`}>
                        <Button variant="outline" className="px-3 py-1.5 text-xs"><Edit3 size={13} /> Edit</Button>
                      </Link>
                      <Button
                        variant="secondary"
                        className="px-3 py-1.5 text-xs"
                        loading={busyId === r.id}
                        onClick={() => handleAction(r.id, completeRide, 'Ride marked completed.')}
                      >
                        <CheckCircle2 size={13} /> Complete
                      </Button>
                      <Button
                        variant="danger"
                        className="px-3 py-1.5 text-xs"
                        loading={busyId === r.id}
                        onClick={() => handleAction(r.id, cancelRide, 'Ride cancelled.')}
                      >
                        <XCircle size={13} /> Cancel
                      </Button>
                    </>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
