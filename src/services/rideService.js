import { delay, isPastDate } from './storage'
import { getRides, persistRides } from './rideState'
import { load, save } from './storage'
import { users as seedUsers } from '../data/users'
import { vehicles as seedVehicles } from '../data/vehicles'
import { reviews as seedReviews } from '../data/rides'
import { complaints as seedComplaints } from '../data/rides'
import { regionalAvailability as seedRegions } from '../data/rides'
import { documents as seedDocs } from '../data/vehicles'

let users = load('allUsers', null) || seedUsers
let vehicles = load('vehicles', null) || seedVehicles
let reviews = load('reviews', null) || seedReviews
let complaints = load('complaints', null) || seedComplaints
let regions = load('regions', null) || seedRegions
let documents = load('documents', null) || seedDocs

const persist = () => {
  save('allUsers', users)
  save('vehicles', vehicles)
  save('reviews', reviews)
  save('complaints', complaints)
  save('regions', regions)
  save('documents', documents)
}
persist()

const activeRides = () => getRides()

// ---- Search and rides ----
export async function searchRides({ from = '', to = '', date = '', kind = 'all', countryCode = 'ALL' } = {}) {
  await delay(180)
  const f = from.trim().toLowerCase()
  const t = to.trim().toLowerCase()
  const cc = (countryCode || 'ALL').toUpperCase()

  return activeRides().filter((r) => {
    if (['cancelled', 'completed'].includes(r.status)) return false
    const rideCountry = (r.countryCode || r.fromMeta?.countryCode || 'IN').toUpperCase()
    if (cc !== 'ALL' && rideCountry !== cc) return false
    if (f) {
      const hay = [r.from, r.fromPoint, r.fromMeta?.displayName, r.fromMeta?.state, r.fromMeta?.district]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      if (!hay.includes(f)) return false
    }
    if (t) {
      const hay = [r.to, r.toPoint, r.toMeta?.displayName, r.toMeta?.state, r.toMeta?.district]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      if (!hay.includes(t)) return false
    }
    if (date && r.date !== date) return false
    if (kind !== 'all' && r.kind !== kind) return false
    return true
  })
}

export async function getRide(rideId) {
  await delay(150)
  const ride = activeRides().find((r) => r.id === rideId)
  return ride || null
}

export function getVehicleSync(vehicleId) {
  return vehicles.find((v) => v.id === vehicleId) || null
}

export async function getDriverProfile(driverId) {
  await delay(150)
  const driver = users.find((u) => u.id === driverId)
  const { password, ...safe } = driver || {}
  return {
    driver: driver ? safe : null,
    rides: activeRides().filter((r) => r.driverId === driverId && !['cancelled', 'completed'].includes(r.status)),
    reviews: reviews.filter((rv) => rv.driverId === driverId),
    vehicles: vehicles.filter((v) => v.ownerId === driverId && v.approved),
  }
}

// Rule based demo AI search: reads plain English, no external API.
export async function aiSearch(query) {
  await delay(700)
  const q = query.toLowerCase()

  const cityList = ['Pune', 'Mumbai', 'Nashik', 'Nagpur', 'Bengaluru', 'Hyderabad', 'Delhi', 'Ahmedabad', 'Surat', 'Jaipur', 'Indore', 'Kolhapur', 'Solapur', 'Aurangabad', 'Goa', 'Satara', 'Lonavala', 'Shirdi', 'Mysuru', 'Chandigarh']
  const found = cityList.filter((c) => q.includes(c.toLowerCase()))
  const from = found[0] || ''
  const to = found[1] || ''

  let kind = 'all'
  if (q.includes('bike')) kind = 'bikepool'
  else if (q.includes('car')) kind = 'carpool'

  let date = ''
  const today = new Date()
  if (q.includes('today')) {
    date = today.toISOString().slice(0, 10)
  } else if (q.includes('tomorrow')) {
    const t = new Date(today); t.setDate(t.getDate() + 1)
    date = t.toISOString().slice(0, 10)
  } else {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
    for (let i = 0; i < days.length; i++) {
      if (q.includes(days[i])) {
        const t = new Date(today)
        const diff = (i - t.getDay() + 7) % 7 || 7
        t.setDate(t.getDate() + diff)
        date = t.toISOString().slice(0, 10)
        break
      }
    }
  }

  let maxPrice = null
  const priceMatch = q.match(/(?:under|below|less than|upto|up to)\s*(?:rs\.?|₹|rupees?)?\s*(\d+)/)
  if (priceMatch) maxPrice = Number(priceMatch[1])

  if (!from || !to) {
    return { ok: false, message: 'I could not find both a start and end city. Try: "Find a car ride from Pune to Mumbai tomorrow under Rs. 500".' }
  }

  const results = activeRides().filter((r) => {
    if (['cancelled', 'completed'].includes(r.status)) return false
    if (r.from.toLowerCase() !== from.toLowerCase() || r.to.toLowerCase() !== to.toLowerCase()) return false
    if (kind !== 'all' && r.kind !== kind) return false
    if (date && r.date !== date) return false
    if (maxPrice !== null && r.pricePerSeat > maxPrice) return false
    return true
  })

  return { ok: true, from, to, kind, date, maxPrice, results }
}

// Validate and publish a ride. Throws a readable error on any rule break.
export async function publishRide(rideInput, driverId) {
  await delay()
  const errors = {}
  if (!rideInput.from?.trim()) errors.from = 'Start city is required.'
  if (!rideInput.to?.trim()) errors.to = 'Destination is required.'
  if (rideInput.from?.trim() && rideInput.from.trim().toLowerCase() === rideInput.to?.trim().toLowerCase()) {
    errors.to = 'Start and destination must be different.'
  }
  if (!rideInput.date) errors.date = 'Pick a date.'
  else if (isPastDate(rideInput.date)) errors.date = 'Pick today or a future date.'
  if (!rideInput.time) errors.time = 'Pick a time.'
  if (!rideInput.vehicleId) errors.vehicleId = 'Choose an approved vehicle.'
  if (!rideInput.pricePerSeat || Number(rideInput.pricePerSeat) <= 0) errors.pricePerSeat = 'Enter a price above zero.'
  if (Object.keys(errors).length) {
    throw Object.assign(new Error('Please fix the highlighted fields.'), { fields: errors })
  }

  const vehicle = vehicles.find((v) => v.id === rideInput.vehicleId)
  if (!vehicle || vehicle.ownerId !== driverId) throw new Error('That vehicle is not yours.')
  if (!vehicle.approved) throw new Error('This vehicle is waiting for admin approval and cannot publish rides yet.')
  if (vehicle.type === 'bike') {
    if (rideInput.seatsTotal && Number(rideInput.seatsTotal) !== 1) {
      throw new Error('A bike has only 1 passenger seat.')
    }
  }

  const current = activeRides()
  const ride = {
    id: 'r' + Date.now(),
    driverId,
    vehicleId: vehicle.id,
    kind: vehicle.type === 'bike' ? 'bikepool' : 'carpool',
    from: rideInput.from.trim(), to: rideInput.to.trim(),
    fromPoint: rideInput.fromPoint?.trim() || rideInput.from.trim(),
    toPoint: rideInput.toPoint?.trim() || rideInput.to.trim(),
    fromMeta: rideInput.fromMeta || null,
    toMeta: rideInput.toMeta || null,
    stops: Array.isArray(rideInput.stops) ? rideInput.stops : [],
    countryCode: rideInput.countryCode || rideInput.fromMeta?.countryCode || 'IN',
    date: rideInput.date, time: rideInput.time,
    seatsTotal: vehicle.type === 'bike' ? 1 : Number(rideInput.seatsTotal || vehicle.seats),
    seatsBooked: 0,
    pricePerSeat: Number(rideInput.pricePerSeat),
    distanceKm: Number(rideInput.distanceKm || 100), durationMins: Number(rideInput.durationMins || 180),
    amenities: rideInput.amenities || [], note: rideInput.note?.trim() || '',
    status: 'active',
  }
  persistRides([ride, ...current])
  return ride
}

export async function updateRide(rideId, driverId, updates) {
  await delay()
  const existing = activeRides().find((r) => r.id === rideId)
  if (!existing || existing.driverId !== driverId) throw new Error('Ride not found.')
  if (updates.date && isPastDate(updates.date)) throw new Error('Pick today or a future date.')
  const seatsTotal = Number(updates.seatsTotal ?? existing.seatsTotal)
  if (seatsTotal < existing.seatsBooked) {
    throw new Error(`You already have ${existing.seatsBooked} booked seat(s). Lower the total or cancel bookings first.`)
  }
  persistRides(activeRides().map((r) => (r.id === rideId ? { ...r, ...updates, seatsTotal } : r)))
  return activeRides().find((r) => r.id === rideId)
}

export async function cancelRide(rideId, driverId) {
  await delay()
  const existing = activeRides().find((r) => r.id === rideId)
  if (!existing || existing.driverId !== driverId) throw new Error('Ride not found.')
  persistRides(activeRides().map((r) => (r.id === rideId ? { ...r, status: 'cancelled' } : r)))
  return { ok: true }
}

export async function completeRide(rideId, driverId) {
  await delay()
  const existing = activeRides().find((r) => r.id === rideId)
  if (!existing || existing.driverId !== driverId) throw new Error('Ride not found.')
  persistRides(activeRides().map((r) => (r.id === rideId ? { ...r, status: 'completed' } : r)))
  const { completeBookingsForRide } = await import('./bookingService')
  await completeBookingsForRide(rideId)
  return { ok: true }
}

export async function getMyPublishedRides(driverId) {
  await delay()
  return activeRides().filter((r) => r.driverId === driverId)
}

export async function reportRide({ rideId, from, subject, message }) {
  await delay()
  if (!subject?.trim() || !message?.trim()) throw new Error('Subject and message are required.')
  const complaint = {
    id: 'c' + Date.now(), rideId, userId: from,
    subject: subject.trim(), message: message.trim(),
    against: activeRides().find((r) => r.id === rideId)?.driverId || 'unknown',
    status: 'open', createdAt: new Date().toISOString().slice(0, 10),
  }
  complaints = [complaint, ...complaints]
  persist()
  return complaint
}

// ---- Complaints (admin) ----
export async function getComplaints() {
  await delay()
  return complaints.map((c) => ({
    ...c,
    reportedBy: users.find((u) => u.id === c.userId)?.name || 'Unknown',
    againstName: users.find((u) => u.id === c.against)?.name || c.against || 'Unknown',
  }))
}

export async function resolveComplaint(complaintId, status) {
  await delay()
  complaints = complaints.map((c) => (c.id === complaintId ? { ...c, status } : c))
  persist()
  return { ok: true }
}

// ---- Vehicles ----
export async function getMyVehicles(ownerId) {
  await delay()
  return vehicles.filter((v) => v.ownerId === ownerId)
}

export async function addVehicle(ownerId, { name, number, type, seats, color, photo }) {
  await delay()
  const errors = {}
  if (!name?.trim()) errors.name = 'Vehicle name is required.'
  if (!number?.trim()) errors.number = 'Number plate is required.'
  else if (!/^[A-Z]{2}[\s-]?\d{1,2}[\s-]?[A-Z]{1,3}[\s-]?\d{3,4}$/i.test(number.trim())) {
    errors.number = 'Use a plate like MH 12 AB 1234.'
  }
  const seatCount = Number(seats)
  if (!seatCount || seatCount < 1) errors.seats = 'Seats must be at least 1.'
  if (type === 'bike' && seatCount !== 1) errors.seats = 'A bike has exactly 1 passenger seat.'
  if (Object.keys(errors).length) throw Object.assign(new Error('Please fix the highlighted fields.'), { fields: errors })

  const vehicle = {
    id: 'v' + Date.now(), ownerId, type, name: name.trim(), number: number.trim().toUpperCase(),
    seats: seatCount, approved: false, color: color?.trim() || '',
    photo: photo?.trim() || (type === 'bike'
      ? 'https://images.unsplash.com/photo-1558980664-10e7170b5df9?auto=format&fit=crop&w=800&q=60'
      : 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=800&q=60'),
  }
  vehicles = [...vehicles, vehicle]
  persist()
  return vehicle
}

export async function removeVehicle(ownerId, vehicleId) {
  await delay()
  const hasActiveRide = activeRides().some((r) => r.vehicleId === vehicleId && r.driverId === ownerId && !['cancelled', 'completed'].includes(r.status))
  if (hasActiveRide) throw new Error('Cancel or complete the rides on this vehicle first.')
  vehicles = vehicles.filter((v) => !(v.id === vehicleId && v.ownerId === ownerId))
  persist()
  return { ok: true }
}

export async function getAllVehicles() {
  await delay()
  return vehicles.map((v) => ({
    ...v,
    ownerName: users.find((u) => u.id === v.ownerId)?.name || 'Unknown',
  }))
}

// Only admin approves vehicles. Never auto-approve.
export async function setVehicleApproval(vehicleId, approved) {
  await delay()
  vehicles = vehicles.map((v) => (v.id === vehicleId ? { ...v, approved } : v))
  persist()
  return { ok: true }
}

// ---- Verification documents (admin) ----
export async function getAllDocuments() {
  await delay()
  return documents.map((d) => ({
    ...d,
    userName: users.find((u) => u.id === d.userId)?.name || 'Unknown',
  }))
}

export async function setDocumentStatus(docId, status, reason) {
  await delay()
  documents = documents.map((d) => (d.id === docId ? { ...d, status, reason: status === 'rejected' ? reason || 'Not approved' : null } : d))
  persist()
  return { ok: true }
}

export async function getMyDocuments(userId) {
  await delay()
  return documents.filter((d) => d.userId === userId)
}

export async function uploadDocument(userId, type, number) {
  await delay()
  if (!number?.trim()) throw new Error('Enter the document number.')
  const existing = documents.find((d) => d.userId === userId && d.type === type)
  if (existing) {
    documents = documents.map((d) => (d.id === existing.id ? { ...d, number: number.trim(), status: 'pending', reason: null } : d))
  } else {
    documents = [...documents, { id: 'd' + Date.now(), userId, type, number: number.trim(), status: 'pending', reason: null }]
  }
  persist()
  return { ok: true }
}

// ---- Reviews ----
export async function getReviewsFor(driverId) {
  await delay(150)
  return reviews.filter((r) => r.driverId === driverId)
}

export async function addReview(driverId, authorId, author, rating, text) {
  await delay()
  if (!rating || Number(rating) < 1) throw new Error('Pick a star rating.')
  const review = {
    id: 'rv' + Date.now(), driverId, authorId, author,
    rating: Number(rating), text: text.trim(),
    date: new Date().toISOString().slice(0, 10),
  }
  reviews = [review, ...reviews]
  persist()
  return review
}

export async function getReviewsByAuthor(authorId) {
  await delay()
  return reviews.filter((r) => r.authorId === authorId)
}

// ---- Regional availability (admin) ----
export async function getRegions() {
  await delay()
  return regions
}

export async function setRegionActive(regionId, active) {
  await delay()
  regions = regions.map((r) => (r.id === regionId ? { ...r, active } : r))
  persist()
  return { ok: true }
}

// ---- Users & Rides (admin) ----
export async function getAllUsers() {
  await delay()
  return users.map(({ password, ...safe }) => safe)
}

export async function setUserVerified(userId, verified) {
  await delay()
  users = users.map((u) => (u.id === userId ? { ...u, verified } : u))
  persist()
  return { ok: true }
}

export async function getAllRides() {
  await delay()
  return activeRides().map((r) => ({
    ...r,
    status: r.status || 'active',
    driverName: users.find((u) => u.id === r.driverId)?.name || 'Unknown',
  }))
}

export async function setRideStatus(rideId, status) {
  await delay()
  persistRides(activeRides().map((r) => (r.id === rideId ? { ...r, status } : r)))
  return { ok: true }
}

// ---- Admin overview ----
export async function getAdminStats() {
  await delay()
  const active = activeRides()
  return {
    totalUsers: users.filter((u) => u.role === 'user').length,
    totalRides: active.filter((r) => !['cancelled', 'completed'].includes(r.status)).length,
    pendingVehicles: vehicles.filter((v) => !v.approved).length,
    pendingDocs: documents.filter((d) => d.status === 'pending').length,
    openComplaints: complaints.filter((c) => c.status === 'open').length,
    totalBookings: load('bookings', []).length,
  }
}
