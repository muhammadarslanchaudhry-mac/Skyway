const priceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

export function formatPrice(amount) {
  return priceFormatter.format(amount ?? 0)
}

// Dates for <input type="date"> must be YYYY-MM-DD in local time.
// toISOString() would convert to UTC and can shift the day, so build it by hand.
export function toInputDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addDays(date, days) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export function todayInputDate() {
  return toInputDate(new Date())
}

// "2026-12-14" -> Mon, 14 Dec 2026
export function formatDisplayDate(inputDate) {
  if (!inputDate) return ''
  const [year, month, day] = inputDate.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDuration(minutes) {
  if (!minutes || minutes <= 0) return '—'
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`
}

export function statusBadgeClass(status) {
  switch (status) {
    case 'On Time':
    case 'Confirmed':
    case 'Checked-In':
      return 'bg-success-soft text-success'
    case 'Boarding':
      return 'bg-sky-brand-50 text-sky-brand-700'
    case 'Delayed':
      return 'bg-amber-100 text-amber-800'
    case 'Cancelled':
      return 'bg-danger-soft text-danger'
    default:
      return 'bg-navy-50 text-navy-700'
  }
}
