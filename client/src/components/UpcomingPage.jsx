import { Link } from 'react-router-dom'
import { CalendarClock, Check } from 'lucide-react'
import PageIntro from './PageIntro.jsx'

/*
  Used by routes whose full screens are built in the next development stage.
  The route works and links are live; the page says plainly what it will
  contain instead of showing empty boxes.
*/
export default function UpcomingPage({ eyebrow, title, description, features = [], children }) {
  return (
    <>
      <PageIntro eyebrow={eyebrow} title={title} description={description} />
      <section className="container-page py-12 md:py-16">
        {children}
        <div className="card max-w-3xl p-6 md:p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky-brand-50 text-sky-brand-600">
              <CalendarClock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-semibold">This screen arrives in Stage 2</h2>
              <p className="mt-1 text-sm text-muted">
                The route is set up and linked from the site. The full screen will include:
              </p>
            </div>
          </div>
          {features.length > 0 && (
            <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {features.map((feature) => (
                <li key={feature} className="flex items-start gap-2 text-sm text-ink">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                  {feature}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/" className="btn btn-primary">
              Back to home
            </Link>
            <Link to="/destinations" className="btn btn-outline">
              Browse destinations
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
