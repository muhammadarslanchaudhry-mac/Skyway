import { Link } from 'react-router-dom'
import { PlaneLanding } from 'lucide-react'

export default function NotFound() {
  return (
    <section className="container-page flex flex-col items-center py-24 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-sky-brand-50 text-sky-brand-600">
        <PlaneLanding className="h-6 w-6" aria-hidden="true" />
      </span>
      <p className="eyebrow mt-6">Error 404</p>
      <h1 className="mt-2 text-3xl font-semibold">We can't find that page</h1>
      <p className="mt-3 max-w-md text-muted">
        The link may be out of date or the address may have a typo. Try searching for a flight from the homepage.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn btn-primary">
          Go to homepage
        </Link>
        <Link to="/destinations" className="btn btn-outline">
          Browse destinations
        </Link>
      </div>
    </section>
  )
}
