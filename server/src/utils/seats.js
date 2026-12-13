const DEFAULT_COLS = ['A', 'B', 'C', 'D', 'E', 'F']

/**
 * Generates the seat map grid for an aircraft.
 * Rows 1-2: Business / First; Rows 3-4: Premium Economy; Rows 5+: Economy.
 */
export function buildSeatMap(rows = 12, cols = DEFAULT_COLS) {
  const seats = []
  for (let row = 1; row <= rows; row += 1) {
    let cabin = 'economy'
    if (row <= 2) cabin = 'business'
    else if (row <= 4) cabin = 'premium'

    for (const col of cols) {
      const id = `${row}${col}`
      seats.push({
        id,
        row,
        col,
        cabin,
        extraLegroom: row === 1 || row === 5,
        fee: row === 1 || row === 5 ? 25 : 0,
      })
    }
  }
  return seats
}

export function isValidSeat(seatId, rows = 12, cols = DEFAULT_COLS) {
  if (typeof seatId !== 'string') return false
  const match = /^(\d+)([A-Z])$/.exec(seatId.trim().toUpperCase())
  if (!match) return false
  const row = Number.parseInt(match[1], 10)
  const col = match[2]
  return row >= 1 && row <= rows && cols.includes(col)
}
