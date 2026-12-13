import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BadgePercent, CalendarDays, Headphones, Plane, RefreshCcw, UserRound } from 'lucide-react'
import FlightSearchForm from '../components/FlightSearchForm.jsx'
import DestinationCard from '../components/DestinationCard.jsx'
import SafeImage from '../components/SafeImage.jsx'
import { destinations as fallbackDestinations } from '../data/destinations.js'
import { featuredDeals, getAirport, getCabinLabel } from '../data/flights.js'
import { destinationsApi } from '../services/api.js'
import { addDays, formatPrice, toInputDate } from '../utils/format.js'
import { unsplash } from '../utils/images.js'
import { searchToQuery } from '../utils/search.js'

const HERO_IMAGE = 'photo-1436491865332-7a61a109cc05'
const WHY_IMAGE = 'photo-1530521954074-e64f6810b32d'

const popularIds = ['dubai', 'istanbul', 'london', 'paris', 'kuala-lumpur', 'singapore']
const defaultPopular = popularIds
  .map((id) => fallbackDestinations.find((destination) => destination.id === id))
  .filter(Boolean)

const reasons = [
  {
    icon: BadgePercent,
    title: 'Prices with nothing added later',
    text: 'The fare you see includes taxes and airport fees. Baggage and change rules are listed before you pay.',
  },
  {
    icon: RefreshCcw,
    title: 'Live seat maps & instant updates',
    text: 'Seat selections sync across connected travellers in real time, and flight status changes broadcast live.',
  },
  {
    icon: UserRound,
    title: 'Every trip in one account',
    text: 'Upcoming flights, online check-in, seat changes and saved passenger details sit together in My Bookings.',
  },
  {
    icon: Headphones,
    title: 'Live support at any hour',
    text: 'Message our airline operations desk directly over real-time chat whenever plans change.',
  },
]

const dateLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })

function buildDeal(deal) {
  const departDate = addDays(new Date(), deal.departInDays)
  const returnDate = addDays(departDate, deal.stayNights)
  const search = {
    tripType: 'round',
    from: deal.from,
    to: deal.to,
    departDate: toInputDate(departDate),
    returnDate: toInputDate(returnDate),
    adults: 1,
    children: 0,
    infants: 0,
    cabin: deal.cabin,
  }

  return {
    ...deal,
    origin: getAirport(deal.from),
    destination: getAirport(deal.to),
    dates: `${dateLabel.format(departDate)} to ${dateLabel.format(returnDate)}`,
    href: `/flights?${searchToQuery(search)}`,
  }
}

function SectionHeading({ id, eyebrow, title, lead, action }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={id} className="section-title">
          {title}
        </h2>
        {lead && <p className="section-lead">{lead}</p>}
      </div>
      {action}
    </div>
  )
}

export default function Home() {
  const deals = featuredDeals.map(buildDeal)
  const [popularDestinations, setPopularDestinations] = useState(defaultPopular)

  useEffect(() => {
    let active = true
    destinationsApi
      .list({ featured: 'true' })
      .then((res) => {
        if (active && Array.isArray(res.destinations) && res.destinations.length > 0) {
          setPopularDestinations(res.destinations.slice(0, 6))
        }
      })
      .catch(() => {
        // Keep Stage 1 fallback data if API is offline
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-navy-900">
        <SafeImage
          src={unsplash(HERO_IMAGE, 2000)}
          alt="A passenger jet flying above the clouds"
          fetchPriority="high"
          className="absolute inset-0 -z-10 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-950/90 via-navy-900/65 to-navy-900/25"
          aria-hidden="true"
        />

        <div className="container-page pt-16 pb-44 md:pt-24 md:pb-52 lg:pb-40">
          <div className="max-w-xl">
            <p className="text-xs font-semibold tracking-[0.14em] text-sky-brand-200 uppercase">
              Live distributed booking · 13 airports
            </p>
            <h1 className="mt-3 text-4xl font-semibold text-white md:text-5xl">Your Journey Begins Here.</h1>
            <p className="mt-4 text-base text-navy-100 md:text-lg">
              Compare live fares from our partner airlines, pick seats in real time and manage every booking from one
              account.
            </p>
          </div>
        </div>
      </section>

      {/* Search card overlaps the bottom of the hero */}
      <section id="search" aria-labelledby="search-heading" className="relative z-10 scroll-mt-24">
        <div className="container-page -mt-36 md:-mt-40 lg:-mt-28">
          <div className="rounded-card border border-line bg-white p-5 shadow-raised md:p-7">
            <h2 id="search-heading" className="sr-only">
              Search flights
            </h2>
            <FlightSearchForm />
          </div>
          <p className="mt-3 text-center text-xs text-muted">
            SKYWAY is a full-stack university demonstration powered by React, Node.js, MongoDB and Socket.IO.
          </p>
        </div>
      </section>

      {/* Popular destinations */}
      <section className="section" aria-labelledby="destinations-heading">
        <div className="container-page">
          <SectionHeading
            id="destinations-heading"
            eyebrow="Popular destinations"
            title="Where travellers are flying this season"
            lead="Live destinations and return fares loaded from MongoDB, per person in Economy."
            action={
              <Link to="/destinations" className="btn btn-outline self-start md:self-auto">
                All destinations
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {popularDestinations.map((destination) => (
              <DestinationCard key={destination._id || destination.id || destination.slug} destination={destination} />
            ))}
          </div>
        </div>
      </section>

      {/* Featured offers */}
      <section id="offers" className="section scroll-mt-20 bg-surface" aria-labelledby="offers-heading">
        <div className="container-page">
          <SectionHeading
            id="offers-heading"
            eyebrow="Featured offers"
            title="Fares worth booking now"
            lead="Return prices per person, including taxes. Dates are filled in for you and can be changed."
          />
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {deals.map((deal) => (
              <li key={deal.id} className="card flex flex-col p-5">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-sky-brand-50 px-2.5 py-1 text-xs font-semibold text-sky-brand-700">
                    {getCabinLabel(deal.cabin)}
                  </span>
                  <span className="text-xs text-muted">{deal.note}</span>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-2xl font-semibold text-navy-900">{deal.origin.code}</p>
                    <p className="text-xs text-muted">{deal.origin.city}</p>
                  </div>
                  <div className="flex flex-1 items-center gap-1 px-2 text-navy-300" aria-hidden="true">
                    <span className="h-px flex-1 border-t border-dashed border-navy-300" />
                    <Plane className="h-4 w-4 text-sky-brand-500" />
                    <span className="h-px flex-1 border-t border-dashed border-navy-300" />
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-semibold text-navy-900">{deal.destination.code}</p>
                    <p className="text-xs text-muted">{deal.destination.city}</p>
                  </div>
                </div>
                <p className="sr-only">
                  {deal.origin.city} to {deal.destination.city}
                </p>

                <p className="mt-5 flex items-center gap-2 text-sm text-ink">
                  <CalendarDays className="h-4 w-4 text-navy-400" aria-hidden="true" />
                  {deal.dates}
                </p>

                <div className="mt-5 flex items-end justify-between gap-3 border-t border-line pt-4">
                  <div>
                    <p className="text-xs text-muted">From</p>
                    <p className="text-2xl font-semibold text-navy-900">{formatPrice(deal.price)}</p>
                  </div>
                  <Link
                    to={deal.href}
                    className="btn btn-primary px-4"
                    aria-label={`View deal: ${deal.origin.city} to ${deal.destination.city} from ${formatPrice(deal.price)}`}
                  >
                    View deal
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Why choose SKYWAY */}
      <section id="why-skyway" className="section scroll-mt-20" aria-labelledby="why-heading">
        <div className="container-page grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="overflow-hidden rounded-card bg-navy-100">
            <SafeImage
              src={unsplash(WHY_IMAGE, 1100)}
              alt="A traveller resting in an airport lounge, looking out at a parked aircraft"
              loading="lazy"
              width="1100"
              height="825"
              className="aspect-[4/3] h-full w-full object-cover"
            />
          </div>

          <div>
            <p className="eyebrow">Why choose SKYWAY</p>
            <h2 id="why-heading" className="section-title">
              Clear fares and help when plans change
            </h2>
            <p className="section-lead">
              We show the full price and the fare rules up front, keep seat maps synchronised in real time, and store
              every trip securely in your account.
            </p>

            <ul className="mt-8 grid gap-6 sm:grid-cols-2">
              {reasons.map(({ icon: Icon, title, text }) => (
                <li key={title}>
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-navy-900 text-sky-brand-200">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold">{title}</h3>
                  <p className="mt-1.5 text-sm text-muted">{text}</p>
                </li>
              ))}
            </ul>

            <div className="mt-9 flex flex-wrap gap-3">
              <a href="#search" className="btn btn-primary">
                Search flights
              </a>
              <Link to="/register" className="btn btn-outline">
                Create a free account
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
