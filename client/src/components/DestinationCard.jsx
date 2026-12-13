import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import SafeImage from './SafeImage.jsx'
import { formatPrice } from '../utils/format.js'
import { unsplash } from '../utils/images.js'

export default function DestinationCard({ destination }) {
  const { city, country, airportCode, image, alt, description, fromPrice, tag } = destination

  return (
    <article className="group card flex flex-col overflow-hidden">
      <div className="relative aspect-[4/3] overflow-hidden bg-navy-100">
        <SafeImage
          src={unsplash(image, 720)}
          alt={alt}
          loading="lazy"
          width="720"
          height="540"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <span className="absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-navy-800">
          {tag}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-lg font-semibold">{city}</h3>
          <span className="text-xs font-semibold tracking-wider text-navy-500">{airportCode}</span>
        </div>
        <p className="text-sm text-muted">{country}</p>
        <p className="mt-3 line-clamp-2 text-sm text-ink">{description}</p>

        <div className="mt-auto flex items-end justify-between gap-4 pt-5">
          <div>
            <p className="text-xs text-muted">Return from</p>
            <p className="text-xl font-semibold text-navy-900">{formatPrice(fromPrice)}</p>
          </div>
          <Link
            to={`/flights?to=${airportCode}`}
            className="btn btn-outline px-4"
            aria-label={`Find flights to ${city}`}
          >
            Find flights
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  )
}
