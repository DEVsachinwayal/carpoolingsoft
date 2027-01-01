import { useState, useEffect } from 'react'
import { X, ChevronLeft, ChevronRight, Camera } from 'lucide-react'
import Img from './Img'
import { Badge } from './ui'

/**
 * Reusable lazy-loaded country photography gallery with skeleton placeholders,
 * category filter pills, responsive grid, and keyboard-accessible lightbox.
 */
export default function CountryPhotoGallery({ countryName, photos = [], loading = false }) {
  const [category, setCategory] = useState('All')
  const [lightboxIndex, setLightboxIndex] = useState(null)

  useEffect(() => {
    setCategory('All')
    setLightboxIndex(null)
  }, [countryName])

  const categories = ['All', ...new Set(photos.map((p) => p.category).filter(Boolean))]
  const visible = category === 'All' ? photos : photos.filter((p) => p.category === category)

  useEffect(() => {
    if (lightboxIndex === null) return
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxIndex(null)
      if (e.key === 'ArrowRight') setLightboxIndex((i) => (i + 1) % visible.length)
      if (e.key === 'ArrowLeft') setLightboxIndex((i) => (i - 1 + visible.length) % visible.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightboxIndex, visible.length])

  return (
    <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900 sm:text-2xl">
            Discover {countryName}
          </h2>
          <p className="mt-1 text-xs text-ink-400">
            {loading
              ? 'Loading country photography…'
              : `${photos.length} curated destination & travel photos · lazy loaded`}
          </p>
        </div>

        {!loading && categories.length > 2 && (
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  category === cat
                    ? 'bg-teal-900 text-white'
                    : 'border border-ink-900/10 bg-white text-ink-600 hover:bg-teal-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Loading Skeletons */}
      {loading && (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[4/3] animate-pulse rounded-2xl bg-ink-900/10" aria-hidden="true" />
          ))}
        </div>
      )}

      {/* Responsive Lazy-Loaded Photo Grid */}
      {!loading && visible.length > 0 && (
        <div className="perspective-container mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {visible.map((photo, idx) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setLightboxIndex(idx)}
              className="card-3d group relative aspect-[4/3] overflow-hidden rounded-2xl border border-ink-900/10 bg-cream text-left shadow-sm"
            >
              <Img
                src={photo.thumb || photo.url}
                fallbackSrc="/hero-global-carpool.jpg"
                alt={photo.caption}
                className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/75 via-black/15 to-transparent p-3 opacity-90 transition group-hover:opacity-100">
                <span className="truncate text-xs font-semibold text-white">{photo.caption}</span>
                <span className="text-[10px] text-white/75">{photo.category}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {!loading && visible.length === 0 && (
        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-dashed border-ink-900/15 bg-white p-6 text-sm text-ink-600">
          <Camera size={20} className="shrink-0 text-teal-700" />
          <span>No destination photos loaded for {countryName} right now. Check your connection and try again.</span>
        </div>
      )}

      {/* Lightbox Viewer */}
      {lightboxIndex !== null && visible[lightboxIndex] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-3xl bg-teal-950 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close lightbox"
              onClick={() => setLightboxIndex(null)}
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70"
            >
              <X size={18} />
            </button>

            <div className="relative aspect-[16/10] bg-black">
              <img
                src={visible[lightboxIndex].url || visible[lightboxIndex].thumb}
                alt={visible[lightboxIndex].caption}
                className="h-full w-full object-contain"
              />
              {visible.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() => setLightboxIndex((i) => (i - 1 + visible.length) % visible.length)}
                    className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() => setLightboxIndex((i) => (i + 1) % visible.length)}
                    className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70"
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-white">
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold">{visible[lightboxIndex].caption}</p>
                <p className="text-[11px] text-teal-200/75">
                  {countryName} · Source: {visible[lightboxIndex].source}
                </p>
              </div>
              <Badge tone="gold">{lightboxIndex + 1} / {visible.length}</Badge>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
