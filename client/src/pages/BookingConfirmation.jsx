import { Link } from 'react-router-dom'
import { CheckCircle2, Plane, Printer } from 'lucide-react'
import PageIntro from '../components/PageIntro.jsx'
import BookingSteps from '../components/BookingSteps.jsx'
import { useBooking } from '../context/BookingContext.jsx'
import { getCabinLabel } from '../data/flights.js'
import { formatDisplayDate, formatPrice } from '../utils/format.js'

export default function BookingConfirmation() {
  const { latestBooking, resetBooking } = useBooking()

  if (!latestBooking) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-2xl font-semibold">No recent confirmation</h1>
        <p className="mt-2 text-sm text-muted">
          View all your saved bookings inside your dashboard.
        </p>
        <Link to="/dashboard" className="btn btn-primary mt-6">
          Go to My Bookings
        </Link>
      </div>
    )
  }

  const flight = latestBooking.flight

  return (
    <>
      <PageIntro
        eyebrow="Booking confirmed"
        title={`Reference ${latestBooking.reference}`}
        description="Your reservation has been saved to MongoDB and seats are locked across all connected clients."
      />

      <section className="section">
        <div className="container-page max-w-3xl">
          <BookingSteps currentStep={4} />

          <div className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-4 bg-navy-900 px-6 py-5 text-white">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-7 w-7 text-emerald-400" aria-hidden="true" />
                <div>
                  <p className="text-xs tracking-wider text-sky-brand-200 uppercase">E-Ticket Confirmed</p>
                  <p className="text-2xl font-bold tracking-widest text-white">{latestBooking.reference}</p>
                </div>
              </div>
              <div className="text-right text-xs text-navy-200">
                <p>Status: {latestBooking.status}</p>
                <p>Paid via Card •••• {latestBooking.paymentSummary?.last4 || '4242'}</p>
              </div>
            </div>

            <div className="space-y-6 p-6">
              {flight && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-surface p-4">
                  <div>
                    <p className="text-xs text-muted">From</p>
                    <p className="text-2xl font-bold text-navy-900">{flight.origin?.code}</p>
                    <p className="text-xs text-muted">
                      {flight.origin?.city} · {flight.departureTime}
                    </p>
                  </div>

                  <div className="flex flex-col items-center">
                    <Plane className="h-5 w-5 text-sky-brand-500" aria-hidden="true" />
                    <p className="mt-1 text-xs font-semibold text-navy-800">
                      {flight.airline} {flight.flightNumber}
                    </p>
                    <p className="text-xs text-muted">
                      Gate {flight.gate} · {getCabinLabel(latestBooking.cabin)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-muted">To</p>
                    <p className="text-2xl font-bold text-navy-900">{flight.destination?.code}</p>
                    <p className="text-xs text-muted">
                      {flight.destination?.city} · {flight.arrivalTime}
                    </p>
                  </div>
                </div>
              )}

              <dl className="grid gap-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs font-semibold text-navy-600 uppercase">Departure date</dt>
                  <dd className="mt-1 font-medium">{formatDisplayDate(latestBooking.departDate)}</dd>
                </div>
                {latestBooking.returnDate && (
                  <div>
                    <dt className="text-xs font-semibold text-navy-600 uppercase">Return date</dt>
                    <dd className="mt-1 font-medium">{formatDisplayDate(latestBooking.returnDate)}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-xs font-semibold text-navy-600 uppercase">Total paid</dt>
                  <dd className="mt-1 font-bold text-navy-900">{formatPrice(latestBooking.pricing?.total)}</dd>
                </div>
              </dl>

              <div className="border-t border-line pt-4">
                <h2 className="text-sm font-semibold text-navy-900">Passengers & assigned seats</h2>
                <ul className="mt-3 divide-y divide-line text-sm">
                  {latestBooking.passengers?.map((p, idx) => (
                    <li key={idx} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <div>
                        <p className="font-medium text-navy-900">
                          {p.firstName} {p.lastName}
                        </p>
                        <p className="text-xs text-muted">
                          {p.type} · Meal: {p.mealPreference}
                          {p.passportNumber ? ` · Passport: ${p.passportNumber}` : ''}
                        </p>
                      </div>
                      <span className="rounded-full bg-sky-brand-50 px-3 py-1 text-xs font-semibold text-sky-brand-700">
                        {p.seatNumber ? `Seat ${p.seatNumber}` : 'Assigned at check-in'}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                <button type="button" onClick={() => window.print()} className="btn btn-outline">
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  Print itinerary
                </button>
                <div className="flex flex-wrap gap-3">
                  <Link to="/flights" onClick={resetBooking} className="btn btn-outline">
                    Book another flight
                  </Link>
                  <Link to="/dashboard" onClick={resetBooking} className="btn btn-primary">
                    Manage in My Bookings
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
