import crypto from 'node:crypto'

const PNR_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/**
 * Generates an unambiguous 6-character Passenger Name Record (PNR) reference.
 * Excludes 0/O and 1/I to match airline reservation conventions.
 */
export function generatePnr(length = 6) {
  const bytes = crypto.randomBytes(length)
  let reference = ''
  for (let i = 0; i < length; i += 1) {
    reference += PNR_ALPHABET[bytes[i] % PNR_ALPHABET.length]
  }
  return reference
}
