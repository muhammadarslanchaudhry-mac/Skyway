import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, CreditCard, Lock, Tag } from 'lucide-react'
import PageIntro from '../components/PageIntro.jsx'
import BookingSteps from '../components/BookingSteps.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useBooking } from '../context/BookingContext.jsx'
import { getCabinLabel } from '../data/flights.js'
import { formatPrice } from '../utils/format.js'
import { estimateBookingPrice, PROMO_CODES } from '../utils/pricing.js'

export default function Payment() {
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const { selectedFlight, search, selectedSeats, passengers, contact, submitBooking } = useBooking()

  const [cardholderName, setCardholderName] = useState(
    user ? `${user.firstName} ${user.lastName}` : '',
  )
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242')
  const [expiry, setExpiry] = useState('12/29')
  const [cvv, setCvv] = useState('424')
  const [promoInput, setPromoInput] = useState('')
  const [appliedPromo, setAppliedPromo] = useState('')
  const [promoNotice, setPromoNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const price = useMemo(() => {
    if (!selectedFlight) return null
    const cabinKey = search?.cabin || 'economy'
    return estimateBookingPrice({
      unitFare: selectedFlight.fares?.[cabinKey] ?? selectedFlight.fares?.economy ?? 0,
      tripType: search?.tripType || 'round',
      adults: search?.adults || 1,
      children: search?.children || 0,
      infants: search?.infants || 0,
      seats: selectedSeats,
      promoCode: appliedPromo,
    })
  }, [selectedFlight, search, selectedSeats, appliedPromo])

  if (!selectedFlight || passengers.length === 0 || !contact) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-2xl font-semibold">Complete passenger details first</h1>
        <p className="mt-2 text-sm text-muted">
          Your booking details are incomplete. Please choose a flight and enter passenger information.
        </p>
        <Link to="/flights" className="btn btn-primary mt-6">
          Search flights
        </Link>
      </div>
    )
  }

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase()
    if (!code) return
    if (PROMO_CODES[code]) {
      setAppliedPromo(code)
      setPromoNotice(`Promo ${code} applied: ${PROMO_CODES[code].label}`)
    } else {
      setAppliedPromo('')
      setPromoNotice('Invalid code. Try SKYWAY10, STUDENT15, or WELCOME50.')
    }
  }

  const handlePay = async (event) => {
    event.preventDefault()
    setError('')

    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/booking/payment' } })
      return
    }

    const digits = cardNumber.replace(/\D/g, '')
    if (digits.length < 12) {
      setError('Please enter a valid 16-digit demonstration card number.')
      return
    }
    if (!/^\d{2}\/\d{2}$/.test(expiry.trim())) {
      setError('Expiry date must be in MM/YY format.')
      return
    }
    if (!/^\d{3,4}$/.test(cvv.trim())) {
      setError('Security code must be 3 or 4 digits.')
      return
    }

    setBusy(true)
    const result = await submitBooking({
      promoCode: appliedPromo,
      paymentSummary: {
        method: 'Card',
        last4: digits.slice(-4),
        cardholderName: cardholderName.trim() || `${user.firstName} ${user.lastName}`,
      },
    })
    setBusy(false)

    if (!result.ok) {
      setError(result.error)
      return
    }

    navigate('/booking/confirmation')
  }

  return (
    <>
      <PageIntro
        eyebrow="Step 3 of 4"
        title="Review and pay"
        description="Simulated payment checkout. Submitting saves your booking to MongoDB, locks your seats permanently, and broadcasts live seat inventory to all connected clients."
      />

      <section className="section">
        <div className="container-page">
          <BookingSteps currentStep={3} />

          {!isAuthenticated && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-card border border-sky-brand-200 bg-sky-brand-50 p-5 text-sm">
              <p className="text-navy-900">
                <strong>Sign in required to confirm your booking:</strong> Log in or create an account so your e-ticket
                is saved securely in My Bookings.
              </p>
              <Link
                to="/login"
                state={{ from: '/booking/payment' }}
                className="btn btn-primary"
              >
                Log in to continue
              </Link>
            </div>
          )}

          <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
            <form onSubmit={handlePay} className="space-y-6">
              <div className="card p-6">
                <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
                  <h2 className="flex items-center gap-2 text-lg font-semibold">
                    <CreditCard className="h-5 w-5 text-sky-brand-500" aria-hidden="true" />
                    Demonstration card payment
                  </h2>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Demo sandbox · no real charge
                  </span>
                </div>

                <div className="space-y-4">
                  <div>
                    <label htmlFor="card-name" className="field-label">
                      Cardholder name
                    </label>
                    <input
                      id="card-name"
                      type="text"
                      required
                      value={cardholderName}
                      onChange={(e) => setCardholderName(e.target.value)}
                      className="field-control"
                      placeholder="Full name on card"
                    />
                  </div>

                  <div>
                    <label htmlFor="card-number" className="field-label">
                      Card number (test card pre-filled)
                    </label>
                    <input
                      id="card-number"
                      type="text"
                      required
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="field-control font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="card-expiry" className="field-label">
                        Expiry (MM/YY)
                      </label>
                      <input
                        id="card-expiry"
                        type="text"
                        required
                        value={expiry}
                        onChange={(e) => setExpiry(e.target.value)}
                        className="field-control font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="card-cvv" className="field-label">
                        CVV
                      </label>
                      <input
                        id="card-cvv"
                        type="password"
                        required
                        maxLength={4}
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value)}
                        className="field-control font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Promo Code */}
              <div className="card p-6">
                <h2 className="flex items-center gap-2 text-base font-semibold">
                  <Tag className="h-4 w-4 text-sky-brand-500" aria-hidden="true" />
                  Promo code
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Try <code>SKYWAY10</code> (10% off), <code>STUDENT15</code> (15% off), or <code>WELCOME50</code> ($50
                  off).
                </p>
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="Enter promo code"
                    aria-label="Promo code"
                    className="field-control h-10 flex-1 uppercase"
                  />
                  <button type="button" onClick={handleApplyPromo} className="btn btn-outline h-10">
                    Apply
                  </button>
                </div>
                {promoNotice && <p className="mt-2 text-xs font-medium text-sky-brand-700">{promoNotice}</p>}
              </div>

              {error && (
                <p role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap justify-between gap-3">
                <Link to="/booking/passengers" className="btn btn-outline">
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back to passengers
                </Link>
                <button type="submit" disabled={busy} className="btn btn-accent px-6">
                  {busy ? 'Confirming booking...' : `Confirm & pay ${formatPrice(price?.total)}`}
                </button>
              </div>
            </form>

            {/* Summary */}
            <aside className="card h-fit space-y-4 p-6 lg:sticky lg:top-24">
              <p className="eyebrow">Order summary</p>
              <h2 className="text-lg font-semibold">
                {selectedFlight.origin.city} ({selectedFlight.origin.code}) → {selectedFlight.destination.city} (
                {selectedFlight.destination.code})
              </h2>
              <p className="text-xs text-muted">
                {selectedFlight.airline} {selectedFlight.flightNumber} · {getCabinLabel(search?.cabin || 'economy')}
              </p>

              <div className="border-t border-line pt-3 text-xs text-muted">
                <p className="font-semibold text-navy-800">Passengers ({passengers.length})</p>
                <ul className="mt-1 space-y-1">
                  {passengers.map((p, idx) => (
                    <li key={idx}>
                      {p.firstName} {p.lastName}
                      {p.seatNumber ? ` · Seat ${p.seatNumber}` : ''}
                    </li>
                  ))}
                </ul>
              </div>

              {price && (
                <dl className="space-y-2 border-t border-line pt-4 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted">Base fare</dt>
                    <dd>{formatPrice(price.baseFare)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">Taxes & fees</dt>
                    <dd>{formatPrice(price.taxes)}</dd>
                  </div>
                  {price.seatFees > 0 && (
                    <div className="flex justify-between">
                      <dt className="text-muted">Extra-legroom seats</dt>
                      <dd>{formatPrice(price.seatFees)}</dd>
                    </div>
                  )}
                  {price.discount > 0 && (
                    <div className="flex justify-between text-success">
                      <dt>Promo ({price.appliedPromo})</dt>
                      <dd>-{formatPrice(price.discount)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-line pt-3 text-base font-bold text-navy-900">
                    <dt>Total due</dt>
                    <dd>{formatPrice(price.total)}</dd>
                  </div>
                </dl>
              )}
            </aside>
          </div>
        </div>
      </section>
    </>
  )
}
