import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import Img from './Img'

/**
 * Responsive hero background carousel with smooth fade transitions,
 * subtle parallax offset, pause-friendly reduced-motion support, and clean scrim.
 */
export default function HeroCarousel({ slides = [], parallaxY = 0, children }) {
  const [index, setIndex] = useState(0)

  // Reset slide cleanly when country slides change so previous country never lingers
  const slideKey = slides.map((s) => s.url).join('|')
  useEffect(() => {
    setIndex(0)
  }, [slideKey])

  // Gentle auto-advance (disabled under prefers-reduced-motion)
  useEffect(() => {
    if (slides.length <= 1) return
    if (typeof window === 'undefined') return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length)
    }, 6000)
    return () => clearInterval(timer)
  }, [slides.length, slideKey])

  const go = (delta) => {
    if (slides.length <= 1) return
    setIndex((prev) => (prev + delta + slides.length) % slides.length)
  }

  return (
    <section className="relative h-[470px] overflow-hidden bg-teal-950 sm:h-[540px] lg:h-[580px]">
      {/* Slides with smooth crossfade + GPU parallax */}
      <div
        className="absolute inset-0 will-change-transform"
        style={{ transform: `translate3d(0, ${parallaxY}px, 0) scale(1.06)` }}
      >
        {slides.map((slide, i) => (
          <div
            key={slide.id || slide.url}
            className={`absolute inset-0 transition-opacity duration-700 ease-out ${
              i === index ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
            aria-hidden={i !== index}
          >
            <Img
              src={slide.url}
              fallbackSrc="/hero-global-carpool.jpg"
              alt={slide.caption || 'Shared travel journey'}
              className="h-full w-full object-cover object-[center_24%]"
            />
          </div>
        ))}
      </div>

      {/* Editorial scrim for crisp text legibility */}
      <div
        className="absolute inset-0 bg-gradient-to-t from-teal-950/90 via-teal-950/42 to-teal-950/22"
        aria-hidden="true"
      />

      {/* Foreground hero content */}
      {children}

      {/* Minimal carousel controls */}
      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous hero photo"
            className="absolute left-3 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/25 text-white backdrop-blur hover:bg-black/45 sm:inline-flex"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next hero photo"
            className="absolute right-3 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/25 text-white backdrop-blur hover:bg-black/45 sm:inline-flex"
          >
            <ChevronRight size={18} />
          </button>

          <div className="absolute bottom-24 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s.id || i}
                type="button"
                aria-label={`Show slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? 'w-6 bg-marigold-400' : 'w-1.5 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
