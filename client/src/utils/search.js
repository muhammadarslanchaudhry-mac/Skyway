import { addDays, toInputDate } from './format.js'
import { passengerLimits } from '../data/flights.js'

// One place that defines what a flight search looks like, so the search form,
// the deal links and the results page all read and write the same URL format.

export function defaultSearch() {
  const today = new Date()
  return {
    tripType: 'round',
    from: 'LHE',
    to: '',
    departDate: toInputDate(addDays(today, 14)),
    returnDate: toInputDate(addDays(today, 21)),
    adults: 1,
    children: 0,
    infants: 0,
    cabin: 'economy',
  }
}

function clampCount(value, { min, max }) {
  const number = Number.parseInt(value, 10)
  if (Number.isNaN(number)) return min
  return Math.min(Math.max(number, min), max)
}

export function searchToQuery(search) {
  const params = new URLSearchParams({
    trip: search.tripType,
    from: search.from,
    to: search.to,
    depart: search.departDate,
    adults: String(search.adults),
    children: String(search.children),
    infants: String(search.infants),
    cabin: search.cabin,
  })
  if (search.tripType === 'round' && search.returnDate) {
    params.set('return', search.returnDate)
  }
  return params.toString()
}

export function searchFromParams(params) {
  const defaults = defaultSearch()
  const tripType = params.get('trip') === 'oneway' ? 'oneway' : 'round'

  return {
    tripType,
    from: params.get('from') ?? defaults.from,
    to: params.get('to') ?? defaults.to,
    departDate: params.get('depart') ?? defaults.departDate,
    returnDate: tripType === 'round' ? (params.get('return') ?? defaults.returnDate) : '',
    adults: clampCount(params.get('adults') ?? 1, passengerLimits.adults),
    children: clampCount(params.get('children') ?? 0, passengerLimits.children),
    infants: clampCount(params.get('infants') ?? 0, passengerLimits.infants),
    cabin: params.get('cabin') ?? defaults.cabin,
  }
}

export function passengerSummary({ adults, children, infants }) {
  const parts = [`${adults} ${adults === 1 ? 'Adult' : 'Adults'}`]
  if (children) parts.push(`${children} ${children === 1 ? 'Child' : 'Children'}`)
  if (infants) parts.push(`${infants} ${infants === 1 ? 'Infant' : 'Infants'}`)
  return parts.join(', ')
}
