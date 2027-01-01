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
    id: 'r12', driverId: 'u3', vehicleId: 'v3', kind: 'carpool', countryCode: 'IN',
    from: 'Pune', to: 'Mumbai', fromPoint: 'Kharadi, Pune', toPoint: 'Powai, Mumbai',
    date: day(0), time: '18:30', seatsTotal: 4, seatsBooked: 4,
    pricePerSeat: 480, distanceKm: 152, durationMins: 220, amenities: ['AC', 'Music'],
    note: 'Evening ride, full car today.',
  },
  // Afghanistan demo rides
  {
    id: 'r_af1', driverId: 'u3', vehicleId: 'v3', kind: 'carpool', countryCode: 'AF',
    from: 'Kabul', to: 'Jalalabad', fromPoint: 'Pul-e-Charkhi, Kabul', toPoint: 'City Center, Jalalabad',
    fromMeta: { state: 'Kabul', countryCode: 'AF', lat: 34.5553, lon: 69.2075 },
    toMeta: { state: 'Nangarhar', countryCode: 'AF', lat: 34.4265, lon: 70.4515 },
    date: day(1), time: '07:30', seatsTotal: 4, seatsBooked: 1,
    pricePerSeat: 450, distanceKm: 150, durationMins: 190, amenities: ['AC', 'Extra luggage'],
    note: 'Daytime departure via highway. One brief tea stop.',
  },
  {
    id: 'r_af2', driverId: 'u1', vehicleId: 'v1', kind: 'carpool', countryCode: 'AF',
    from: 'Kabul', to: 'Mazar-i-Sharif', fromPoint: 'Karte Parwan, Kabul', toPoint: 'Blue Mosque Square, Mazar-i-Sharif',
    fromMeta: { state: 'Kabul', countryCode: 'AF', lat: 34.5553, lon: 69.2075 },
    toMeta: { state: 'Balkh', countryCode: 'AF', lat: 36.709, lon: 67.1109 },
    date: day(2), time: '06:00', seatsTotal: 4, seatsBooked: 2,
    pricePerSeat: 1100, distanceKm: 425, durationMins: 450, amenities: ['AC', 'Extra luggage'],
    note: 'Early start through Salang Tunnel.',
  },
  // Pakistan demo rides
  {
    id: 'r_pk1', driverId: 'u3', vehicleId: 'v3', kind: 'carpool', countryCode: 'PK',
    from: 'Lahore', to: 'Islamabad', fromPoint: 'Thokar Niaz Baig, Lahore', toPoint: 'F-7 Markaz, Islamabad',
    fromMeta: { state: 'Punjab', countryCode: 'PK', lat: 31.5204, lon: 74.3587 },
    toMeta: { state: 'Islamabad Capital Territory', countryCode: 'PK', lat: 33.6844, lon: 73.0479 },
    date: day(1), time: '08:00', seatsTotal: 4, seatsBooked: 1,
    pricePerSeat: 1800, distanceKm: 375, durationMins: 270, amenities: ['AC', 'Music', 'Charging point'],
    note: 'Smooth M-2 motorway trip with one rest stop at Bhera.',
  },
  {
    id: 'r_pk2', driverId: 'u4', vehicleId: 'v4', kind: 'carpool', countryCode: 'PK',
    from: 'Karachi', to: 'Hyderabad', fromPoint: 'Gulshan-e-Iqbal, Karachi', toPoint: 'Qasimabad, Hyderabad',
    fromMeta: { state: 'Sindh', countryCode: 'PK', lat: 24.8607, lon: 67.0011 },
    toMeta: { state: 'Sindh', countryCode: 'PK', lat: 25.396, lon: 68.3578 },
    date: day(2), time: '09:30', seatsTotal: 3, seatsBooked: 0,
    pricePerSeat: 950, distanceKm: 165, durationMins: 150, amenities: ['AC'],
    note: 'Direct ride via M-9 motorway.',
  },
  // United States demo rides
  {
    id: 'r_us1', driverId: 'u3', vehicleId: 'v3', kind: 'carpool', countryCode: 'US',
    from: 'Los Angeles', to: 'San Diego', fromPoint: 'Downtown LA', toPoint: 'Gaslamp Quarter, San Diego',
    fromMeta: { state: 'California', countryCode: 'US', lat: 34.0522, lon: -118.2437 },
    toMeta: { state: 'California', countryCode: 'US', lat: 32.7157, lon: -117.1611 },
    date: day(1), time: '09:00', seatsTotal: 4, seatsBooked: 1,
    pricePerSeat: 22, distanceKm: 195, durationMins: 135, amenities: ['AC', 'Music', 'Charging point'],
    note: 'Smooth morning drive down I-5.',
  },
  {
    id: 'r_us2', driverId: 'u1', vehicleId: 'v1', kind: 'carpool', countryCode: 'US',
    from: 'Austin', to: 'Houston', fromPoint: 'Congress Ave, Austin', toPoint: 'Midtown, Houston',
    fromMeta: { state: 'Texas', countryCode: 'US', lat: 30.2672, lon: -97.7431 },
    toMeta: { state: 'Texas', countryCode: 'US', lat: 29.7604, lon: -95.3698 },
    date: day(2), time: '14:30', seatsTotal: 3, seatsBooked: 0,
    pricePerSeat: 28, distanceKm: 265, durationMins: 170, amenities: ['AC', 'Extra luggage'],
    note: 'One quick coffee stop on the way.',
  },
  {
    id: 'r_us3', driverId: 'u4', vehicleId: 'v4', kind: 'carpool', countryCode: 'US',
    from: 'Seattle', to: 'Portland', fromPoint: 'Capitol Hill, Seattle', toPoint: 'Pearl District, Portland',
    fromMeta: { state: 'Washington', countryCode: 'US', lat: 47.6062, lon: -122.3321 },
    toMeta: { state: 'Oregon', countryCode: 'US', lat: 45.5152, lon: -122.6784 },
    date: day(3), time: '08:00', seatsTotal: 3, seatsBooked: 1,
    pricePerSeat: 30, distanceKm: 280, durationMins: 190, amenities: ['AC', 'Music'],
    note: 'Weekend trip south along I-5.',
  },
  // United Kingdom demo rides
  {
    id: 'r_gb1', driverId: 'u3', vehicleId: 'v3', kind: 'carpool', countryCode: 'GB',
    from: 'London', to: 'Oxford', fromPoint: 'Paddington, London', toPoint: 'Oxford Rail Station',
    fromMeta: { state: 'England', countryCode: 'GB', lat: 51.5072, lon: -0.1276 },
    toMeta: { state: 'England', countryCode: 'GB', lat: 51.752, lon: -1.2577 },
    date: day(1), time: '08:30', seatsTotal: 3, seatsBooked: 1,
    pricePerSeat: 14, distanceKm: 95, durationMins: 95, amenities: ['AC', 'Charging point'],
    note: 'Leaving promptly from Paddington.',
  },
  {
    id: 'r_gb2', driverId: 'u1', vehicleId: 'v1', kind: 'carpool', countryCode: 'GB',
    from: 'Manchester', to: 'Liverpool', fromPoint: 'Piccadilly, Manchester', toPoint: 'Lime Street, Liverpool',
    fromMeta: { state: 'England', countryCode: 'GB', lat: 53.4808, lon: -2.2426 },
    toMeta: { state: 'England', countryCode: 'GB', lat: 53.4084, lon: -2.9916 },
    date: day(2), time: '10:00', seatsTotal: 4, seatsBooked: 2,
    pricePerSeat: 9, distanceKm: 56, durationMins: 55, amenities: ['Music'],
    note: 'Direct ride via M62.',
  },
  {
    id: 'r_gb3', driverId: 'u4', vehicleId: 'v4', kind: 'bikepool', countryCode: 'GB',
    from: 'London', to: 'Brighton', fromPoint: 'Clapham Junction, London', toPoint: 'Brighton Pier',
    fromMeta: { state: 'England', countryCode: 'GB', lat: 51.5072, lon: -0.1276 },
    toMeta: { state: 'England', countryCode: 'GB', lat: 50.8225, lon: -0.1372 },
    date: day(4), time: '09:00', seatsTotal: 1, seatsBooked: 0,
    pricePerSeat: 12, distanceKm: 86, durationMins: 100, amenities: [],
    note: 'Scenic coastal ride. Spare helmet available.',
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

// Bookings made by passengers across all five statuses.
export const bookings = [
  { id: 'b1', rideId: 'r1', userId: 'u1', seats: 1, total: 450, status: 'confirmed', createdAt: day(-1) },
  { id: 'b2', rideId: 'r7', userId: 'u1', seats: 1, total: 500, status: 'cancelled', createdAt: day(-2) },
  { id: 'b3', rideId: 'r2', userId: 'u5', seats: 1, total: 250, status: 'pending', createdAt: day(0) },
  { id: 'b4', rideId: 'r1', userId: 'u4', seats: 1, total: 450, status: 'confirmed', createdAt: day(0) },
  { id: 'b5', rideId: 'r3', userId: 'u5', seats: 1, total: 400, status: 'pending', createdAt: day(0) },
  { id: 'b6', rideId: 'r8', userId: 'u4', seats: 1, total: 350, status: 'rejected', createdAt: day(-1) },
  { id: 'b7', rideId: 'r12', userId: 'u1', seats: 1, total: 480, status: 'completed', createdAt: day(-6) },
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
