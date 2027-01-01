// Country-specific popular routes keyed strictly by ISO 3166-1 alpha-2 code.
// Countries without listed routes show an honest empty message — never another country's routes.
export const POPULAR_ROUTES_BY_COUNTRY = {
  IN: [
    { from: 'Pune', to: 'Mumbai', price: 450, duration: '3h 30m', kind: 'carpool', countryCode: 'IN' },
    { from: 'Pune', to: 'Lonavala', price: 250, duration: '1h 40m', kind: 'bikepool', countryCode: 'IN' },
    { from: 'Mumbai', to: 'Nashik', price: 550, duration: '4h', kind: 'carpool', countryCode: 'IN' },
    { from: 'Bengaluru', to: 'Mysuru', price: 350, duration: '3h 20m', kind: 'carpool', countryCode: 'IN' },
    { from: 'Delhi', to: 'Chandigarh', price: 900, duration: '5h', kind: 'carpool', countryCode: 'IN' },
    { from: 'Mumbai', to: 'Lonavala', price: 350, duration: '2h 10m', kind: 'bikepool', countryCode: 'IN' },
  ],
  AF: [
    { from: 'Kabul', to: 'Jalalabad', price: 450, duration: '3h 10m', kind: 'carpool', countryCode: 'AF' },
    { from: 'Kabul', to: 'Mazar-i-Sharif', price: 1100, duration: '7h 30m', kind: 'carpool', countryCode: 'AF' },
    { from: 'Herat', to: 'Kandahar', price: 1400, duration: '8h', kind: 'carpool', countryCode: 'AF' },
  ],
  PK: [
    { from: 'Lahore', to: 'Islamabad', price: 1800, duration: '4h 30m', kind: 'carpool', countryCode: 'PK' },
    { from: 'Karachi', to: 'Hyderabad', price: 950, duration: '2h 30m', kind: 'carpool', countryCode: 'PK' },
    { from: 'Islamabad', to: 'Peshawar', price: 1100, duration: '2h 40m', kind: 'carpool', countryCode: 'PK' },
  ],
  US: [
    { from: 'Los Angeles', to: 'San Diego', price: 22, duration: '2h 15m', kind: 'carpool', countryCode: 'US' },
    { from: 'Austin', to: 'Houston', price: 28, duration: '2h 50m', kind: 'carpool', countryCode: 'US' },
    { from: 'Seattle', to: 'Portland', price: 30, duration: '3h 10m', kind: 'carpool', countryCode: 'US' },
    { from: 'Boston', to: 'New York', price: 38, duration: '4h 15m', kind: 'carpool', countryCode: 'US' },
  ],
  GB: [
    { from: 'London', to: 'Oxford', price: 14, duration: '1h 35m', kind: 'carpool', countryCode: 'GB' },
    { from: 'Manchester', to: 'Liverpool', price: 9, duration: '55m', kind: 'carpool', countryCode: 'GB' },
    { from: 'Edinburgh', to: 'Glasgow', price: 11, duration: '1h 10m', kind: 'carpool', countryCode: 'GB' },
    { from: 'London', to: 'Brighton', price: 12, duration: '1h 40m', kind: 'bikepool', countryCode: 'GB' },
  ],
}

export function getPopularRoutesForCountry(countryCode) {
  const code = (countryCode || 'IN').toUpperCase()
  if (code === 'ALL') {
    return [
      POPULAR_ROUTES_BY_COUNTRY.IN[0],
      POPULAR_ROUTES_BY_COUNTRY.AF[0],
      POPULAR_ROUTES_BY_COUNTRY.PK[0],
      POPULAR_ROUTES_BY_COUNTRY.US[0],
      POPULAR_ROUTES_BY_COUNTRY.GB[0],
      POPULAR_ROUTES_BY_COUNTRY.IN[1],
    ]
  }
  return POPULAR_ROUTES_BY_COUNTRY[code] || []
}
