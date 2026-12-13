export const PROMO_CODES = {
  SKYWAY10: { type: 'percent', value: 10, description: '10% off base fare' },
  STUDENT15: { type: 'percent', value: 15, description: '15% student discount' },
  WELCOME50: { type: 'fixed', value: 50, description: '$50 instant welcome savings' },
}

export const CABIN_MULTIPLIERS = {
  economy: 1,
  premium: 1.45,
  business: 2.35,
  first: 3.4,
}

export const TAX_RATE = 0.12

/**
 * Calculates itemized booking pricing for a flight and passenger manifest.
 */
export function calculateBookingPrice({
  unitFare,
  tripType = 'oneway',
  passengers = [],
  seats = [],
  promoCode = '',
}) {
  if (!Number.isFinite(unitFare) || unitFare <= 0) {
    throw new Error('Unit fare must be a positive number')
  }

  const tripMultiplier = tripType === 'round' ? 1.85 : 1
  const safePassengers = passengers.length > 0 ? passengers : [{ type: 'adult' }]

  let baseFare = 0
  for (const passenger of safePassengers) {
    const type = passenger.type ?? 'adult'
    if (type === 'child') {
      baseFare += unitFare * 0.75 * tripMultiplier
    } else if (type === 'infant') {
      baseFare += unitFare * 0.15 * tripMultiplier
    } else {
      baseFare += unitFare * tripMultiplier
    }
  }
  baseFare = Math.round(baseFare)

  const seatFees = seats.reduce((sum, seat) => sum + getSeatFee(seat), 0)
  const taxes = Math.round(baseFare * TAX_RATE)

  let discount = 0
  const normalizedCode = typeof promoCode === 'string' ? promoCode.trim().toUpperCase() : ''
  const promo = normalizedCode ? PROMO_CODES[normalizedCode] : null
  if (promo) {
    if (promo.type === 'percent') {
      discount = Math.round((baseFare * promo.value) / 100)
    } else {
      discount = Math.min(promo.value, baseFare)
    }
  }

  const total = Math.max(0, baseFare + taxes + seatFees - discount)

  return {
    baseFare,
    taxes,
    seatFees,
    discount,
    total,
    appliedPromo: promo ? normalizedCode : null,
  }
}

/**
 * Extra-legroom exit rows (rows 1 and 5) carry a $25 seat selection fee.
 */
export function getSeatFee(seatNumber) {
  if (!seatNumber || typeof seatNumber !== 'string') return 0
  const match = /^(\d+)([A-F])$/i.exec(seatNumber.trim())
  if (!match) return 0
  const row = Number.parseInt(match[1], 10)
  if (row === 1 || row === 5) return 25
  return 0
}
