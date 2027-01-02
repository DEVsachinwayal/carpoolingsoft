import { useState } from 'react'

// Indian travel photo with a graceful local fallback.
export default function Img({ src, alt = '', className = '', fallbackSrc }) {
  const [current, setCurrent] = useState(src)
  const [failed, setFailed] = useState(false)

  if (failed || !current) {
    return (
      <div className={`flex items-center justify-center bg-teal-100 text-teal-900 ${className}`} role="img" aria-label={alt}>
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M3 17l6-6 4 4 3-3 5 5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="9" cy="8" r="1.5" />
        </svg>
      </div>
    )
  }

  return (
    <img
      src={current}
      alt={alt}
      loading="lazy"
      className={className}
      onError={() => {
        if (fallbackSrc && current !== fallbackSrc) setCurrent(fallbackSrc)
        else setFailed(true)
      }}
    />
  )
}
