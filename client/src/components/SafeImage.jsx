import { useState } from 'react'
import fallbackImage from '../assets/travel-fallback.svg'

/*
  An <img> that swaps to a local illustration if the photo fails to load,
  for example when the visitor is offline or a CDN blocks the request.
  The layout keeps its shape either way, so nothing jumps or breaks.
*/
export default function SafeImage({ src, alt, className = '', ...rest }) {
  const [failedSrc, setFailedSrc] = useState(null)
  const failed = failedSrc === src

  return (
    <img
      src={failed ? fallbackImage : src}
      alt={alt}
      className={`${className} ${failed ? 'bg-navy-100' : ''}`}
      onError={() => setFailedSrc(src)}
      decoding="async"
      {...rest}
    />
  )
}
