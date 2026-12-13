import { describe, it, expect } from 'vitest'
import { calculateBookingPrice, getSeatFee } from '../../src/utils/pricing.js'

describe('Pricing utilities (Unit)', () => {
  it('calculates one-way adult base fare and 12% taxes accurately', () => {
    const result = calculateBookingPrice({
      unitFare: 200,
      tripType: 'oneway',
      passengers: [{ type: 'adult' }],
    })

    expect(result.baseFare).toBe(200)
    expect(result.taxes).toBe(24)
    expect(result.seatFees).toBe(0)
    expect(result.discount).toBe(0)
    expect(result.total).toBe(224)
  })

  it('applies round-trip multiplier and child/infant passenger discounts', () => {
    const result = calculateBookingPrice({
      unitFare: 200,
      tripType: 'round',
      passengers: [{ type: 'adult' }, { type: 'child' }, { type: 'infant' }],
    })

    // 200*1.85 + 200*0.75*1.85 + 200*0.15*1.85 = 370 + 277.5 + 55.5 = 703
    expect(result.baseFare).toBe(703)
    expect(result.taxes).toBe(84)
    expect(result.total).toBe(787)
  })

  it('charges $25 extra-legroom fees for rows 1 and 5 only', () => {
    expect(getSeatFee('1A')).toBe(25)
    expect(getSeatFee('5F')).toBe(25)
    expect(getSeatFee('6A')).toBe(0)
    expect(getSeatFee('invalid')).toBe(0)
  })

  it('applies percentage and fixed promo codes correctly', () => {
    const pct = calculateBookingPrice({
      unitFare: 400,
      tripType: 'oneway',
      passengers: [{ type: 'adult' }],
      seats: ['5A'],
      promoCode: 'skyway10',
    })
    expect(pct.appliedPromo).toBe('SKYWAY10')
    expect(pct.discount).toBe(40)
    expect(pct.seatFees).toBe(25)
    expect(pct.total).toBe(400 + 48 + 25 - 40)

    const fixed = calculateBookingPrice({
      unitFare: 300,
      tripType: 'oneway',
      passengers: [{ type: 'adult' }],
      promoCode: 'WELCOME50',
    })
    expect(fixed.discount).toBe(50)
    expect(fixed.total).toBe(300 + 36 - 50)
  })

  it('throws an error for non-positive fares', () => {
    expect(() => calculateBookingPrice({ unitFare: 0 })).toThrow()
    expect(() => calculateBookingPrice({ unitFare: -50 })).toThrow()
  })
})
