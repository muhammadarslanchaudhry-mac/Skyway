import { describe, it, expect } from 'vitest'
import { formatDuration, formatPrice, statusBadgeClass } from '../utils/format.js'
import { estimateBookingPrice, getSeatFee } from '../utils/pricing.js'
import { passengerSummary, searchFromParams, searchToQuery } from '../utils/search.js'

describe('Frontend Utility Functions (Unit)', () => {
  it('formats currency prices and flight durations cleanly', () => {
    expect(formatPrice(348)).toBe('$348')
    expect(formatPrice(1290)).toBe('$1,290')
    expect(formatDuration(210)).toBe('3h 30m')
    expect(formatDuration(120)).toBe('2h')
    expect(statusBadgeClass('Delayed')).toContain('amber')
    expect(statusBadgeClass('Cancelled')).toContain('danger')
  })

  it('serialises and parses search URL query parameters consistently', () => {
    const query = searchToQuery({
      tripType: 'round',
      from: 'LHE',
      to: 'IST',
      departDate: '2027-02-10',
      returnDate: '2027-02-17',
      adults: 2,
      children: 1,
      infants: 0,
      cabin: 'premium',
    })

    const parsed = searchFromParams(new URLSearchParams(query))
    expect(parsed.from).toBe('LHE')
    expect(parsed.to).toBe('IST')
    expect(parsed.adults).toBe(2)
    expect(parsed.children).toBe(1)
    expect(parsed.cabin).toBe('premium')
    expect(passengerSummary(parsed)).toBe('2 Adults, 1 Child')
  })

  it('estimates fare totals with seat fees and promo codes matching backend rules', () => {
    expect(getSeatFee('5A')).toBe(25)
    expect(getSeatFee('8C')).toBe(0)

    const estimate = estimateBookingPrice({
      unitFare: 300,
      tripType: 'oneway',
      adults: 1,
      children: 0,
      infants: 0,
      seats: ['5A'],
      promoCode: 'SKYWAY10',
    })
    expect(estimate.baseFare).toBe(300)
    expect(estimate.taxes).toBe(36)
    expect(estimate.seatFees).toBe(25)
    expect(estimate.discount).toBe(30)
    expect(estimate.total).toBe(331)
  })
})
