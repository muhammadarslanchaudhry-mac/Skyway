import { Link } from 'react-router-dom'

// Brand mark: a navy tile with a sky-blue aircraft. tone="light" is for dark backgrounds.
export default function Logo({ tone = 'dark', onClick }) {
  const wordColour = tone === 'light' ? 'text-white' : 'text-navy-900'

  return (
    <Link to="/" onClick={onClick} className="flex items-center gap-2.5" aria-label="SKYWAY home">
      <svg viewBox="0 0 32 32" className="h-9 w-9 shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill={tone === 'light' ? '#FFFFFF' : '#102A43'} />
        <path
          d="M7 19.5 25 11.5c1.1-.5 2.2.6 1.6 1.6-.2.4-.6.7-1 .9L19 17l-1.2 7.2-2.3 1-.3-6.3-4.6 2-1.6 2.3-1.6.7.6-3.4L7 19.5Z"
          fill="#2499D5"
        />
        <path d="m9 13.5 2-1 6.5 2-3.8 1.7L9 13.5Z" fill={tone === 'light' ? '#102A43' : '#FFFFFF'} />
      </svg>
      <span className={`text-lg font-bold tracking-[0.18em] ${wordColour}`}>SKYWAY</span>
    </Link>
  )
}
