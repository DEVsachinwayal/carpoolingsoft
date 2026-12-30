// Rides are dated relative to today so the demo always has fresh rides.
const day = (offset) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toISOString().slice(0, 10)
}

export const rides = [
  {
    id: 'r1', driverId: 'u3', vehicleId: 'v3', kind: 'carpool',
    from: 'Pune', to: 'Mumbai', fromPoint: 'Wakad Bridge, Pune', toPoint: 'Bandra East, Mumbai',
    date: day(1), time: '07:00', seatsTotal: 4, seatsBooked: 2,
    pricePerSeat: 450, distanceKm: 148, durationMins: 210, amenities: ['AC', 'Music', 'Charging point'],
    note: 'Leaving sharp from Wakad. One quick chai break at Lonavala.',
  },
  {
    id: 'r2', driverId: 'u4', vehicleId: 'v4', kind: 'bikepool',
    from: 'Pune', to: 'Lonavala', fromPoint: 'Shivaji Nagar, Pune', toPoint: 'Bhushi Dam, Lonavala',
    date: day(2), time: '06:30', seatsTotal: 1, seatsBooked: 0,
    pricePerSeat: 250, distanceKm: 64, durationMins: 100, amenities: ['Extra luggage'],
    note: 'Early morning ride, sunrise at Lion Point if we are quick.',
  },
  {
    id: 'r3', driverId: 'u1', vehicleId: 'v1', kind: 'carpool',
    from: 'Mumbai', to: 'Pune', fromPoint: 'Dadar East, Mumbai', toPoint: 'Kothrud, Pune',
    date: day(3), time: '16:00', seatsTotal: 4, seatsBooked: 1,
    pricePerSeat: 400, distanceKm: 150, durationMins: 200, amenities: ['AC', 'Music'],
    note: 'Back to Pune before dinner. Music up, windows down.',
  },
  {
    id: 'r4', driverId: 'u3', vehicleId: 'v3', kind: 'carpool',
    from: 'Mumbai', to: 'Nashik', fromPoint: 'Thane Ghodbunder, Mumbai', toPoint: 'CBS, Nashik',
    date: day(1), time: '09:30', seatsTotal: 4, seatsBooked: 0,
    pricePerSeat: 550, distanceKm: 165, durationMins: 240, amenities: ['AC', 'Extra luggage'],
    note: 'Wine country here we come. Space for 2 bags.',
  },
  {
    id: 'r5', driverId: 'u4', vehicleId: 'v4', kind: 'bikepool',
    from: 'Pune', to: 'Mumbai', fromPoint: 'Chandni Chowk, Pune', toPoint: 'Andheri West, Mumbai',
    date: day(4), time: '05:30', seatsTotal: 1, seatsBooked: 0,
    pricePerSeat: 700, distanceKm: 148, durationMins: 260, amenities: [],
    note: 'Dawn run on the expressway. Only for confident riders as pillion.',
  },
  {
    id: 'r6', driverId: 'u1', vehicleId: 'v2', kind: 'bikepool',
    from: 'Pune', to: 'Shirdi', fromPoint: 'Baner, Pune', toPoint: 'Shirdi Temple Gate',
    date: day(5), time: '06:00', seatsTotal: 1, seatsBooked: 1,
    pricePerSeat: 600, distanceKm: 185, durationMins: 280, amenities: [],
    note: 'Temple trip. We leave early to beat traffic.',
  },
  {
    id: 'r7', driverId: 'u3', vehicleId: 'v3', kind: 'carpool',
    from: 'Pune', to: 'Nashik', fromPoint: 'Aundh, Pune', toPoint: 'College Road, Nashik',
    date: day(6), time: '08:00', seatsTotal: 4, seatsBooked: 3,
    pricePerSeat: 500, distanceKm: 210, durationMins: 300, amenities: ['AC', 'Charging point'],
    note: 'Grapes and vineyards route.',
  },
  {
    id: 'r8', driverId: 'u1', vehicleId: 'v1', kind: 'carpool',
    from: 'Bengaluru', to: 'Mysuru', fromPoint: 'Indiranagar, Bengaluru', toPoint: 'Mysuru Palace',
    date: day(2), time: '15:00', seatsTotal: 4, seatsBooked: 2,
    pricePerSeat: 350, distanceKm: 145, durationMins: 200, amenities: ['AC', 'Music', 'Pet friendly'],
    note: 'Weekend getaway. Friendly dog on board, let me know about allergies.',
  },
  {
    id: 'r9', driverId: 'u4', vehicleId: 'v4', kind: 'bikepool',
    from: 'Pune', to: 'Lonavala', fromPoint: 'Karve Nagar, Pune', toPoint: 'Tiger Point, Lonavala',
    date: day(7), time: '07:00', seatsTotal: 1, seatsBooked: 0,
    pricePerSeat: 300, distanceKm: 66, durationMins: 110, amenities: [],
    note: 'Sunday morning ghat ride.',
  },
  {
    id: 'r10', driverId: 'u3', vehicleId: 'v3', kind: 'carpool',
    from: 'Delhi', to: 'Chandigarh', fromPoint: 'Dwarka, Delhi', toPoint: 'Sector 17, Chandigarh',
    date: day(8), time: '10:00', seatsTotal: 4, seatsBooked: 0,
    pricePerSeat: 900, distanceKm: 245, durationMins: 300, amenities: ['AC', 'Music', 'Extra luggage'],
    note: 'Highway cruise with a lunch stop at Murthal.',
  },
  {
    id: 'r11', driverId: 'u1', vehicleId: 'v2', kind: 'bikepool',
    from: 'Mumbai', to: 'Lonavala', fromPoint: 'Chembur, Mumbai', toPoint: 'Rajmachi View, Lonavala',
    date: day(3), time: '06:15', seatsTotal: 1, seatsBooked: 0,
    pricePerSeat: 350, distanceKm: 85, durationMins: 130, amenities: [],
    note: 'Monsoon mist and chai at the top.',
  },
  {
    id: 'r12', driverId: 'u3', vehicleId: 'v3', kind: 'carpool',
    from: 'Pune', to: 'Mumbai', fromPoint: 'Kharadi, Pune', toPoint: 'Powai, Mumbai',
    date: day(0), time: '18:30', seatsTotal: 4, seatsBooked: 4,
    pricePerSeat: 480, distanceKm: 152, durationMins: 220, amenities: ['AC', 'Music'],
    note: 'Evening ride, full car today.',
  },
]

export const completedRidesSeed = [
  { id: 'hist1', rideId: 'r12', userId: 'u1', role: 'passenger', date: day(-6), from: 'Pune', to: 'Mumbai', pricePaid: 450, partner: 'Priya Sharma' },
  { id: 'hist2', rideId: 'r3', userId: 'u1', role: 'driver', date: day(-10), from: 'Mumbai', to: 'Pune', pricePaid: 400, partner: 'Arjun Rao' },
]

// Reviews of drivers, written by passengers.
export const reviews = [
  { id: 'rv1', driverId: 'u3', authorId: 'u1', author: 'Demo User', rating: 5, text: 'Left on time, smooth driver, great playlist.', date: day(-5) },
  { id: 'rv2', driverId: 'u3', authorId: 'u4', author: 'Arjun Rao', rating: 4, text: 'Comfortable ride, a little traffic delay but fine.', date: day(-12) },
  { id: 'rv3', driverId: 'u4', authorId: 'u1', author: 'Demo User', rating: 5, text: 'Best way to reach Lonavala. Safe rider.', date: day(-8) },
  { id: 'rv4', driverId: 'u1', authorId: 'u3', author: 'Priya Sharma', rating: 5, text: 'Very polite and careful. Would ride again.', date: day(-9) },
  { id: 'rv5', driverId: 'u1', authorId: 'u5', author: 'Neha Kulkarni', rating: 4, text: 'Good ride overall, car was clean.', date: day(-14) },
]

// Bookings made by passengers.
export const bookings = [
  { id: 'b1', rideId: 'r1', userId: 'u1', seats: 1, total: 450, status: 'confirmed', createdAt: day(-1), paymentStatus: 'success' },
  { id: 'b2', rideId: 'r7', userId: 'u1', seats: 1, total: 500, status: 'cancelled', createdAt: day(-2), paymentStatus: 'refunded' },
  { id: 'b3', rideId: 'r2', userId: 'u5', seats: 1, total: 250, status: 'confirmed', createdAt: day(0), paymentStatus: 'success' },
  { id: 'b4', rideId: 'r1', userId: 'u4', seats: 1, total: 450, status: 'confirmed', createdAt: day(0), paymentStatus: 'success' },
]

// Complaints / reports for admin.
export const complaints = [
  { id: 'c1', rideId: 'r7', userId: 'u5', against: 'Priya Sharma', subject: 'Late pickup', message: 'Driver arrived 40 minutes late without informing.', status: 'open', createdAt: day(-1) },
  { id: 'c2', rideId: 'r1', userId: 'u4', against: 'Neha Kulkarni', subject: 'No show', message: 'Passenger did not turn up and did not cancel.', status: 'resolved', createdAt: day(-4) },
]

// Verified cities where MULUKH operates.
export const regionalAvailability = [
  { id: 'reg1', city: 'Pune', state: 'Maharashtra', active: true },
  { id: 'reg2', city: 'Mumbai', state: 'Maharashtra', active: true },
  { id: 'reg3', city: 'Nashik', state: 'Maharashtra', active: true },
  { id: 'reg4', city: 'Bengaluru', state: 'Karnataka', active: true },
  { id: 'reg5', city: 'Delhi', state: 'Delhi', active: true },
  { id: 'reg6', city: 'Chandigarh', state: 'Chandigarh', active: false },
  { id: 'reg7', city: 'Hyderabad', state: 'Telangana', active: false },
]
