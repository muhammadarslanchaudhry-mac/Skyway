import { useMemo } from 'react'

const COLS_LEFT = ['A', 'B', 'C']
const COLS_RIGHT = ['D', 'E', 'F']

/**
 * Interactive aircraft seat map with live multi-client WebSocket holds.
 */
export default function SeatMap({
  seatRows = 12,
  bookedSeats = [],
  heldSeats = [],
  selectedSeats = [],
  currentSocketId = null,
  maxSeats = 1,
  onToggleSeat,
}) {
  const bookedSet = useMemo(() => new Set(bookedSeats.map((s) => s.toUpperCase())), [bookedSeats])
  const selectedSet = useMemo(() => new Set(selectedSeats.map((s) => s.toUpperCase())), [selectedSeats])

  const heldByOthersMap = useMemo(() => {
    const map = new Map()
    for (const hold of heldSeats) {
      if (hold.socketId !== currentSocketId) {
        map.set(hold.seatId.toUpperCase(), hold)
      }
    }
    return map
  }, [heldSeats, currentSocketId])

  const rows = useMemo(() => Array.from({ length: seatRows }, (_, i) => i + 1), [seatRows])

  function renderSeat(seatId, row) {
    const isBooked = bookedSet.has(seatId)
    const isSelected = selectedSet.has(seatId)
    const otherHold = heldByOthersMap.get(seatId)
    const isExtraLegroom = row === 1 || row === 5
    const atLimit = !isSelected && selectedSet.size >= maxSeats

    let style = 'border-navy-200 bg-white text-navy-800 hover:border-sky-brand-500 hover:bg-sky-brand-50'
    let statusLabel = isExtraLegroom ? 'Available (Extra legroom +$25)' : 'Available'

    if (isBooked) {
      style = 'border-navy-100 bg-navy-100 text-navy-400 cursor-not-allowed'
      statusLabel = 'Occupied'
    } else if (otherHold) {
      style = 'border-amber-400 bg-amber-100 text-amber-900 cursor-not-allowed animate-pulse'
      statusLabel = `Held live by ${otherHold.holderName || 'another traveller'}`
    } else if (isSelected) {
      style = 'border-sky-brand-600 bg-sky-brand-500 text-white shadow-sm'
      statusLabel = 'Selected by you'
    } else if (isExtraLegroom) {
      style = 'border-sky-brand-200 bg-sky-brand-50/50 text-navy-900 hover:border-sky-brand-500 hover:bg-sky-brand-100'
    }

    return (
      <button
        key={seatId}
        type="button"
        disabled={isBooked || Boolean(otherHold) || atLimit}
        onClick={() => onToggleSeat?.(seatId)}
        title={`Seat ${seatId} — ${statusLabel}`}
        aria-label={`Seat ${seatId}, ${statusLabel}`}
        aria-pressed={isSelected}
        className={`flex h-9 w-9 items-center justify-center rounded-md border text-xs font-semibold transition-colors ${style}`}
      >
        {seatId}
      </button>
    )
  }

  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-4 w-4 rounded border border-navy-200 bg-white" /> Available
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-4 w-4 rounded border border-sky-brand-200 bg-sky-brand-50" /> Extra legroom (+$25)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-4 w-4 rounded border border-sky-brand-600 bg-sky-brand-500" /> Your selection
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-4 w-4 rounded border border-amber-400 bg-amber-100" /> Held live by another client
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-4 w-4 rounded border border-navy-100 bg-navy-100" /> Occupied
        </span>
      </div>

      {/* Cabin Grid */}
      <div className="overflow-x-auto rounded-card border border-line bg-surface p-4">
        <div className="mx-auto w-fit space-y-2">
          {/* Column Header */}
          <div className="grid grid-cols-[1.5rem_repeat(3,2.25rem)_1.5rem_repeat(3,2.25rem)] items-center gap-1.5 text-center text-xs font-semibold text-navy-500">
            <span />
            {COLS_LEFT.map((col) => (
              <span key={col}>{col}</span>
            ))}
            <span />
            {COLS_RIGHT.map((col) => (
              <span key={col}>{col}</span>
            ))}
          </div>

          {rows.map((row) => (
            <div key={row}>
              {row === 1 && (
                <p className="mb-1.5 text-center text-[11px] font-semibold tracking-wider text-navy-500 uppercase">
                  Business / First Cabin · Row 1 Extra Legroom
                </p>
              )}
              {row === 3 && (
                <p className="mt-3 mb-1.5 text-center text-[11px] font-semibold tracking-wider text-navy-500 uppercase">
                  Premium Economy
                </p>
              )}
              {row === 5 && (
                <p className="mt-3 mb-1.5 text-center text-[11px] font-semibold tracking-wider text-navy-500 uppercase">
                  Economy Cabin · Row 5 Exit Row (+$25)
                </p>
              )}

              <div className="grid grid-cols-[1.5rem_repeat(3,2.25rem)_1.5rem_repeat(3,2.25rem)] items-center gap-1.5">
                <span className="text-center text-xs font-semibold text-navy-400">{row}</span>
                {COLS_LEFT.map((col) => renderSeat(`${row}${col}`, row))}
                <span className="text-center text-[10px] text-navy-300" aria-hidden="true">
                  |
                </span>
                {COLS_RIGHT.map((col) => renderSeat(`${row}${col}`, row))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
