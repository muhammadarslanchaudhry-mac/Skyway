export const PROMO_CODES = {
  SKYWAY10: { type: 'percent', value: 10, label: '10% off base fare' },
  STUDENT15: { type: 'percent', value: 15, label: '15% student discount' },
  WELCOME50: { type: 'fixed', value: 50, label: '$50 instant welcome savings' },
}

export const TAX_RATE = 0.12

export function getSeatFee(seatNumber) {
  if (!seatNumber || typeof seatNumber !== 'string') return 0
  const match = /^(\d+)([A-F])$/i.exec(seatNumber.trim())
  if (!match) return 0
  const row = Number.parseInt(match[1], 10)
  return row === 1 || row === 5 ? 25 : 0
}

export function estimateBookingPrice({
  unitFare = 0,
  tripType = 'round',
  adults = 1,
  children = 0,
  infants = 0,
  seats = [],
  promoCode = '',
}) {
  if (!unitFare || unitFare <= 0) {
    return { baseFare: 0, taxes: 0, seatFees: 0, discount: 0, total: 0, appliedPromo: null }
  }

  const tripMultiplier = tripType === 'round' ? 1.85 : 1
  const rawBase =
    adults * unitFare * tripMultiplier +
    children * unitFare * 0.75 * tripMultiplier +
    infants * unitFare * 0.15 * tripMultiplier

  const baseFare = Math.round(rawBase)
  const seatFees = seats.reduce((sum, seat) => sum + getSeatFee(seat), 0)
  const taxes = Math.round(baseFare * TAX_RATE)

  const code = promoCode.trim().toUpperCase()
  const promo = code ? PROMO_CODES[code] : null
  let discount = 0
  if (promo) {
    discount = promo.type === 'percent' ? Math.round((baseFare * promo.value) / 100) : Math.min(promo.value, baseFare)
  }

  const total = Math.max(0, baseFare + taxes + seatFees - discount)
  return { baseFare, taxes, seatFees, discount, total, appliedPromo: promo ? code : null }
}
