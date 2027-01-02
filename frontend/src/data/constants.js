export const CITIES = [
  'Pune', 'Mumbai', 'Nashik', 'Nagpur', 'Bengaluru', 'Hyderabad', 'Delhi',
  'Ahmedabad', 'Surat', 'Jaipur', 'Indore', 'Kolhapur', 'Solapur', 'Aurangabad',
  'Goa', 'Satara', 'Lonavala', 'Shirdi', 'Mysuru', 'Chandigarh',
]

export const COUNTRIES = [
  { code: 'IN', label: 'India', flag: '🇮🇳', currency: '₹' },
  { code: 'AE', label: 'UAE', flag: '🇦🇪', currency: 'AED' },
  { code: 'SG', label: 'Singapore', flag: '🇸🇬', currency: 'S$' },
  { code: 'GB', label: 'United Kingdom', flag: '🇬🇧', currency: '£' },
]

export const POPULAR_ROUTES = [
  { from: 'Pune', to: 'Mumbai', price: 450, duration: '3h 30m', kind: 'carpool' },
  { from: 'Pune', to: 'Lonavala', price: 250, duration: '1h 40m', kind: 'bikepool' },
  { from: 'Mumbai', to: 'Nashik', price: 550, duration: '4h', kind: 'carpool' },
  { from: 'Bengaluru', to: 'Mysuru', price: 350, duration: '3h 20m', kind: 'carpool' },
  { from: 'Delhi', to: 'Chandigarh', price: 900, duration: '5h', kind: 'carpool' },
  { from: 'Mumbai', to: 'Lonavala', price: 350, duration: '2h 10m', kind: 'bikepool' },
]

export const AMENITIES = [
  'AC',
  'Power outlets',
  'Charging point',
  'No smoking',
  'Pet friendly',
  'Music',
  'Extra luggage',
  'Max 2 in back seat',
  'Instant booking',
  'Female only',
  'Quick stops',
]

export const BENEFITS = [
  {
    title: 'Cut travel costs fairly',
    body: 'Split petrol, diesel, and highway tolls with co-travellers heading your way — save up to 60% compared to solo drives or cabs.',
    icon: 'wallet',
  },
  {
    title: 'Car & bike options',
    body: 'Choose comfortable highway carpools for groups or nimble bikepools for quick solo commutes and weekend ghat rides.',
    icon: 'car',
  },
  {
    title: 'One unified account',
    body: 'Offer rides when you drive and request seats when you ride. Manage everything from a single trusted YATRIO profile.',
    icon: 'users',
  },
  {
    title: 'Verified & community-rated',
    body: 'Every driver verifies their driving licence, RC and insurance. Transparent two-way ratings keep every trip respectful.',
    icon: 'shield',
  },
]

export const NOTIFICATIONS = [
  { id: 'n1', title: 'Ride reminder', body: 'Your ride to Mumbai starts soon. Be ready at the Wakad Bridge pickup point.', time: '2 hours ago', unread: true },
  { id: 'n2', title: 'Booking confirmed', body: 'Priya Sharma accepted your seat request on the Pune to Mumbai ride.', time: 'Yesterday', unread: true },
  { id: 'n3', title: 'Document verified', body: 'Your driving licence has been verified by the YATRIO trust team.', time: '2 days ago', unread: false },
  { id: 'n4', title: 'New review', body: 'Arjun Rao left you a 5-star review. Thank you for riding safely!', time: '3 days ago', unread: false },
]

export const MESSAGES = [
  { id: 'm1', person: 'Priya Sharma', avatar: 'https://i.pravatar.cc/100?img=47', last: 'Sure, I will be at Wakad bridge at 6:50 am.', time: '9:12 am', unread: true },
  { id: 'm2', person: 'Arjun Rao', avatar: 'https://i.pravatar.cc/100?img=12', last: 'Is there space for one backpack?', time: 'Yesterday', unread: false },
  { id: 'm3', person: 'Neha Kulkarni', avatar: 'https://i.pravatar.cc/100?img=32', last: 'Thanks for the ride, it was smooth!', time: 'Mon', unread: false },
]

export const FAQS = [
  { q: 'What is YATRIO?', a: 'YATRIO connects drivers and riders going the same way across the world. Whether you prefer a carpool or a bikepool, everyone shares the travel cost fairly so trips are cheaper, greener, and friendlier.' },
  { q: 'Do I need separate accounts to drive and travel?', a: 'No. YATRIO uses a single unified account. You can search and request seats as a passenger, add your vehicle, and offer rides as a driver from the exact same profile.' },
  { q: 'How do booking requests work?', a: 'When you request seats on a ride, the booking starts as Pending. The driver reviews your profile and rating and either Accepts (Confirmed) or Rejects your request. Seats are reserved only once confirmed.' },
  { q: 'How is the price per seat decided?', a: 'Drivers suggest a fair cost-sharing contribution per passenger to cover fuel and highway tolls — never for commercial profit. You always see the full per-seat fare before sending a request.' },
  { q: 'Can I offer or book a bikepool ride?', a: 'Yes. Both cars and bikes are supported in Search Ride and Offer a Ride. Carpool rides carry multiple passengers based on vehicle capacity; bikepool rides carry exactly one pillion passenger.' },
  { q: 'How do I settle the fare?', a: 'Settle your shared travel contribution directly with your driver at the start or end of the ride (cash or your preferred payment app). YATRIO does not charge online payment fees or hold funds.' },
  { q: 'Is YATRIO safe to use?', a: 'Drivers submit driving licence, RC, and insurance details for vehicle approval before offering rides. You can inspect vehicle details, ratings, and reviews before booking, and report any concern directly.' },
  { q: 'Do you allow parcels or goods delivery?', a: 'No. YATRIO is strictly for people travelling together. Sending unaccompanied parcels, packages, or commercial goods is not allowed.' },
]

export const HOW_IT_WORKS_STEPS = [
  { title: 'Search car or bike rides', body: 'Enter your origin, destination, date, and number of passengers. Compare carpools and bikepools, ratings, pickup points, and fair per-seat fares.', icon: 'search' },
  { title: 'Request your seat', body: 'Review driver profiles, vehicle details, and ride preferences. Send a booking request in one click with zero online payment friction.', icon: 'shield' },
  { title: 'Driver confirms', body: 'Your driver reviews your request and accepts or rejects it. Once confirmed, your seats are held and you receive pickup instructions.', icon: 'car' },
  { title: 'Travel & share the cost', body: 'Meet at the agreed pickup point, enjoy a smooth journey together, split fuel and tolls directly, and leave a rating after the trip.', icon: 'route' },
]
