import { describe, it, expect } from 'vitest'
import { buildSeatMap, isValidSeat } from '../../src/utils/seats.js'
import { generatePnr } from '../../src/utils/pnr.js'

describe('Seats and PNR utilities (Unit)', () => {
  it('builds a complete cabin seat layout with cabin classes and exit-row fees', () => {
    const seats = buildSeatMap(12)
    expect(seats).toHaveLength(72)
    expect(seats.find((s) => s.id === '1A')).toMatchObject({
      cabin: 'business',
      extraLegroom: true,
      fee: 25,
    })
    expect(seats.find((s) => s.id === '3C')).toMatchObject({
      cabin: 'premium',
      extraLegroom: false,
      fee: 0,
    })
    expect(seats.find((s) => s.id === '5D')).toMatchObject({
      cabin: 'economy',
      extraLegroom: true,
      fee: 25,
    })
  })

  it('validates seat identifiers against cabin bounds', () => {
    expect(isValidSeat('1A', 12)).toBe(true)
    expect(isValidSeat('12F', 12)).toBe(true)
    expect(isValidSeat('13A', 12)).toBe(false)
    expect(isValidSeat('5Z', 12)).toBe(false)
    expect(isValidSeat('', 12)).toBe(false)
  })

  it('generates unambiguous 6-character PNR codes without 0/O/1/I', () => {
    const codes = new Set()
    for (let i = 0; i < 50; i += 1) {
      const code = generatePnr(6)
      expect(code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/)
      codes.add(code)
    }
    expect(codes.size).toBeGreaterThan(45)
  })
})
