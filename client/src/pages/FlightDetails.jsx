import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Clock,
  Plane,
  Radio,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react'
import PageIntro from '../components/PageIntro.jsx'
import BookingSteps from '../components/BookingSteps.jsx'
import SeatMap from '../components/SeatMap.jsx'
import { flightsApi, reviewsApi } from '../services/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useBooking } from '../context/BookingContext.jsx'
import { useSocket } from '../context/SocketContext.jsx'
import { getCabinLabel } from '../data/flights.js'
import { formatDuration, formatPrice, statusBadgeClass } from '../utils/format.js'
import { estimateBookingPrice } from '../utils/pricing.js'
import { passengerSummary, searchFromParams } from '../utils/search.js'

export default function FlightDetails() {
  const { flightId } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { user, isAuthenticated, isAdmin } = useAuth()
  const { socket, connected } = useSocket()
  const {
    search,
    setSearch,
    setSelectedFlight,
    selectedSeats,
    setSelectedSeats,
  } = useBooking()

  const activeSearch = useMemo(
    () => (params.toString() ? searchFromParams(params) : search),
    [params, search],
  )
  const seatedPassengerCount = Math.max(1, (activeSearch.adults || 1) + (activeSearch.children || 0))

  const [flight, setFlight] = useState(null)
  const [heldSeats, setHeldSeats] = useState([])
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [seatNotice, setSeatNotice] = useState('')

  // Review form state
  const [rating, setRating] = useState(5)
  const [reviewTitle, setReviewTitle] = useState('')
  const [reviewComment, setReviewComment] = useState('')
  const [reviewError, setReviewError] = useState('')
  const [reviewBusy, setReviewBusy] = useState(false)

  useEffect(() => {
    setSearch(activeSearch)
  }, [activeSearch, setSearch])

  useEffect(() => {
    let active = true

    Promise.all([flightsApi.get(flightId), flightsApi.listReviews(flightId)])
      .then(([flightRes, reviewsRes]) => {
        if (!active) return
        setError('')
        setFlight(flightRes.flight)
        setSelectedFlight(flightRes.flight)
        setHeldSeats(flightRes.heldSeats ?? [])
        setReviews(reviewsRes.reviews ?? [])
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [flightId, setSelectedFlight])

  // Real-time WebSocket subscription for this flight's seats & status
  useEffect(() => {
    if (!socket || !flightId) return undefined

    socket.emit('flight:join', { flightId })

    const onHolds = (payload) => {
      if (payload?.flightId === flightId) {
        setHeldSeats(payload.heldSeats ?? [])
      }
    }

    const onBooked = (payload) => {
      if (payload?.flightId !== flightId) return
      setFlight((current) =>
        current
          ? { ...current, bookedSeats: payload.bookedSeats, availableSeats: payload.availableSeats }
          : current,
      )
      setSelectedSeats((current) => current.filter((seat) => !payload.bookedSeats.includes(seat)))
    }

    const onFlightUpdated = ({ flight: updated }) => {
      if (updated?._id === flightId) {
        setFlight(updated)
        setSelectedFlight(updated)
      }
    }

    socket.on('seats:holds', onHolds)
    socket.on('seats:booked', onBooked)
    socket.on('flight:updated', onFlightUpdated)

    return () => {
      socket.emit('flight:leave', { flightId })
      socket.off('seats:holds', onHolds)
      socket.off('seats:booked', onBooked)
      socket.off('flight:updated', onFlightUpdated)
    }
  }, [socket, flightId, setSelectedFlight, setSelectedSeats])

  const handleToggleSeat = (seatId) => {
    setSeatNotice('')
    const isSelected = selectedSeats.includes(seatId)

    if (isSelected) {
      setSelectedSeats((current) => current.filter((s) => s !== seatId))
      socket?.emit('seat:release', { flightId, seatId })
      return
    }

    if (selectedSeats.length >= seatedPassengerCount) {
      setSeatNotice(`You can select up to ${seatedPassengerCount} seat(s) for this search.`)
      return
    }

    if (socket && connected) {
      socket.emit(
        'seat:hold',
        {
          flightId,
          seatId,
          holderId: user?.id || socket.id,
          holderName: user ? `${user.firstName} ${user.lastName}` : 'Another traveller',
        },
        (ack) => {
          if (ack && !ack.ok) {
            setSeatNotice(ack.error || 'That seat was just held by another traveller.')
            return
          }
          setSelectedSeats((current) => (current.includes(seatId) ? current : [...current, seatId]))
        },
      )
    } else {
      setSelectedSeats((current) => [...current, seatId])
    }
  }

  const handleContinue = () => {
    setSelectedFlight(flight)
    setSearch(activeSearch)
    navigate('/booking/passengers')
  }

  const handleReviewSubmit = async (event) => {
    event.preventDefault()
    setReviewError('')
    setReviewBusy(true)
    try {
      const res = await flightsApi.createReview(flightId, {
        rating,
        title: reviewTitle,
        comment: reviewComment,
        cabinFlown: activeSearch.cabin || 'economy',
      })
      setReviews((current) => [res.review, ...current])
      setReviewTitle('')
      setReviewComment('')
      setRating(5)
    } catch (err) {
      setReviewError(err.message)
    } finally {
      setReviewBusy(false)
    }
  }

  const handleDeleteReview = async (reviewId) => {
    try {
      await reviewsApi.remove(reviewId)
      setReviews((current) => current.filter((r) => r._id !== reviewId))
    } catch (err) {
      setReviewError(err.message)
    }
  }

  if (loading) {
    return (
      <div className="container-page py-20 text-center text-sm text-muted">
        Loading flight details and live seat map...
      </div>
    )
  }

  if (error || !flight) {
    return (
      <div className="container-page py-20 text-center">
        <p className="text-danger">{error || 'Flight not found.'}</p>
        <Link to="/flights" className="btn btn-primary mt-6">
          Back to flight search
        </Link>
      </div>
    )
  }

  const cabinKey = activeSearch.cabin || 'economy'
  const unitFare = flight.fares?.[cabinKey] ?? flight.fares?.economy ?? 0
  const price = estimateBookingPrice({
    unitFare,
    tripType: activeSearch.tripType,
    adults: activeSearch.adults,
    children: activeSearch.children,
    infants: activeSearch.infants,
    seats: selectedSeats,
  })

  return (
    <>
      <PageIntro
        eyebrow={`${flight.airline} · ${flight.flightNumber}`}
        title={`${flight.origin.city} (${flight.origin.code}) to ${flight.destination.city} (${flight.destination.code})`}
        description="Inspect fare rules, pick your seats on the real-time WebSocket cabin map, and continue to passenger details."
      >
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Link to="/flights" className="btn btn-outline py-1.5 text-xs">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to results
          </Link>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusBadgeClass(flight.status)}`}>
            {flight.status}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-navy-700 shadow-card">
            <Radio className={`h-3.5 w-3.5 ${connected ? 'text-emerald-600' : 'text-navy-400'}`} />
            {connected ? 'Live seat map connected' : 'Offline mode'}
          </span>
        </div>
      </PageIntro>

      <section className="section">
        <div className="container-page">
          <BookingSteps currentStep={1} />

          <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
            <div className="space-y-8">
              {/* Itinerary Summary */}
              <div className="card p-6">
                <h2 className="text-lg font-semibold">Flight itinerary & fare rules</h2>
                <div className="mt-5 grid grid-cols-[auto_1fr_auto] items-center gap-4">
                  <div>
                    <p className="text-3xl font-semibold text-navy-900">{flight.departureTime}</p>
                    <p className="font-semibold text-navy-800">{flight.origin.code}</p>
                    <p className="text-xs text-muted">{flight.origin.airportName}</p>
                  </div>

                  <div className="flex flex-col items-center px-4">
                    <span className="flex items-center gap-1 text-xs font-medium text-muted">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatDuration(flight.durationMinutes)}
                    </span>
                    <div className="my-2 flex w-full items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full border-2 border-sky-brand-500" />
                      <span className="h-px flex-1 border-t border-dashed border-navy-300" />
                      <Plane className="h-4 w-4 text-sky-brand-500" aria-hidden="true" />
                      <span className="h-px flex-1 border-t border-dashed border-navy-300" />
                      <span className="h-2.5 w-2.5 rounded-full bg-sky-brand-500" />
                    </div>
                    <span className="text-xs text-muted">
                      {flight.stops === 0 ? 'Non-stop' : `${flight.stops} stop via ${flight.stopoverCity}`} ·{' '}
                      {flight.aircraft}
                    </span>
                  </div>

                  <div className="text-right">
                    <p className="text-3xl font-semibold text-navy-900">{flight.arrivalTime}</p>
                    <p className="font-semibold text-navy-800">{flight.destination.code}</p>
                    <p className="text-xs text-muted">{flight.destination.airportName}</p>
                  </div>
                </div>

                <dl className="mt-6 grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-3">
                  <div className="rounded-lg bg-surface p-3.5">
                    <dt className="flex items-center gap-1.5 text-xs font-semibold text-navy-600 uppercase">
                      <Briefcase className="h-3.5 w-3.5" aria-hidden="true" /> Baggage
                    </dt>
                    <dd className="mt-1 font-medium text-navy-900">
                      {flight.baggage.cabin} + {flight.baggage.checked}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-surface p-3.5">
                    <dt className="flex items-center gap-1.5 text-xs font-semibold text-navy-600 uppercase">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Changes & refunds
                    </dt>
                    <dd className="mt-1 font-medium text-navy-900">
                      {flight.refundable ? 'Refundable' : 'Non-refundable'} · Change fee {formatPrice(flight.changeFee)}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-surface p-3.5">
                    <dt className="text-xs font-semibold text-navy-600 uppercase">Gate & capacity</dt>
                    <dd className="mt-1 font-medium text-navy-900">
                      Gate {flight.gate} ({flight.terminal}) · {flight.availableSeats}/{flight.totalSeats} open
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Real-Time Seat Map */}
              <div className="card p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold">Live cabin seat selection</h2>
                    <p className="text-sm text-muted">
                      Choose up to {seatedPassengerCount} seat{seatedPassengerCount > 1 ? 's' : ''}. Open this flight in
                      a second browser window to watch seat holds sync live!
                    </p>
                  </div>
                  <span className="rounded-full bg-sky-brand-50 px-3 py-1 text-xs font-semibold text-sky-brand-700">
                    Selected: {selectedSeats.length > 0 ? selectedSeats.join(', ') : 'None yet'}
                  </span>
                </div>

                {seatNotice && (
                  <p role="alert" className="mb-4 rounded-lg bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                    {seatNotice}
                  </p>
                )}

                <SeatMap
                  seatRows={flight.seatRows}
                  bookedSeats={flight.bookedSeats}
                  heldSeats={heldSeats}
                  selectedSeats={selectedSeats}
                  currentSocketId={socket?.id}
                  maxSeats={seatedPassengerCount}
                  onToggleSeat={handleToggleSeat}
                />
              </div>

              {/* Passenger Reviews CRUD */}
              <div className="card p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold">Passenger reviews</h2>
                    <p className="text-sm text-muted">
                      {reviews.length === 0
                        ? 'No reviews yet. Be the first to review this route.'
                        : `${reviews.length} verified traveller review${reviews.length > 1 ? 's' : ''}`}
                    </p>
                  </div>
                  {flight.reviewCount > 0 && (
                    <span className="flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-800">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      {flight.averageRating} / 5
                    </span>
                  )}
                </div>

                {isAuthenticated ? (
                  <form onSubmit={handleReviewSubmit} className="mt-5 space-y-3 rounded-lg border border-line bg-surface p-4">
                    <p className="text-xs font-semibold tracking-wide text-navy-700 uppercase">Leave a review</p>
                    <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
                      <div>
                        <label htmlFor="review-rating" className="field-label">
                          Rating
                        </label>
                        <select
                          id="review-rating"
                          value={rating}
                          onChange={(e) => setRating(Number(e.target.value))}
                          className="field-control h-10"
                        >
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>
                              {n} Star{n > 1 ? 's' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="review-title" className="field-label">
                          Headline
                        </label>
                        <input
                          id="review-title"
                          type="text"
                          required
                          minLength={3}
                          value={reviewTitle}
                          onChange={(e) => setReviewTitle(e.target.value)}
                          placeholder="e.g. Smooth boarding and friendly crew"
                          className="field-control h-10"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="review-comment" className="field-label">
                        Your experience
                      </label>
                      <textarea
                        id="review-comment"
                        rows={2}
                        required
                        minLength={10}
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Share seat comfort, punctuality or cabin service..."
                        className="w-full rounded-lg border border-navy-200 bg-white p-3 text-sm focus:border-sky-brand-500 focus:outline-none"
                      />
                    </div>
                    {reviewError && <p className="text-xs font-medium text-danger">{reviewError}</p>}
                    <button type="submit" disabled={reviewBusy} className="btn btn-primary py-2 text-xs">
                      {reviewBusy ? 'Submitting...' : 'Post review'}
                    </button>
                  </form>
                ) : (
                  <p className="mt-4 text-xs text-muted">
                    <Link to="/login" className="font-semibold text-sky-brand-600 hover:underline">
                      Log in
                    </Link>{' '}
                    to post or manage a review for this flight.
                  </p>
                )}

                <ul className="mt-5 space-y-3">
                  {reviews.map((review) => {
                    const authorId = review.user?._id || review.user
                    const canDelete = isAdmin || (user && authorId === user.id)
                    return (
                      <li key={review._id} className="rounded-lg border border-line p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="flex items-center gap-0.5 text-amber-500">
                                {Array.from({ length: review.rating }).map((_, i) => (
                                  <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                                ))}
                              </span>
                              <h3 className="text-sm font-semibold">{review.title}</h3>
                            </div>
                            <p className="mt-1 text-sm text-ink">{review.comment}</p>
                            <p className="mt-2 text-xs text-muted">
                              {review.user?.firstName} {review.user?.lastName} · {getCabinLabel(review.cabinFlown)}
                            </p>
                          </div>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteReview(review._id)}
                              aria-label="Delete review"
                              className="rounded-md p-1.5 text-navy-400 hover:bg-danger-soft hover:text-danger"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>

            {/* Sticky Fare Summary */}
            <aside className="card h-fit space-y-5 p-6 lg:sticky lg:top-24">
              <div>
                <p className="eyebrow">Fare summary</p>
                <h2 className="mt-1 text-lg font-semibold">
                  {getCabinLabel(cabinKey)} · {activeSearch.tripType === 'round' ? 'Return' : 'One-way'}
                </h2>
                <p className="text-xs text-muted">{passengerSummary(activeSearch)}</p>
              </div>

              <dl className="space-y-2.5 border-t border-line pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted">Base fare</dt>
                  <dd className="font-medium">{formatPrice(price.baseFare)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Taxes & airport fees (12%)</dt>
                  <dd className="font-medium">{formatPrice(price.taxes)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Seat fees</dt>
                  <dd className="font-medium">{price.seatFees > 0 ? formatPrice(price.seatFees) : 'Included'}</dd>
                </div>
                <div className="flex justify-between border-t border-line pt-3 text-base font-bold text-navy-900">
                  <dt>Estimated total</dt>
                  <dd>{formatPrice(price.total)}</dd>
                </div>
              </dl>

              {selectedSeats.length > 0 && (
                <div className="rounded-lg bg-sky-brand-50 p-3 text-xs text-sky-brand-700">
                  <strong>Reserved seats:</strong> {selectedSeats.join(', ')}
                </div>
              )}

              <button
                type="button"
                disabled={flight.status === 'Cancelled'}
                onClick={handleContinue}
                className="btn btn-primary w-full"
              >
                Continue to passengers
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <p className="text-center text-xs text-muted">
                You can apply promo codes (e.g. <code>SKYWAY10</code>) on the payment step.
              </p>
            </aside>
          </div>
        </div>
      </section>
    </>
  )
}
