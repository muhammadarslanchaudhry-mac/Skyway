import { Link } from 'react-router-dom'
import { ArrowRight, Briefcase, Clock, Plane, ShieldCheck, Star, Users } from 'lucide-react'
import { formatDuration, formatPrice, statusBadgeClass } from '../utils/format.js'
import { getCabinLabel } from '../data/flights.js'

export default function FlightCard({ flight, cabin = 'economy', searchQuery = '', onSelect }) {
  const unitPrice = flight.fares?.[cabin] ?? flight.fares?.economy ?? 0
  const detailHref = searchQuery ? `/flights/${flight._id}?${searchQuery}` : `/flights/${flight._id}`
  const isCancelled = flight.status === 'Cancelled'

  return (
    <article className="card overflow-hidden transition-shadow duration-150 hover:shadow-raised">
      <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:justify-between">
        {/* Airline + Route Timeline */}
        <div className="flex-1 space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 text-xs font-bold text-sky-brand-200">
              {flight.airlineCode}
            </span>
            <div>
              <p className="text-sm font-semibold text-navy-900">
                {flight.airline}{' '}
                <span className="font-normal text-muted">· {flight.flightNumber}</span>
              </p>
              <p className="text-xs text-muted">{flight.aircraft}</p>
            </div>
            <span className={`ml-auto rounded-full px-2.5 py-0.5 text-xs font-semibold lg:ml-2 ${statusBadgeClass(flight.status)}`}>
              {flight.status}
            </span>
            <span className="rounded-full bg-navy-50 px-2.5 py-0.5 text-xs font-medium text-navy-700">
              Gate {flight.gate} · {flight.terminal}
            </span>
          </div>

          <div className="grid grid-cols-[auto_1fr_auto] items-center gap-4">
            <div>
              <p className="text-2xl font-semibold text-navy-900">{flight.departureTime}</p>
              <p className="text-sm font-semibold text-navy-700">{flight.origin?.code}</p>
              <p className="text-xs text-muted">{flight.origin?.city}</p>
            </div>

            <div className="flex flex-col items-center px-2">
              <p className="flex items-center gap-1 text-xs font-medium text-muted">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {formatDuration(flight.durationMinutes)}
              </p>
              <div className="my-1.5 flex w-full items-center gap-1.5">
                <span className="h-2 w-2 rounded-full border-2 border-sky-brand-500 bg-white" />
                <span className="h-px flex-1 border-t border-dashed border-navy-300" />
                <Plane className="h-4 w-4 text-sky-brand-500" aria-hidden="true" />
                <span className="h-px flex-1 border-t border-dashed border-navy-300" />
                <span className="h-2 w-2 rounded-full bg-sky-brand-500" />
              </div>
              <p className="text-xs text-muted">
                {flight.stops === 0
                  ? 'Non-stop'
                  : `${flight.stops} stop${flight.stops > 1 ? 's' : ''}${flight.stopoverCity ? ` via ${flight.stopoverCity}` : ''}`}
              </p>
            </div>

            <div className="text-right">
              <p className="text-2xl font-semibold text-navy-900">{flight.arrivalTime}</p>
              <p className="text-sm font-semibold text-navy-700">{flight.destination?.code}</p>
              <p className="text-xs text-muted">{flight.destination?.city}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-3 text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <Briefcase className="h-3.5 w-3.5 text-navy-400" aria-hidden="true" />
              {flight.baggage?.cabin} · {flight.baggage?.checked}
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-navy-400" aria-hidden="true" />
              <strong className={flight.availableSeats <= 10 ? 'text-danger' : 'text-navy-800'}>
                {flight.availableSeats} seats left
              </strong>
            </span>
            {flight.refundable && (
              <span className="flex items-center gap-1.5 text-success">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Flexible fare
              </span>
            )}
            {flight.reviewCount > 0 && (
              <span className="flex items-center gap-1 text-navy-800">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                {flight.averageRating} ({flight.reviewCount})
              </span>
            )}
          </div>
        </div>

        {/* Price & Action */}
        <div className="flex items-center justify-between gap-4 border-t border-line pt-4 lg:w-52 lg:flex-col lg:items-end lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          <div className="lg:text-right">
            <span className="rounded-full bg-sky-brand-50 px-2.5 py-0.5 text-xs font-semibold text-sky-brand-700">
              {getCabinLabel(cabin)}
            </span>
            <p className="mt-2 text-2xl font-bold text-navy-900">{formatPrice(unitPrice)}</p>
            <p className="text-xs text-muted">per adult · base fare</p>
          </div>

          {isCancelled ? (
            <button type="button" disabled className="btn btn-outline w-auto lg:w-full">
              Flight Cancelled
            </button>
          ) : (
            <Link
              to={detailHref}
              onClick={() => onSelect?.(flight)}
              className="btn btn-primary w-auto lg:w-full"
            >
              Select flight
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}
