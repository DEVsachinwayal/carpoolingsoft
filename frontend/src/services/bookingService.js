import { delay, load, save, hasRideDeparted } from './storage'
import { bookings as seedBookings } from '../data/rides'
import { getRides, persistRides } from './rideState'
import { apiRequest, isBackendEnabled } from './apiClient'

let bookings = load('bookings', null) || seedBookings
save('bookings', bookings)

const getRide = (rideId) => getRides().find((r) => r.id === rideId)

const attachRides = async (list) => {
  return Promise.all(
    list.map(async (b) => {
      try {
        const ride = await apiRequest(`/api/rides/${b.rideId}`, { auth: false })
        return { ...b, ride }
      } catch {
        return { ...b, ride: null }
      }
    })
  )
}

export async function getMyBookings(userId) {
  if (isBackendEnabled()) {
    const list = await apiRequest('/api/bookings/me')
    return attachRides(list)
  }
  await delay(200)
  return bookings
    .filter((b) => b.userId === userId)
    .map((b) => ({ ...b, ride: getRide(b.rideId) || null }))
}

export async function getBookingsForRide(rideId) {
  if (isBackendEnabled()) {
    const list = await apiRequest('/api/bookings/driver')
    return list.filter((b) => b.rideId === rideId)
  }
  await delay(150)
  return bookings.filter((b) => b.rideId === rideId)
}

export async function getBookingsForDriver(driverId) {
  if (isBackendEnabled()) {
    const list = await apiRequest('/api/bookings/driver')
    return attachRides(list)
  }
  await delay(150)
  const myRideIds = new Set(getRides().filter((r) => r.driverId === driverId).map((r) => r.id))
  return bookings
    .filter((b) => myRideIds.has(b.rideId))
    .map((b) => ({ ...b, ride: getRide(b.rideId) || null }))
}

export async function getAllBookings() {
  if (isBackendEnabled()) {
    const list = await apiRequest('/api/admin/bookings')
    return attachRides(list)
  }
  await delay(200)
  return bookings.map((b) => ({ ...b, ride: getRide(b.rideId) || null }))
}

export async function reviewBooking(userId, rideId, seats) {
  if (isBackendEnabled()) {
    const ride = await apiRequest(`/api/rides/${rideId}`, { auth: false })
    if (!ride) throw new Error('Ride not found.')
    if (ride.driverId === userId) throw new Error('You cannot book your own ride.')
    const seatCount = Number(seats)
    if (!seatCount || seatCount < 1) throw new Error('Pick at least 1 seat.')
    if (ride.seatsBooked + seatCount > ride.seatsTotal) {
      throw new Error(`Only ${ride.seatsTotal - ride.seatsBooked} seat(s) left on this ride.`)
    }
    return { ride, seats: seatCount, total: Number(ride.pricePerSeat) * seatCount }
  }
  await delay(150)
  const ride = getRide(rideId)
  if (!ride) throw new Error('Ride not found.')
  if (ride.driverId === userId) throw new Error('You cannot book your own ride.')
  if (hasRideDeparted(ride)) throw new Error('This ride has already departed.')
  if (['cancelled', 'completed'].includes(ride.status)) throw new Error('This ride is no longer running.')
  const seatCount = Number(seats)
  if (!seatCount || seatCount < 1) throw new Error('Pick at least 1 seat.')
  if (ride.seatsBooked + seatCount > ride.seatsTotal) {
    throw new Error(`Only ${ride.seatsTotal - ride.seatsBooked} seat(s) left on this ride.`)
  }
  return { ride, seats: seatCount, total: ride.pricePerSeat * seatCount }
}

// Creates a booking request (defaults to Pending until the driver accepts).
export async function createBooking({
  userId,
  rideId,
  seats,
  note = '',
  pickup = '',
  drop = '',
  pickupIndex = null,
  dropIndex = null,
  unitFare = null,
  shareGender = false,
  passengerName = '',
  passengerAvatar = '',
  passengerGender = '',
  instant = false,
}) {
  if (isBackendEnabled()) {
    const combinedNote = [
      pickup ? `Pickup: ${pickup}` : '',
      drop ? `Drop: ${drop}` : '',
      note.trim(),
    ].filter(Boolean).join(' | ')
    const booking = await apiRequest('/api/bookings', {
      method: 'POST',
      body: { rideId, seats: Number(seats), note: combinedNote },
    })
    return {
      success: true,
      booking: { ...booking, pickup, drop, shareGender, passengerName, passengerAvatar, passengerGender },
      message: 'Booking request sent! Waiting for driver approval.',
    }
  }
  await delay(350)
  const rides = getRides()
  const ride = rides.find((r) => r.id === rideId)
  if (!ride) throw new Error('Ride not found.')
  if (ride.driverId === userId) throw new Error('You cannot request a seat on your own ride.')
  if (hasRideDeparted(ride)) throw new Error('This ride has already departed.')
  if (['cancelled', 'completed'].includes(ride.status)) throw new Error('This ride is no longer accepting requests.')
  const seatCount = Number(seats)
  if (!seatCount || seatCount < 1) throw new Error('Pick at least 1 seat.')
  if (ride.kind === 'bikepool' && seatCount !== 1) throw new Error('A bikepool ride allows a maximum of 1 passenger.')
  if (ride.seatsBooked + seatCount > ride.seatsTotal) {
    throw new Error(`Only ${ride.seatsTotal - ride.seatsBooked} seat(s) left on this ride.`)
  }
  const hasDuplicate = bookings.some(
    (b) => b.rideId === rideId && b.userId === userId && ['pending', 'confirmed'].includes(b.status)
  )
  if (hasDuplicate) {
    throw new Error('You already have an active booking request for this ride.')
  }

  const effectiveUnitFare = unitFare !== null && Number(unitFare) > 0 ? Number(unitFare) : Number(ride.pricePerSeat)
  const booking = {
    id: 'b' + Date.now(),
    rideId,
    userId,
    seats: seatCount,
    unitFare: effectiveUnitFare,
    total: effectiveUnitFare * seatCount,
    pickup: pickup || ride.fromPoint || ride.from,
    drop: drop || ride.toPoint || ride.to,
    pickupIndex,
    dropIndex,
    shareGender: Boolean(shareGender),
    passengerName,
    passengerAvatar,
    passengerGender: shareGender ? (passengerGender || '') : '',
    status: instant ? 'confirmed' : 'pending',
    note: note.trim(),
    createdAt: new Date().toISOString().slice(0, 10),
  }
  bookings = [booking, ...bookings]
  save('bookings', bookings)

  if (instant) {
    const nextRides = rides.map((r) => (r.id === rideId ? { ...r, seatsBooked: r.seatsBooked + seatCount } : r))
    persistRides(nextRides)
  }

  return {
    success: true,
    booking,
    message: instant ? 'Booking confirmed.' : 'Booking request sent! Waiting for driver approval.',
  }
}

// Driver accepts a pending booking request and reserves the seats.
export async function acceptBooking(bookingId, driverId) {
  if (isBackendEnabled()) {
    await apiRequest(`/api/bookings/${bookingId}/accept`, { method: 'POST' })
    return { ok: true }
  }
  await delay(250)
  const booking = bookings.find((b) => b.id === bookingId)
  if (!booking) throw new Error('Booking request not found.')
  const rides = getRides()
  const ride = rides.find((r) => r.id === booking.rideId)
  if (!ride || ride.driverId !== driverId) throw new Error('You are not the driver for this ride.')
  if (booking.status !== 'pending') throw new Error(`Cannot accept a ${booking.status} request.`)
  if (ride.seatsBooked + booking.seats > ride.seatsTotal) {
    throw new Error(`Not enough seats left. Only ${ride.seatsTotal - ride.seatsBooked} available.`)
  }

  bookings = bookings.map((b) => (b.id === bookingId ? { ...b, status: 'confirmed' } : b))
  save('bookings', bookings)

  const nextRides = rides.map((r) => (r.id === booking.rideId ? { ...r, seatsBooked: r.seatsBooked + booking.seats } : r))
  persistRides(nextRides)
  return { ok: true }
}

// Driver rejects a pending booking request (or releases seats if previously confirmed).
export async function rejectBooking(bookingId, driverId) {
  if (isBackendEnabled()) {
    await apiRequest(`/api/bookings/${bookingId}/reject`, { method: 'POST' })
    return { ok: true }
  }
  await delay(250)
  const booking = bookings.find((b) => b.id === bookingId)
  if (!booking) throw new Error('Booking request not found.')
  const rides = getRides()
  const ride = rides.find((r) => r.id === booking.rideId)
  if (!ride || ride.driverId !== driverId) throw new Error('You are not the driver for this ride.')
  if (['cancelled', 'completed', 'rejected'].includes(booking.status)) {
    throw new Error(`Cannot reject a ${booking.status} request.`)
  }

  const wasConfirmed = booking.status === 'confirmed'
  bookings = bookings.map((b) => (b.id === bookingId ? { ...b, status: 'rejected' } : b))
  save('bookings', bookings)

  if (wasConfirmed) {
    const nextRides = rides.map((r) => (r.id === booking.rideId ? { ...r, seatsBooked: Math.max(0, r.seatsBooked - booking.seats) } : r))
    persistRides(nextRides)
  }
  return { ok: true }
}

// Passenger cancels a pending or confirmed booking. Seats are returned if confirmed.
export async function cancelBooking(bookingId, userId) {
  if (isBackendEnabled()) {
    await apiRequest(`/api/bookings/${bookingId}/cancel`, { method: 'POST' })
    return { ok: true }
  }
  await delay(250)
  const booking = bookings.find((b) => b.id === bookingId)
  if (!booking || booking.userId !== userId) throw new Error('Booking not found.')
  if (booking.status === 'cancelled') throw new Error('This booking is already cancelled.')
  if (booking.status === 'completed') throw new Error('Completed trips cannot be cancelled.')

  const wasConfirmed = booking.status === 'confirmed'
  bookings = bookings.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled' } : b))
  save('bookings', bookings)

  if (wasConfirmed) {
    const rides = getRides()
    const nextRides = rides.map((r) => (r.id === booking.rideId ? { ...r, seatsBooked: Math.max(0, r.seatsBooked - booking.seats) } : r))
    persistRides(nextRides)
  }
  return { ok: true }
}

export async function getConfirmedPassengersForRide(rideId) {
  if (isBackendEnabled()) {
    // Backend public confirmed-passenger endpoint can be connected at GET /api/rides/{rideId}/passengers.
    // Never leak demo seed bookings when backend mode is active.
    return []
  }
  await delay(100)
  return bookings.filter((b) => b.rideId === rideId && b.status === 'confirmed')
}
export async function completeBookingsForRide(rideId) {
  if (isBackendEnabled()) {
    return apiRequest(`/api/bookings/ride/${rideId}/complete`, { method: 'POST' })
  }
  bookings = bookings.map((b) => (b.rideId === rideId && b.status === 'confirmed' ? { ...b, status: 'completed' } : b))
  save('bookings', bookings)
  return { ok: true }
}
