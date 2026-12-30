export const CITIES = [
  'Pune', 'Mumbai', 'Nashik', 'Nagpur', 'Bengaluru', 'Hyderabad', 'Delhi',
  'Ahmedabad', 'Surat', 'Jaipur', 'Indore', 'Kolhapur', 'Solapur', 'Aurangabad',
  'Goa', 'Satara', 'Lonavala', 'Shirdi', 'Mysuru', 'Chandigarh',
]

export const AMENITIES = ['AC', 'Music', 'Pet friendly', 'Extra luggage', 'Charging point', 'Female only']

export const NOTIFICATIONS = [
  { id: 'n1', title: 'Ride reminder', body: 'Your ride to Mumbai starts in 6 hours. Be ready at the pickup point.', time: '2 hours ago', unread: true },
  { id: 'n2', title: 'Booking confirmed', body: 'Priya Sharma confirmed your booking on the Pune to Lonavala ride.', time: 'Yesterday', unread: true },
  { id: 'n3', title: 'Document verified', body: 'Your driving licence has been approved by the MULUKH team.', time: '2 days ago', unread: false },
  { id: 'n4', title: 'New review', body: 'Arjun Rao left you a 5 star review. Thank you for riding safe!', time: '3 days ago', unread: false },
]

export const MESSAGES = [
  { id: 'm1', person: 'Priya Sharma', avatar: 'https://i.pravatar.cc/100?img=47', last: 'Sure, I will be at Wakad bridge at 7:45 am.', time: '9:12 am', unread: true },
  { id: 'm2', person: 'Arjun Rao', avatar: 'https://i.pravatar.cc/100?img=12', last: 'Is there space for one bag?', time: 'Yesterday', unread: false },
  { id: 'm3', person: 'Neha Kulkarni', avatar: 'https://i.pravatar.cc/100?img=32', last: 'Thanks for the ride, it was great!', time: 'Mon', unread: false },
]

export const FAQS = [
  { q: 'What is MULUKH?', a: 'MULUKH connects drivers going your way with passengers who need a seat. Everyone shares the travel cost, so trips become cheaper, greener and friendlier.' },
  { q: 'How is the price decided?', a: 'Drivers set a per seat contribution. It covers fuel and tolls, never a profit. The price is shown before you book, with no hidden fees.' },
  { q: 'Is it safe to travel with strangers?', a: 'Every driver verifies their licence and vehicle papers before publishing rides. You can see reviews from past rides, chat in the app and report any ride with one tap.' },
  { q: 'Can I book more than one seat?', a: 'Yes, for a car you can book up to the seats the driver has left. A bikepool has exactly one passenger seat.' },
  { q: 'What happens if I cancel?', a: 'Cancel any time before the ride starts and the seats go back to the ride instantly. Demo payments are returned to your demo wallet.' },
  { q: 'Do you deliver parcels?', a: 'No. MULUKH is only for people travelling together. We do not carry goods, parcels or packages.' },
  { q: 'Does it cost money to publish a ride?', a: 'No, publishing a ride is free. Passengers contribute to travel cost when they book.' },
]

export const HOW_IT_WORKS_STEPS = [
  { title: 'Search your route', body: 'Enter where you are and where you want to go. Pick carpool or bikepool and see rides along your way.', icon: 'search' },
  { title: 'Pick a ride or publish one', body: 'Compare prices, timings and reviews. Driving instead? Publish your ride in two minutes and let seats fill up.', icon: 'car' },
  { title: 'Book and pay safely', body: 'Reserve your seat with a simple demo payment. Your seats are held instantly and the driver is notified.', icon: 'shield' },
  { title: 'Travel and share the cost', body: 'Meet your co-travellers, split the fuel money and arrive for a fraction of a solo trip.', icon: 'route' },
]
