import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, UserRound } from 'lucide-react'
import PageIntro from '../components/PageIntro.jsx'
import BookingSteps from '../components/BookingSteps.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useBooking } from '../context/BookingContext.jsx'
import { getCabinLabel } from '../data/flights.js'
import { formatPrice } from '../utils/format.js'
import { estimateBookingPrice } from '../utils/pricing.js'

const MEALS = ['Standard', 'Halal', 'Vegetarian', 'Vegan', 'Gluten-Free']

function buildInitialPassengers(search, user, selectedSeats) {
  const list = []
  const adults = search?.adults || 1
  const children = search?.children || 0
  const infants = search?.infants || 0

  let seatIdx = 0
  for (let i = 0; i < adults; i += 1) {
    list.push({
      type: 'adult',
      firstName: i === 0 && user ? user.firstName : '',
      lastName: i === 0 && user ? user.lastName : '',
      dateOfBirth: '',
      passportNumber: i === 0 && user ? user.passportNumber || '' : '',
      nationality: i === 0 && user ? user.nationality || 'Pakistan' : 'Pakistan',
      seatNumber: selectedSeats[seatIdx++] || '',
      mealPreference: 'Standard',
    })
  }
  for (let i = 0; i < children; i += 1) {
    list.push({
      type: 'child',
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      passportNumber: '',
      nationality: 'Pakistan',
      seatNumber: selectedSeats[seatIdx++] || '',
      mealPreference: 'Standard',
    })
  }
  for (let i = 0; i < infants; i += 1) {
    list.push({
      type: 'infant',
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      passportNumber: '',
      nationality: 'Pakistan',
      seatNumber: '',
      mealPreference: 'Standard',
    })
  }
  return list
}

export default function PassengerDetails() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const {
    search,
    selectedFlight,
    selectedSeats,
    passengers: savedPassengers,
    setPassengers,
    contact: savedContact,
    setContact,
    specialRequests: savedRequests,
    setSpecialRequests,
  } = useBooking()

  const [forms, setForms] = useState(() =>
    savedPassengers.length > 0
      ? savedPassengers
      : buildInitialPassengers(search, user, selectedSeats),
  )

  const [contactForm, setContactForm] = useState(() => ({
    email: savedContact?.email || user?.email || '',
    phone: savedContact?.phone || user?.phone || '',
    emergencyName: savedContact?.emergencyName || '',
    emergencyPhone: savedContact?.emergencyPhone || '',
  }))

  const [requests, setRequests] = useState(savedRequests || '')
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
    })
  }, [selectedFlight, search, selectedSeats])

  if (!selectedFlight) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-2xl font-semibold">Select a flight first</h1>
        <p className="mt-2 text-sm text-muted">
          Choose a flight from the search results before entering passenger details.
        </p>
        <Link to="/flights" className="btn btn-primary mt-6">
          Browse flights
        </Link>
      </div>
    )
  }

  const updatePassenger = (index, field, value) => {
    setForms((current) =>
      current.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    )
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    setError('')

    for (let i = 0; i < forms.length; i += 1) {
      if (!forms[i].firstName.trim() || !forms[i].lastName.trim()) {
        setError(`Please enter first and last name for Passenger ${i + 1}.`)
        return
      }
    }
    if (!contactForm.email.trim() || !contactForm.phone.trim()) {
      setError('Please provide a valid contact email and phone number.')
      return
    }

    setPassengers(forms)
    setContact(contactForm)
    setSpecialRequests(requests)
    navigate('/booking/payment')
  }

  return (
    <>
      <PageIntro
        eyebrow="Step 2 of 4"
        title="Passenger details"
        description={`Traveller manifest for ${selectedFlight.airline} ${selectedFlight.flightNumber} (${selectedFlight.origin.code} → ${selectedFlight.destination.code}).`}
      />

      <section className="section">
        <div className="container-page">
          <BookingSteps currentStep={2} />

          <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-[1fr_340px]">
            <div className="space-y-6">
              {forms.map((passenger, index) => (
                <div key={index} className="card p-6">
                  <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
                    <h2 className="flex items-center gap-2 text-base font-semibold">
                      <UserRound className="h-4 w-4 text-sky-brand-500" aria-hidden="true" />
                      Passenger {index + 1} ·{' '}
                      <span className="capitalize text-muted">{passenger.type}</span>
                    </h2>
                    {passenger.seatNumber && (
                      <span className="rounded-full bg-sky-brand-50 px-2.5 py-0.5 text-xs font-semibold text-sky-brand-700">
                        Seat {passenger.seatNumber}
                      </span>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`p-${index}-first`} className="field-label">
                        First name *
                      </label>
                      <input
                        id={`p-${index}-first`}
                        type="text"
                        required
                        value={passenger.firstName}
                        onChange={(e) => updatePassenger(index, 'firstName', e.target.value)}
                        className="field-control"
                        placeholder="As on passport"
                      />
                    </div>
                    <div>
                      <label htmlFor={`p-${index}-last`} className="field-label">
                        Last name *
                      </label>
                      <input
                        id={`p-${index}-last`}
                        type="text"
                        required
                        value={passenger.lastName}
                        onChange={(e) => updatePassenger(index, 'lastName', e.target.value)}
                        className="field-control"
                        placeholder="Surname"
                      />
                    </div>
                    <div>
                      <label htmlFor={`p-${index}-dob`} className="field-label">
                        Date of birth
                      </label>
                      <input
                        id={`p-${index}-dob`}
                        type="date"
                        value={passenger.dateOfBirth}
                        onChange={(e) => updatePassenger(index, 'dateOfBirth', e.target.value)}
                        className="field-control"
                      />
                    </div>
                    <div>
                      <label htmlFor={`p-${index}-passport`} className="field-label">
                        Passport number
                      </label>
                      <input
                        id={`p-${index}-passport`}
                        type="text"
                        value={passenger.passportNumber}
                        onChange={(e) => updatePassenger(index, 'passportNumber', e.target.value.toUpperCase())}
                        className="field-control"
                        placeholder="e.g. PK8492014"
                      />
                    </div>
                    <div>
                      <label htmlFor={`p-${index}-nat`} className="field-label">
                        Nationality
                      </label>
                      <input
                        id={`p-${index}-nat`}
                        type="text"
                        value={passenger.nationality}
                        onChange={(e) => updatePassenger(index, 'nationality', e.target.value)}
                        className="field-control"
                      />
                    </div>
                    <div>
                      <label htmlFor={`p-${index}-meal`} className="field-label">
                        Meal preference
                      </label>
                      <select
                        id={`p-${index}-meal`}
                        value={passenger.mealPreference}
                        onChange={(e) => updatePassenger(index, 'mealPreference', e.target.value)}
                        className="field-control"
                      >
                        {MEALS.map((meal) => (
                          <option key={meal} value={meal}>
                            {meal}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))}

              {/* Contact & Emergency Info */}
              <div className="card p-6">
                <h2 className="mb-4 text-base font-semibold">Contact & itinerary delivery</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-email" className="field-label">
                      Email address *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={contactForm.email}
                      onChange={(e) => setContactForm((c) => ({ ...c, email: e.target.value }))}
                      className="field-control"
                      placeholder="you@example.com"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-phone" className="field-label">
                      Mobile number *
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      required
                      value={contactForm.phone}
                      onChange={(e) => setContactForm((c) => ({ ...c, phone: e.target.value }))}
                      className="field-control"
                      placeholder="+92 300 0000000"
                    />
                  </div>
                  <div>
                    <label htmlFor="emergency-name" className="field-label">
                      Emergency contact name
                    </label>
                    <input
                      id="emergency-name"
                      type="text"
                      value={contactForm.emergencyName}
                      onChange={(e) => setContactForm((c) => ({ ...c, emergencyName: e.target.value }))}
                      className="field-control"
                    />
                  </div>
                  <div>
                    <label htmlFor="emergency-phone" className="field-label">
                      Emergency contact phone
                    </label>
                    <input
                      id="emergency-phone"
                      type="tel"
                      value={contactForm.emergencyPhone}
                      onChange={(e) => setContactForm((c) => ({ ...c, emergencyPhone: e.target.value }))}
                      className="field-control"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label htmlFor="special-requests" className="field-label">
                    Special assistance or requests
                  </label>
                  <textarea
                    id="special-requests"
                    rows={2}
                    value={requests}
                    onChange={(e) => setRequests(e.target.value)}
                    placeholder="Wheelchair assistance, bassinet request, or seating notes..."
                    className="w-full rounded-lg border border-navy-200 p-3 text-sm focus:border-sky-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <p role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap justify-between gap-3">
                <Link to={`/flights/${selectedFlight._id}`} className="btn btn-outline">
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back to flight & seats
                </Link>
                <button type="submit" className="btn btn-primary">
                  Continue to payment
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Side Summary */}
            <aside className="card h-fit space-y-4 p-6 lg:sticky lg:top-24">
              <p className="eyebrow">Selected flight</p>
              <h2 className="text-lg font-semibold">
                {selectedFlight.origin.code} → {selectedFlight.destination.code}
              </h2>
              <p className="text-sm text-muted">
                {selectedFlight.airline} {selectedFlight.flightNumber} · {getCabinLabel(search?.cabin || 'economy')}
              </p>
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
                      <dt className="text-muted">Seat fees</dt>
                      <dd>{formatPrice(price.seatFees)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-line pt-3 text-base font-bold text-navy-900">
                    <dt>Total</dt>
                    <dd>{formatPrice(price.total)}</dd>
                  </div>
                </dl>
              )}
            </aside>
          </form>
        </div>
      </section>
    </>
  )
}
