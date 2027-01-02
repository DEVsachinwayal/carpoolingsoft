import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Car, Bike, PlusCircle, Edit3, CheckCircle2, XCircle, Calendar, Users, Check, X } from 'lucide-react'
import Img from '../../components/Img'
import { Button, Card, Badge, Spinner, EmptyState, Stars } from '../../components/ui'
import { getMyPublishedRides, cancelRide, completeRide, getAllUsers, getVehicleSync } from '../../services/rideService'
import { getBookingsForDriver, acceptBooking, rejectBooking } from '../../services/bookingService'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { formatMoney, formatDate, formatTime } from '../../utils/format'

const REQUEST_TONES = {
  pending: 'gold',
  confirmed: 'green',
  rejected: 'red',
  cancelled: 'gray',
  completed: 'teal',
}

export default function PublishedRides() {
  const { user } = useAuth()
  const toast = useToast()
  const [rides, setRides] = useState(null)
  const [requests, setRequests] = useState([])
  const [users, setUsers] = useState([])
  const [busyId, setBusyId] = useState(null)

  const refresh = useCallback(async () => {
    const [myRides, driverBookings, allUsers] = await Promise.all([
      getMyPublishedRides(user.id),
      getBookingsForDriver(user.id),
      getAllUsers(),
    ])
    setRides(myRides)
    setRequests(driverBookings)
    setUsers(allUsers)
  }, [user.id])

  useEffect(() => {
    refresh()
  }, [refresh])

  const handleRideAction = async (id, fn, msg) => {
    setBusyId(`ride-${id}`)
    try {
      await fn(id, user.id)
      toast(msg)
      await refresh()
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setBusyId(null)
    }
  }

  const handleRequestAction = async (bookingId, accept) => {
    setBusyId(`req-${bookingId}`)
    try {
      if (accept) {
        await acceptBooking(bookingId, user.id)
        toast('Booking accepted! Seats reserved.')
      } else {
        await rejectBooking(bookingId, user.id)
        toast('Booking request rejected.')
      }
      await refresh()
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setBusyId(null)
    }
  }

  if (!rides) return <Spinner label="Loading your rides and requests" />

  const pendingTotal = requests.filter((q) => q.status === 'pending').length

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">My rides</h1>
          <p className="mt-1 text-sm text-ink-600">
            Manage offered trips and accept or reject passenger booking requests.
            {pendingTotal > 0 && (
              <span className="ml-2 inline-flex items-center rounded-full bg-marigold-100 px-2.5 py-0.5 text-xs font-semibold text-ink-900">
                {pendingTotal} pending request{pendingTotal > 1 ? 's' : ''}
              </span>
            )}
          </p>
        </div>
        <Link to="/publish"><Button><PlusCircle size={15} /> Offer a ride</Button></Link>
      </div>

      {rides.length === 0 ? (
        <EmptyState
          icon={<Car size={32} />}
          title="No rides offered yet"
          body="Have empty seats on your car or bike? Offer a ride and split travel costs fairly."
          action={<Link to="/publish"><Button>Offer your first ride</Button></Link>}
        />
      ) : (
        <div className="space-y-5">
          {rides.map((r) => {
            const status = r.status || 'active'
            const isBike = r.kind === 'bikepool'
            const closed = status === 'cancelled' || status === 'completed'
            const vehicle = getVehicleSync(r.vehicleId)
            const rideRequests = requests.filter((q) => q.rideId === r.id)
            const pendingCount = rideRequests.filter((q) => q.status === 'pending').length

            return (
              <Card key={r.id} className="overflow-hidden p-0">
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={isBike ? 'orange' : 'teal'}>
                        {isBike ? <Bike size={12} /> : <Car size={12} />}
                        {isBike ? 'Bikepool' : 'Carpool'}
                      </Badge>
                      <Badge tone={status === 'cancelled' ? 'red' : status === 'completed' ? 'gray' : 'green'}>
                        {status}
                      </Badge>
                      {pendingCount > 0 && <Badge tone="gold">{pendingCount} pending</Badge>}
                    </div>

                    <h2 className="mt-2 font-display text-lg font-bold text-ink-900">{r.from} → {r.to}</h2>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-600">
                      <span className="inline-flex items-center gap-1"><Calendar size={12} /> {formatDate(r.date)} · {formatTime(r.time)}</span>
                      <span>{r.seatsBooked}/{r.seatsTotal} seats confirmed</span>
                      <span>{formatMoney(r.pricePerSeat)} / seat</span>
                      {vehicle && <span>{vehicle.name}</span>}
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
                          loading={busyId === `ride-${r.id}`}
                          onClick={() => handleRideAction(r.id, completeRide, 'Ride marked completed.')}
                        >
                          <CheckCircle2 size={13} /> Complete
                        </Button>
                        <Button
                          variant="danger"
                          className="px-3 py-1.5 text-xs"
                          loading={busyId === `ride-${r.id}`}
                          onClick={() => handleRideAction(r.id, cancelRide, 'Ride cancelled.')}
                        >
                          <XCircle size={13} /> Cancel
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {/* Passenger Booking Requests for this ride */}
                <div className="border-t border-ink-900/10 bg-cream/70 px-5 py-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-600">
                    <Users size={13} /> Passenger requests ({rideRequests.length})
                  </p>

                  {rideRequests.length === 0 ? (
                    <p className="mt-2 text-xs text-ink-400">No passenger requests for this ride yet.</p>
                  ) : (
                    <div className="mt-3 space-y-2.5">
                      {rideRequests.map((req) => {
                        const passenger = users.find((u) => u.id === req.userId)
                        return (
                          <div
                            key={req.id}
                            className="flex flex-col gap-3 rounded-xl border border-ink-900/10 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="flex items-center gap-3">
                              <Img src={passenger?.avatar} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-sm font-semibold text-ink-900">{passenger?.name || 'Passenger'}</p>
                                  <Badge tone={REQUEST_TONES[req.status] || 'gray'}>{req.status}</Badge>
                                </div>
                                <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-600">
                                  {passenger?.rating > 0 && (
                                    <span className="inline-flex items-center gap-1">
                                      <Stars rating={passenger.rating} /> {passenger.rating}
                                    </span>
                                  )}
                                  <span>{req.seats} seat{req.seats > 1 ? 's' : ''}</span>
                                  <span>{formatMoney(req.total)}</span>
                                  {(req.pickup || req.drop) && (
                                    <span className="font-medium text-teal-900">
                                      · {req.pickup || r.from} → {req.drop || r.to}
                                    </span>
                                  )}
                                </p>
                                {req.note && <p className="mt-1 text-xs italic text-ink-400">&ldquo;{req.note}&rdquo;</p>}
                              </div>
                            </div>

                            {req.status === 'pending' && !closed && (
                              <div className="flex gap-2">
                                <Button
                                  variant="secondary"
                                  className="px-3 py-1.5 text-xs"
                                  loading={busyId === `req-${req.id}`}
                                  onClick={() => handleRequestAction(req.id, true)}
                                >
                                  <Check size={14} /> Accept
                                </Button>
                                <Button
                                  variant="danger"
                                  className="px-3 py-1.5 text-xs"
                                  loading={busyId === `req-${req.id}`}
                                  onClick={() => handleRequestAction(req.id, false)}
                                >
                                  <X size={14} /> Reject
                                </Button>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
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
