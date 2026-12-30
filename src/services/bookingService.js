import { delay, load, save, isPastDate } from './storage'
import { bookings as seedBookings } from '../data/rides'
import { rides } from './rideState'

let bookings = load('bookings', null) || seedBookings
save('bookings', bookings)

const getRide = (rideId) => rides.find((r) => r.id === rideId)

export async function getMyBookings(userId) {
  await delay()
  return bookings
    .filter((b) => b.userId === userId)
    .map((b) => ({ ...b, ride: getRide(b.rideId) || null }))
}

export async function getBookingsForRide(rideId) {
  await delay(150)
  return bookings.filter((b) => b.rideId === rideId)
}

export async function getAllBookings() {
  await delay()
  return bookings.map((b) => ({ ...b, ride: getRide(b.rideId) || null }))
}

export async function reviewBooking(userId, rideId, seats) {
  await delay(200)
  const ride = getRide(rideId)
  if (!ride) throw new Error('Ride not found.')
  if (ride.driverId === userId) throw new Error('You cannot book your own ride.')
  if (isPastDate(ride.date)) throw new Error('This ride has already started or is in the past.')
  if (['cancelled', 'completed'].includes(ride.status)) throw new Error('This ride is no longer running.')
  const seatCount = Number(seats)
  if (!seatCount || seatCount < 1) throw new Error('Pick at least 1 seat.')
  if (ride.seatsBooked + seatCount > ride.seatsTotal) {
    throw new Error(`Only ${ride.seatsTotal - ride.seatsBooked} seat(s) left on this ride.`)
  }
  return { ride, seats: seatCount, total: ride.pricePerSeat * seatCount }
}

// Demo payment. forceFailure lets us demo the failure screen too.
export async function createBooking({ userId, rideId, seats, forceFailure = false }) {
  await delay(900)
  const ride = getRide(rideId)
  if (!ride) throw new Error('Ride not found.')
  if (ride.driverId === userId) throw new Error('You cannot book your own ride.')
  if (isPastDate(ride.date)) throw new Error('This ride has already started or is in the past.')
  if (['cancelled', 'completed'].includes(ride.status)) throw new Error('This ride is no longer running.')
  const seatCount = Number(seats)
  if (ride.seatsBooked + seatCount > ride.seatsTotal) {
    throw new Error(`Only ${ride.seatsTotal - ride.seatsBooked} seat(s) left on this ride.`)
  }

  if (forceFailure) {
    return { success: false, message: 'Demo payment failed. No money moved, no seats were taken.' }
  }

  const booking = {
    id: 'b' + Date.now(), rideId, userId, seats: seatCount,
    total: ride.pricePerSeat * seatCount,
    status: 'confirmed', createdAt: new Date().toISOString().slice(0, 10),
    paymentStatus: 'success',
  }
  bookings = [...bookings, booking]
  save('bookings', bookings)
  // Booking reduces seats on the ride.
  const idx = rides.findIndex((r) => r.id === rideId)
  if (idx !== -1) {
    rides[idx] = { ...rides[idx], seatsBooked: rides[idx].seatsBooked + seatCount }
    const { persistRides } = await import('./rideState')
    persistRides(rides)
  }
  return { success: true, booking, message: 'Payment successful.' }
}

// Cancelling returns the seats to the ride.
export async function cancelBooking(bookingId, userId) {
  await delay()
  const booking = bookings.find((b) => b.id === bookingId)
  if (!booking || booking.userId !== userId) throw new Error('Booking not found.')
  if (booking.status === 'cancelled') throw new Error('This booking is already cancelled.')
  bookings = bookings.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled', paymentStatus: 'refunded' } : b))
  save('bookings', bookings)
  const idx = rides.findIndex((r) => r.id === booking.rideId)
  if (idx !== -1) {
    rides[idx] = { ...rides[idx], seatsBooked: Math.max(0, rides[idx].seatsBooked - booking.seats) }
    const { persistRides } = await import('./rideState')
    persistRides(rides)
  }
  return { ok: true }
}
