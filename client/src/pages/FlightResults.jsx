import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowLeftRight, ArrowRight, Filter, Plane, Radio, RotateCcw } from 'lucide-react'
import FlightSearchForm from '../components/FlightSearchForm.jsx'
import FlightCard from '../components/FlightCard.jsx'
import PageIntro from '../components/PageIntro.jsx'
import { getAirport, getCabinLabel } from '../data/flights.js'
import { flightsApi } from '../services/api.js'
import { useBooking } from '../context/BookingContext.jsx'
import { useSocket } from '../context/SocketContext.jsx'
import { formatDisplayDate, formatPrice } from '../utils/format.js'
import { passengerSummary, searchFromParams } from '../utils/search.js'

function matchesDepartureWindow(timeStr, windowFilter) {
  if (windowFilter === 'all') return true
  const hour = Number.parseInt(String(timeStr).split(':')[0], 10)
  if (windowFilter === 'morning') return hour >= 5 && hour < 12
  if (windowFilter === 'afternoon') return hour >= 12 && hour < 18
  if (windowFilter === 'evening') return hour >= 18 || hour < 5
  return true
}

export default function FlightResults() {
  const [params] = useSearchParams()
  const { setSearch, setSelectedFlight, setSelectedSeats } = useBooking()
  const { socket, connected } = useSocket()

  const hasOrigin = params.has('from')
  const hasDestination = params.has('to')
  const search = useMemo(() => searchFromParams(params), [params])
  const origin = hasOrigin ? getAirport(search.from) : null
  const destination = hasDestination ? getAirport(search.to) : null

  const [flights, setFlights] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Client-side filter & sort controls
  const [stopsFilter, setStopsFilter] = useState('any')
  const [airlineFilter, setAirlineFilter] = useState('all')
  const [timeWindow, setTimeWindow] = useState('all')
  const [maxPrice, setMaxPrice] = useState(3000)
  const [sortBy, setSortBy] = useState('recommended')
  const [showAllRoutes, setShowAllRoutes] = useState(false)

  useEffect(() => {
    setSearch(search)
  }, [search, setSearch])

  useEffect(() => {
    let active = true

    const query = {
      cabin: search.cabin,
      sort: sortBy,
    }
    if (!showAllRoutes) {
      if (hasOrigin && search.from) query.from = search.from
      if (hasDestination && search.to) query.to = search.to
    }

    flightsApi
      .list(query)
      .then((res) => {
        if (!active) return
        setError('')
        setFlights(res.flights ?? [])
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
  }, [hasOrigin, hasDestination, search.from, search.to, search.cabin, sortBy, showAllRoutes])

  // Subscribe to real-time WebSocket flight updates so seats & statuses refresh live
  useEffect(() => {
    if (!socket) return undefined

    const onUpdated = ({ flight }) => {
      if (!flight?._id) return
      setFlights((current) => current.map((item) => (item._id === flight._id ? flight : item)))
    }
    const onCreated = ({ flight }) => {
      if (!flight?._id) return
      setFlights((current) => [flight, ...current])
    }
    const onDeleted = ({ flightId }) => {
      setFlights((current) => current.filter((item) => item._id !== flightId))
    }

    socket.on('flight:updated', onUpdated)
    socket.on('flight:created', onCreated)
    socket.on('flight:deleted', onDeleted)
    return () => {
      socket.off('flight:updated', onUpdated)
      socket.off('flight:created', onCreated)
      socket.off('flight:deleted', onDeleted)
    }
  }, [socket])

  const airlines = useMemo(
    () => Array.from(new Set(flights.map((f) => f.airline))).sort(),
    [flights],
  )

  const filteredFlights = useMemo(() => {
    const cabinKey = search.cabin || 'economy'
    return flights
      .filter((flight) => {
        const fare = flight.fares?.[cabinKey] ?? flight.fares?.economy ?? 0
        if (fare > maxPrice) return false
        if (stopsFilter === '0' && flight.stops !== 0) return false
        if (stopsFilter === '1' && flight.stops < 1) return false
        if (airlineFilter !== 'all' && flight.airline !== airlineFilter) return false
        if (!matchesDepartureWindow(flight.departureTime, timeWindow)) return false
        return true
      })
      .sort((a, b) => {
        const fareA = a.fares?.[cabinKey] ?? a.fares?.economy ?? 0
        const fareB = b.fares?.[cabinKey] ?? b.fares?.economy ?? 0
        if (sortBy === 'cheapest') return fareA - fareB
        if (sortBy === 'fastest') return a.durationMinutes - b.durationMinutes
        if (sortBy === 'departure') return a.departureTime.localeCompare(b.departureTime)
        return a.stops - b.stops || fareA - fareB
      })
  }, [flights, search.cabin, maxPrice, stopsFilter, airlineFilter, timeWindow, sortBy])

  const resetFilters = () => {
    setStopsFilter('any')
    setAirlineFilter('all')
    setTimeWindow('all')
    setMaxPrice(3000)
    setSortBy('recommended')
  }

  const handleSelectFlight = (flight) => {
    setSelectedFlight(flight)
    setSelectedSeats([])
    setSearch(search)
  }

  const pageTitle =
    !showAllRoutes && origin && destination
      ? `${origin.city} to ${destination.city}`
      : !showAllRoutes && destination
        ? `Flights to ${destination.city}`
        : 'All Available Flights'

  return (
    <>
      <PageIntro
        eyebrow="Live flight search"
        title={pageTitle}
        description="Search live schedules stored in MongoDB. Seat counts and flight statuses synchronise across connected browsers via WebSockets."
      >
        {connected && (
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-navy-700 shadow-card">
            <Radio className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            Live inventory sync active
          </p>
        )}
      </PageIntro>

      <section className="section">
        <div className="container-page">
          {origin && destination && !showAllRoutes && (
            <div className="card mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 p-5 text-sm">
              <p className="flex items-center gap-2 font-semibold text-navy-900">
                {origin.city} ({origin.code})
                {search.tripType === 'round' ? (
                  <ArrowLeftRight className="h-4 w-4 text-sky-brand-500" aria-label="return trip to" />
                ) : (
                  <ArrowRight className="h-4 w-4 text-sky-brand-500" aria-label="one way to" />
                )}
                {destination.city} ({destination.code})
              </p>
              <p className="text-muted">
                {formatDisplayDate(search.departDate)}
                {search.tripType === 'round' && ` to ${formatDisplayDate(search.returnDate)}`}
              </p>
              <p className="text-muted">{passengerSummary(search)}</p>
              <p className="text-muted">{getCabinLabel(search.cabin)}</p>
              <button
                type="button"
                onClick={() => setShowAllRoutes(true)}
                className="ml-auto text-xs font-semibold text-sky-brand-600 hover:underline"
              >
                Show all SKYWAY routes
              </button>
            </div>
          )}

          <div className="card mb-8 p-5 md:p-6">
            <h2 className="sr-only">Change your search</h2>
            <FlightSearchForm
              key={params.toString()}
              initialValues={params.toString() ? search : undefined}
            />
          </div>

          <div className="grid gap-8 lg:grid-cols-[270px_1fr]">
            {/* Filter Sidebar */}
            <aside aria-label="Filter flights" className="card h-fit space-y-6 p-5">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <h2 className="flex items-center gap-2 text-base font-semibold">
                  <Filter className="h-4 w-4 text-sky-brand-500" aria-hidden="true" />
                  Filters
                </h2>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-brand-600 hover:underline"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset
                </button>
              </div>

              <div>
                <p className="field-label">Stops</p>
                <div className="space-y-2 text-sm">
                  {[
                    { value: 'any', label: 'Any number of stops' },
                    { value: '0', label: 'Non-stop only' },
                    { value: '1', label: '1 or more stops' },
                  ].map((option) => (
                    <label key={option.value} className="flex cursor-pointer items-center gap-2">
                      <input
                        type="radio"
                        name="stops"
                        value={option.value}
                        checked={stopsFilter === option.value}
                        onChange={(e) => setStopsFilter(e.target.value)}
                        className="accent-navy-900"
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="filter-max-price" className="field-label">
                  Max base fare: {formatPrice(maxPrice)}
                </label>
                <input
                  id="filter-max-price"
                  type="range"
                  min={150}
                  max={3000}
                  step={50}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full accent-sky-brand-500"
                />
                <div className="mt-1 flex justify-between text-xs text-muted">
                  <span>$150</span>
                  <span>$3,000</span>
                </div>
              </div>

              <div>
                <label htmlFor="filter-airline" className="field-label">
                  Airline
                </label>
                <select
                  id="filter-airline"
                  value={airlineFilter}
                  onChange={(e) => setAirlineFilter(e.target.value)}
                  className="field-control h-10"
                >
                  <option value="all">All airlines</option>
                  {airlines.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="filter-time" className="field-label">
                  Departure time
                </label>
                <select
                  id="filter-time"
                  value={timeWindow}
                  onChange={(e) => setTimeWindow(e.target.value)}
                  className="field-control h-10"
                >
                  <option value="all">Any time</option>
                  <option value="morning">Morning (05:00 – 11:59)</option>
                  <option value="afternoon">Afternoon (12:00 – 17:59)</option>
                  <option value="evening">Evening / Night (18:00 – 04:59)</option>
                </select>
              </div>
            </aside>

            {/* Results Column */}
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted">
                  {loading
                    ? 'Searching live flight schedules...'
                    : `Showing ${filteredFlights.length} of ${flights.length} flight${flights.length === 1 ? '' : 's'}`}
                </p>

                <div className="flex items-center gap-2">
                  <label htmlFor="sort-flights" className="text-xs font-semibold text-navy-700 uppercase">
                    Sort by
                  </label>
                  <select
                    id="sort-flights"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="h-10 rounded-lg border border-navy-200 bg-white px-3 text-sm text-ink focus:border-sky-brand-500 focus:outline-none"
                  >
                    <option value="recommended">Recommended</option>
                    <option value="cheapest">Cheapest first</option>
                    <option value="fastest">Fastest first</option>
                    <option value="departure">Earliest departure</option>
                  </select>
                </div>
              </div>

              {error && (
                <div role="alert" className="card border-danger/30 bg-danger-soft p-5 text-sm text-danger">
                  {error}
                </div>
              )}

              {loading && (
                <div className="space-y-4">
                  {[1, 2, 3].map((idx) => (
                    <div key={idx} className="card h-44 animate-pulse bg-surface p-6" />
                  ))}
                </div>
              )}

              {!loading && !error && filteredFlights.length === 0 && (
                <div className="card p-10 text-center">
                  <Plane className="mx-auto h-10 w-10 text-navy-300" aria-hidden="true" />
                  <h3 className="mt-4 text-lg font-semibold">No flights match this route or filter</h3>
                  <p className="mt-2 text-sm text-muted">
                    Try adjusting your price/stop filters, or view all scheduled SKYWAY routes across our 13 airports.
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <button type="button" onClick={resetFilters} className="btn btn-outline">
                      Reset filters
                    </button>
                    {!showAllRoutes && (
                      <button
                        type="button"
                        onClick={() => setShowAllRoutes(true)}
                        className="btn btn-primary"
                      >
                        Browse all routes
                      </button>
                    )}
                  </div>
                </div>
              )}

              {!loading && !error && filteredFlights.length > 0 && (
                <div className="space-y-4">
                  {filteredFlights.map((flight) => (
                    <FlightCard
                      key={flight._id}
                      flight={flight}
                      cabin={search.cabin}
                      searchQuery={params.toString()}
                      onSelect={handleSelectFlight}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
