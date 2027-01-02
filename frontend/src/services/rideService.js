import { delay, isPastDate } from './storage'
import { getRides, persistRides } from './rideState'
import { load, save } from './storage'
import { users as seedUsers } from '../data/users'
import { vehicles as seedVehicles } from '../data/vehicles'
import { reviews as seedReviews } from '../data/rides'
import { complaints as seedComplaints } from '../data/rides'
import { regionalAvailability as seedRegions } from '../data/rides'
import { documents as seedDocs } from '../data/vehicles'
import { apiRequest, isBackendEnabled } from './apiClient'
import {
  getVehiclePublishEligibility,
  getVehicleVerificationStatus,
  isDateExpired,
  normalizeVerificationStatus,
} from '../utils/verification'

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
  if (isBackendEnabled()) {
    const params = new URLSearchParams()
    if (from.trim()) params.set('from', from.trim())
    if (to.trim()) params.set('to', to.trim())
    if (date) params.set('date', date)
    if (kind && kind !== 'all') params.set('kind', kind)
    if (countryCode && countryCode.toUpperCase() !== 'ALL') params.set('countryCode', countryCode.toUpperCase())
    const qs = params.toString()
    return apiRequest(`/api/rides${qs ? `?${qs}` : ''}`, { auth: false })
  }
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
  if (isBackendEnabled()) {
    try {
      return await apiRequest(`/api/rides/${rideId}`, { auth: false })
    } catch {
      return null
    }
  }
  await delay(150)
  const ride = activeRides().find((r) => r.id === rideId)
  return ride || null
}

export function getVehicleSync(vehicleId) {
  return vehicles.find((v) => v.id === vehicleId) || null
}

export async function getDriverProfile(driverId) {
  if (isBackendEnabled()) {
    const [driver, allRides, driverReviews, driverVehicles] = await Promise.all([
      apiRequest(`/api/users/${driverId}`, { auth: false }).catch(() => null),
      apiRequest('/api/rides', { auth: false }).catch(() => []),
      apiRequest(`/api/reviews/driver/${driverId}`, { auth: false }).catch(() => []),
      apiRequest(`/api/vehicles/driver/${driverId}`, { auth: false }).catch(() => []),
    ])
    return {
      driver,
      rides: allRides.filter((r) => r.driverId === driverId && !['cancelled', 'completed'].includes(r.status)),
      reviews: driverReviews,
      vehicles: driverVehicles,
    }
  }
  await delay(150)
  const driver = users.find((u) => u.id === driverId)
  const { password, ...safe } = driver || {}
  return {
    driver: driver ? safe : null,
    rides: activeRides().filter((r) => r.driverId === driverId && !['cancelled', 'completed'].includes(r.status)),
    reviews: reviews.filter((rv) => rv.driverId === driverId),
    vehicles: vehicles.filter((v) => v.ownerId === driverId),
  }
}

// Rule based demo AI search: reads plain English, no external API.
export async function aiSearch(query) {
  if (isBackendEnabled()) {
    const res = await apiRequest('/api/ai/search', {
      method: 'POST',
      body: { query },
      auth: false,
    })
    return { ...res, results: res.rides || [] }
  }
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
  if (isBackendEnabled()) {
    return apiRequest('/api/rides', {
      method: 'POST',
      body: {
        vehicleId: rideInput.vehicleId,
        from: rideInput.from?.trim(),
        to: rideInput.to?.trim(),
        fromPoint: rideInput.fromPoint?.trim() || rideInput.from?.trim(),
        toPoint: rideInput.toPoint?.trim() || rideInput.to?.trim(),
        countryCode: rideInput.countryCode || rideInput.fromMeta?.countryCode || 'IN',
        fromLat: rideInput.fromMeta?.lat ?? null,
        fromLon: rideInput.fromMeta?.lon ?? null,
        toLat: rideInput.toMeta?.lat ?? null,
        toLon: rideInput.toMeta?.lon ?? null,
        date: rideInput.date,
        time: rideInput.time,
        seatsTotal: rideInput.seatsTotal ? Number(rideInput.seatsTotal) : null,
        pricePerSeat: Number(rideInput.pricePerSeat),
        distanceKm: Number(rideInput.distanceKm || 100),
        durationMins: Number(rideInput.durationMins || 180),
        amenities: rideInput.amenities || [],
        stops: Array.isArray(rideInput.stops) ? rideInput.stops : [],
        note: rideInput.note?.trim() || '',
      },
    })
  }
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

  // Separate verification from ride publishing: allow unverified vehicles unless legally blocked/expired.
  const eligibility = getVehiclePublishEligibility(vehicle)
  if (!eligibility.eligible) throw new Error(eligibility.reason)

  const rideCountry = (rideInput.countryCode || rideInput.fromMeta?.countryCode || 'IN').toUpperCase()
  const blockedRegion = regions.find(
    (rg) => rg.active === false
      && rg.city?.toLowerCase() === rideInput.from.trim().toLowerCase()
      && (!rg.countryCode || rg.countryCode.toUpperCase() === rideCountry)
  )
  if (blockedRegion) {
    throw new Error(`Ride publishing from ${blockedRegion.city} is currently paused in this region.`)
  }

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
    distanceKm: Number(rideInput.distanceKm || 0),
    durationMins: Number(rideInput.durationMins || 0),
    arrivalTime: rideInput.arrivalTime || '',
    arrivalDayOffset: Number(rideInput.arrivalDayOffset || 0),
    routeGeometry: Array.isArray(rideInput.routeGeometry) ? rideInput.routeGeometry : [],
    routeLegDistances: Array.isArray(rideInput.routeLegDistances) ? rideInput.routeLegDistances : [],
    driverContact: rideInput.driverContact || null,
    amenities: rideInput.amenities || [], note: rideInput.note?.trim() || '',
    status: 'active',
  }
  persistRides([ride, ...current])
  return ride
}

export async function updateRide(rideId, driverId, updates) {
  if (isBackendEnabled()) {
    return apiRequest(`/api/rides/${rideId}`, { method: 'PUT', body: updates })
  }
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
  if (isBackendEnabled()) {
    await apiRequest(`/api/rides/${rideId}/cancel`, { method: 'POST' })
    return { ok: true }
  }
  await delay()
  const existing = activeRides().find((r) => r.id === rideId)
  if (!existing || existing.driverId !== driverId) throw new Error('Ride not found.')
  persistRides(activeRides().map((r) => (r.id === rideId ? { ...r, status: 'cancelled' } : r)))
  return { ok: true }
}

export async function completeRide(rideId, driverId) {
  if (isBackendEnabled()) {
    await apiRequest(`/api/rides/${rideId}/complete`, { method: 'POST' })
    const { completeBookingsForRide } = await import('./bookingService')
    await completeBookingsForRide(rideId).catch(() => {})
    return { ok: true }
  }
  await delay()
  const existing = activeRides().find((r) => r.id === rideId)
  if (!existing || existing.driverId !== driverId) throw new Error('Ride not found.')
  persistRides(activeRides().map((r) => (r.id === rideId ? { ...r, status: 'completed' } : r)))
  const { completeBookingsForRide } = await import('./bookingService')
  await completeBookingsForRide(rideId)
  return { ok: true }
}

export async function getMyPublishedRides(driverId) {
  if (isBackendEnabled()) {
    return apiRequest('/api/rides/mine')
  }
  await delay()
  return activeRides().filter((r) => r.driverId === driverId)
}

export async function reportRide({ rideId, from, subject, message }) {
  if (isBackendEnabled()) {
    return apiRequest('/api/complaints', {
      method: 'POST',
      body: { rideId, against: 'driver', subject: subject?.trim(), message: message?.trim() },
    })
  }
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
  if (isBackendEnabled()) {
    return apiRequest('/api/admin/complaints')
  }
  await delay()
  return complaints.map((c) => ({
    ...c,
    reportedBy: users.find((u) => u.id === c.userId)?.name || 'Unknown',
    againstName: users.find((u) => u.id === c.against)?.name || c.against || 'Unknown',
  }))
}

export async function resolveComplaint(complaintId, status) {
  if (isBackendEnabled()) {
    await apiRequest(`/api/admin/complaints/${complaintId}`, { method: 'PATCH', body: { status } })
    return { ok: true }
  }
  await delay()
  complaints = complaints.map((c) => (c.id === complaintId ? { ...c, status } : c))
  persist()
  return { ok: true }
}

// ---- Vehicles ----
export async function getMyVehicles(ownerId) {
  if (isBackendEnabled()) {
    return apiRequest('/api/vehicles/me')
  }
  await delay()
  return vehicles.filter((v) => v.ownerId === ownerId)
}

export async function addVehicle(ownerId, { name, number, type, seats, color, photo, rcNumber = '', rcExpiryDate = '', insuranceNumber = '', insuranceExpiryDate = '' }) {
  if (isBackendEnabled()) {
    return apiRequest('/api/vehicles', {
      method: 'POST',
      body: {
        name: name?.trim(),
        number: number?.trim(),
        type,
        seats: type === 'bike' ? 1 : Number(seats),
        color: color?.trim() || '',
        photo: photo?.trim() || '',
        rcNumber: rcNumber?.trim() || '',
        rcExpiryDate: rcExpiryDate || null,
        insuranceNumber: insuranceNumber?.trim() || '',
        insuranceExpiryDate: insuranceExpiryDate || null,
      },
    })
  }
  await delay()
  const errors = {}
  if (!name?.trim()) errors.name = 'Vehicle name is required.'
  if (!number?.trim()) errors.number = 'Number plate is required.'
  else if (!/^[A-Z]{2}[\s-]?\d{1,2}[\s-]?[A-Z]{1,3}[\s-]?\d{3,4}$/i.test(number.trim())) {
    errors.number = 'Use a plate like MH 12 AB 1234.'
  }
  const seatCount = type === 'bike' ? 1 : Number(seats)
  if (!seatCount || seatCount < 1) errors.seats = 'Seats must be at least 1.'
  if (type === 'bike' && Number(seats) !== 1) errors.seats = 'A bike has exactly 1 passenger seat.'
  if (Object.keys(errors).length) throw Object.assign(new Error('Please fix the highlighted fields.'), { fields: errors })

  const hasDocs = Boolean(rcNumber?.trim() || insuranceNumber?.trim())
  const expired = isDateExpired(rcExpiryDate) || isDateExpired(insuranceExpiryDate)
  const verificationStatus = expired ? 'expired' : hasDocs ? 'pending_verification' : 'not_submitted'

  const vehicle = {
    id: 'v' + Date.now(), ownerId, type, name: name.trim(), number: number.trim().toUpperCase(),
    seats: seatCount, approved: false, verificationStatus, verificationReason: null,
    rcNumber: rcNumber?.trim() || '', rcExpiryDate: rcExpiryDate || '',
    insuranceNumber: insuranceNumber?.trim() || '', insuranceExpiryDate: insuranceExpiryDate || '',
    color: color?.trim() || '',
    photo: photo?.trim() || (type === 'bike'
      ? 'https://images.unsplash.com/photo-1558980664-10e7170b5df9?auto=format&fit=crop&w=800&q=60'
      : 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=800&q=60'),
  }
  vehicles = [...vehicles, vehicle]
  persist()
  return vehicle
}

export async function updateVehicle(ownerId, vehicleId, { name, number, type, seats, color, photo, rcNumber = '', rcExpiryDate = '', insuranceNumber = '', insuranceExpiryDate = '' }) {
  if (isBackendEnabled()) {
    return apiRequest(`/api/vehicles/${vehicleId}`, {
      method: 'PUT',
      body: {
        name: name?.trim(),
        number: number?.trim(),
        type,
        seats: type === 'bike' ? 1 : Number(seats),
        color: color?.trim() || '',
        photo: photo?.trim() || '',
        rcNumber: rcNumber?.trim() || '',
        rcExpiryDate: rcExpiryDate || null,
        insuranceNumber: insuranceNumber?.trim() || '',
        insuranceExpiryDate: insuranceExpiryDate || null,
      },
    })
  }
  await delay()
  const existing = vehicles.find((v) => v.id === vehicleId && v.ownerId === ownerId)
  if (!existing) throw new Error('Vehicle not found.')
  const errors = {}
  if (!name?.trim()) errors.name = 'Vehicle name is required.'
  if (!number?.trim()) errors.number = 'Number plate is required.'
  if (type === 'bike' && Number(seats) !== 1) errors.seats = 'A bike has exactly 1 passenger seat.'
  if (Object.keys(errors).length) throw Object.assign(new Error('Please fix the highlighted fields.'), { fields: errors })

  const nextNumber = number.trim().toUpperCase()
  const nextSeats = type === 'bike' ? 1 : Number(seats)
  const changedDocs = nextNumber !== existing.number
    || type !== existing.type
    || nextSeats !== existing.seats
    || (rcNumber?.trim() || '') !== (existing.rcNumber || '')
    || (insuranceNumber?.trim() || '') !== (existing.insuranceNumber || '')
    || (rcExpiryDate || '') !== (existing.rcExpiryDate || '')
    || (insuranceExpiryDate || '') !== (existing.insuranceExpiryDate || '')

  const expired = isDateExpired(rcExpiryDate) || isDateExpired(insuranceExpiryDate)
  const hasDocs = Boolean(rcNumber?.trim() || insuranceNumber?.trim())
  const nextStatus = changedDocs
    ? (expired ? 'expired' : hasDocs ? 'pending_verification' : 'not_submitted')
    : getVehicleVerificationStatus(existing)

  const updated = {
    ...existing,
    type,
    name: name.trim(),
    number: nextNumber,
    seats: nextSeats,
    color: color?.trim() || '',
    photo: photo?.trim() || existing.photo,
    rcNumber: rcNumber?.trim() || '',
    rcExpiryDate: rcExpiryDate || '',
    insuranceNumber: insuranceNumber?.trim() || '',
    insuranceExpiryDate: insuranceExpiryDate || '',
    approved: changedDocs ? false : existing.approved,
    verificationStatus: nextStatus,
    verificationReason: changedDocs ? null : existing.verificationReason,
  }
  vehicles = vehicles.map((v) => (v.id === vehicleId ? updated : v))
  persist()
  return updated
}

export async function removeVehicle(ownerId, vehicleId) {
  if (isBackendEnabled()) {
    return apiRequest(`/api/vehicles/${vehicleId}`, { method: 'DELETE' })
  }
  await delay()
  const hasActiveRide = activeRides().some((r) => r.vehicleId === vehicleId && r.driverId === ownerId && !['cancelled', 'completed'].includes(r.status))
  if (hasActiveRide) throw new Error('Cancel or complete the rides on this vehicle first.')
  vehicles = vehicles.filter((v) => !(v.id === vehicleId && v.ownerId === ownerId))
  persist()
  return { ok: true }
}

export async function getAllVehicles() {
  if (isBackendEnabled()) {
    return apiRequest('/api/admin/vehicles')
  }
  await delay()
  return vehicles.map((v) => ({
    ...v,
    ownerName: users.find((u) => u.id === v.ownerId)?.name || 'Unknown',
  }))
}

// Only admin marks vehicles verified/rejected/expired. Never auto-verify.
export async function setVehicleVerification(vehicleId, status, reason = null) {
  const normalized = normalizeVerificationStatus(status)
  if (isBackendEnabled()) {
    await apiRequest(`/api/admin/vehicles/${vehicleId}/verification`, {
      method: 'PATCH',
      body: { approved: normalized === 'verified', status: normalized, reason },
    })
    return { ok: true }
  }
  await delay()
  vehicles = vehicles.map((v) => (
    v.id === vehicleId
      ? {
          ...v,
          verificationStatus: normalized,
          approved: normalized === 'verified',
          verificationReason: ['rejected', 'expired'].includes(normalized) ? (reason || 'Review required.') : null,
        }
      : v
  ))
  persist()
  return { ok: true }
}

export async function setVehicleApproval(vehicleId, approved) {
  return setVehicleVerification(vehicleId, approved ? 'verified' : 'pending_verification')
}

// ---- Verification documents (admin) ----
export async function getAllDocuments() {
  if (isBackendEnabled()) {
    return apiRequest('/api/admin/documents')
  }
  await delay()
  return documents.map((d) => ({
    ...d,
    userName: users.find((u) => u.id === d.userId)?.name || 'Unknown',
  }))
}

export async function setDocumentStatus(docId, status, reason) {
  const normalized = normalizeVerificationStatus(status)
  if (isBackendEnabled()) {
    await apiRequest(`/api/admin/documents/${docId}`, { method: 'PATCH', body: { status: normalized, reason } })
    return { ok: true }
  }
  await delay()
  documents = documents.map((d) => (
    d.id === docId
      ? {
          ...d,
          status: normalized,
          reason: ['rejected', 'expired'].includes(normalized)
            ? reason || (normalized === 'expired' ? 'Document has expired.' : 'Not approved')
            : null,
        }
      : d
  ))
  persist()
  return { ok: true }
}

export async function getMyDocuments(userId) {
  if (isBackendEnabled()) {
    return apiRequest('/api/documents/me')
  }
  await delay()
  return documents.filter((d) => d.userId === userId)
}

export async function uploadDocument(userId, type, number, expiresAt = '') {
  if (isBackendEnabled()) {
    await apiRequest('/api/documents', {
      method: 'POST',
      body: { type, number: number?.trim(), expiresAt: expiresAt || null },
    })
    return { ok: true }
  }
  await delay()
  if (!number?.trim()) throw new Error('Enter the document number.')
  const expired = isDateExpired(expiresAt)
  const nextStatus = expired ? 'expired' : 'pending_verification'
  const nextReason = expired ? 'Document expiry date has passed. Please upload a valid document.' : null
  const existing = documents.find((d) => d.userId === userId && d.type === type)
  if (existing) {
    documents = documents.map((d) => (
      d.id === existing.id
        ? { ...d, number: number.trim(), expiresAt: expiresAt || '', status: nextStatus, reason: nextReason }
        : d
    ))
  } else {
    documents = [...documents, {
      id: 'd' + Date.now(), userId, type, number: number.trim(),
      expiresAt: expiresAt || '', status: nextStatus, reason: nextReason,
    }]
  }
  persist()
  return { ok: true }
}

// ---- Reviews ----
export async function getReviewsFor(driverId) {
  if (isBackendEnabled()) {
    return apiRequest(`/api/reviews/driver/${driverId}`, { auth: false })
  }
  await delay(150)
  return reviews.filter((r) => r.driverId === driverId)
}

export async function addReview(driverId, authorId, author, rating, text, rideId = null, vehicleRating = null) {
  if (isBackendEnabled()) {
    return apiRequest('/api/reviews', {
      method: 'POST',
      body: { rideId, driverId, authorName: author, rating: Number(rating), vehicleRating, comment: text?.trim() || '' },
    })
  }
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
  if (isBackendEnabled()) {
    return apiRequest('/api/reviews/mine')
  }
  await delay()
  return reviews.filter((r) => r.authorId === authorId)
}

// ---- Regional availability (admin) ----
export async function getRegions() {
  if (isBackendEnabled()) {
    return apiRequest('/api/regions', { auth: false })
  }
  await delay()
  return regions
}

export async function setRegionActive(regionId, active) {
  if (isBackendEnabled()) {
    await apiRequest(`/api/admin/regions/${regionId}`, { method: 'PATCH', body: { active } })
    return { ok: true }
  }
  await delay()
  regions = regions.map((r) => (r.id === regionId ? { ...r, active } : r))
  persist()
  return { ok: true }
}

// ---- Users & Rides (admin) ----
export async function getAllUsers() {
  if (isBackendEnabled()) {
    return apiRequest('/api/admin/users')
  }
  await delay()
  return users.map(({ password, ...safe }) => safe)
}

export async function setUserVerified(userId, verified) {
  if (isBackendEnabled()) {
    await apiRequest(`/api/admin/users/${userId}/verify`, { method: 'PATCH', body: { verified } })
    return { ok: true }
  }
  await delay()
  users = users.map((u) => (u.id === userId ? { ...u, verified } : u))
  persist()
  return { ok: true }
}

export async function getAllRides() {
  if (isBackendEnabled()) {
    return apiRequest('/api/admin/rides')
  }
  await delay()
  return activeRides().map((r) => ({
    ...r,
    status: r.status || 'active',
    driverName: users.find((u) => u.id === r.driverId)?.name || 'Unknown',
  }))
}

export async function setRideStatus(rideId, status) {
  if (isBackendEnabled()) {
    await apiRequest(`/api/admin/rides/${rideId}/status`, { method: 'PATCH', body: { status } })
    return { ok: true }
  }
  await delay()
  persistRides(activeRides().map((r) => (r.id === rideId ? { ...r, status } : r)))
  return { ok: true }
}

// ---- Admin overview ----
export async function getAdminStats() {
  if (isBackendEnabled()) {
    const [adminUsers, adminRides, adminVehicles, adminDocs, bookingStats] = await Promise.all([
      apiRequest('/api/admin/users').catch(() => []),
      apiRequest('/api/admin/rides').catch(() => []),
      apiRequest('/api/admin/vehicles').catch(() => []),
      apiRequest('/api/admin/documents').catch(() => []),
      apiRequest('/api/admin/stats').catch(() => ({ totalBookings: 0, openComplaints: 0 })),
    ])
    return {
      totalUsers: adminUsers.filter((u) => (u.role || '').toUpperCase() === 'USER').length,
      totalRides: adminRides.filter((r) => !['cancelled', 'completed'].includes((r.status || '').toLowerCase())).length,
      pendingVehicles: adminVehicles.filter((v) => getVehicleVerificationStatus(v) === 'pending_verification').length,
      pendingDocs: adminDocs.filter((d) => ['pending', 'pending_verification'].includes(String(d.status || '').toLowerCase())).length,
      openComplaints: bookingStats.openComplaints ?? 0,
      totalBookings: bookingStats.totalBookings ?? 0,
    }
  }
  await delay()
  const active = activeRides()
  return {
    totalUsers: users.filter((u) => u.role === 'user').length,
    totalRides: active.filter((r) => !['cancelled', 'completed'].includes(r.status)).length,
    pendingVehicles: vehicles.filter((v) => getVehicleVerificationStatus(v) === 'pending_verification').length,
    pendingDocs: documents.filter((d) => ['pending', 'pending_verification'].includes(String(d.status || '').toLowerCase())).length,
    openComplaints: complaints.filter((c) => c.status === 'open').length,
    totalBookings: load('bookings', []).length,
  }
}
