// Demonstration data for SKYWAY. Airports are real; fares and offers are
// sample values for a university project and are not bookable.
// Flight listings for the results page are added in Stage 2.

export const airports = [
  { code: 'LHE', city: 'Lahore', country: 'Pakistan', name: 'Allama Iqbal International' },
  { code: 'KHI', city: 'Karachi', country: 'Pakistan', name: 'Jinnah International' },
  { code: 'ISB', city: 'Islamabad', country: 'Pakistan', name: 'Islamabad International' },
  { code: 'DXB', city: 'Dubai', country: 'United Arab Emirates', name: 'Dubai International' },
  { code: 'DOH', city: 'Doha', country: 'Qatar', name: 'Hamad International' },
  { code: 'JED', city: 'Jeddah', country: 'Saudi Arabia', name: 'King Abdulaziz International' },
  { code: 'IST', city: 'Istanbul', country: 'Türkiye', name: 'Istanbul Airport' },
  { code: 'LHR', city: 'London', country: 'United Kingdom', name: 'Heathrow' },
  { code: 'MAN', city: 'Manchester', country: 'United Kingdom', name: 'Manchester Airport' },
  { code: 'CDG', city: 'Paris', country: 'France', name: 'Charles de Gaulle' },
  { code: 'JFK', city: 'New York', country: 'United States', name: 'John F. Kennedy International' },
  { code: 'KUL', city: 'Kuala Lumpur', country: 'Malaysia', name: 'Kuala Lumpur International' },
  { code: 'SIN', city: 'Singapore', country: 'Singapore', name: 'Changi' },
]

export const cabinClasses = [
  { value: 'economy', label: 'Economy' },
  { value: 'premium', label: 'Premium Economy' },
  { value: 'business', label: 'Business' },
  { value: 'first', label: 'First Class' },
]

export const passengerLimits = {
  maxTotal: 9,
  adults: { min: 1, max: 9 },
  children: { min: 0, max: 8 },
  infants: { min: 0, max: 4 },
}

// Offers keep a fixed number of days from today, so the dates in each
// "Book this deal" link are always in the future.
export const featuredDeals = [
  {
    id: 'lhe-ist',
    from: 'LHE',
    to: 'IST',
    cabin: 'economy',
    departInDays: 21,
    stayNights: 7,
    price: 312,
    note: 'Return, 1 stop',
  },
  {
    id: 'khi-dxb',
    from: 'KHI',
    to: 'DXB',
    cabin: 'economy',
    departInDays: 10,
    stayNights: 4,
    price: 189,
    note: 'Return, non-stop',
  },
  {
    id: 'isb-lhr',
    from: 'ISB',
    to: 'LHR',
    cabin: 'premium',
    departInDays: 35,
    stayNights: 14,
    price: 948,
    note: 'Return, non-stop',
  },
  {
    id: 'lhe-kul',
    from: 'LHE',
    to: 'KUL',
    cabin: 'business',
    departInDays: 28,
    stayNights: 10,
    price: 1290,
    note: 'Return, 1 stop',
  },
]

export function getAirport(code) {
  return airports.find((airport) => airport.code === code)
}

export function getCabinLabel(value) {
  return cabinClasses.find((cabin) => cabin.value === value)?.label ?? 'Economy'
}
