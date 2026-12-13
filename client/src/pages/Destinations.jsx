import { useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import PageIntro from '../components/PageIntro.jsx'
import DestinationCard from '../components/DestinationCard.jsx'
import { destinationsApi } from '../services/api.js'
import { destinations as fallbackDestinations } from '../data/destinations.js'

const TAGS = ['All', 'City break', 'Culture', 'Food', 'Family', 'Stopover']

export default function Destinations() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [tag, setTag] = useState('All')
  const [query, setQuery] = useState('')

  useEffect(() => {
    let active = true
    destinationsApi
      .list()
      .then((res) => {
        if (active) setItems(res.destinations ?? [])
      })
      .catch(() => {
        if (active) setItems(fallbackDestinations)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((dest) => {
      if (tag !== 'All' && dest.tag !== tag) return false
      if (!q) return true
      return (
        dest.city.toLowerCase().includes(q) ||
        dest.country.toLowerCase().includes(q) ||
        dest.airportCode.toLowerCase().includes(q) ||
        dest.description.toLowerCase().includes(q)
      )
    })
  }, [items, tag, query])

  return (
    <>
      <PageIntro
        eyebrow="Destinations"
        title="Explore our global route network"
        description="Browse destinations stored in MongoDB, filter by travel style, and jump straight into live flight availability."
      />

      <section className="section">
        <div className="container-page">
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
              {TAGS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setTag(option)}
                  className={[
                    'rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
                    tag === option
                      ? 'bg-navy-900 text-white'
                      : 'border border-line bg-white text-navy-700 hover:bg-navy-50',
                  ].join(' ')}
                >
                  {option}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-navy-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search city, country or code..."
                aria-label="Search destinations"
                className="field-control h-10 pl-9"
              />
            </div>
          </div>

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="card h-96 animate-pulse bg-surface" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="card p-10 text-center text-sm text-muted">
              No destinations matched your filter. Try selecting &ldquo;All&rdquo; or clearing the search box.
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((dest) => (
                <div key={dest._id || dest.id || dest.slug} className="flex flex-col">
                  <DestinationCard destination={dest} />
                  {dest.bestSeason && (
                    <p className="mt-2 px-1 text-xs text-muted">
                      Best season: <strong className="text-navy-800">{dest.bestSeason}</strong>
                      {typeof dest.flightCount === 'number' && dest.flightCount > 0
                        ? ` · ${dest.flightCount} active flight${dest.flightCount > 1 ? 's' : ''}`
                        : ''}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
