import { useEffect, useRef, useState } from 'react'
import { MapPin, Navigation } from 'lucide-react'
import { resolveCoords } from '../services/preferencesService'

let leafletPromise = null

function loadLeaflet() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'))
  if (window.L) return Promise.resolve(window.L)
  if (leafletPromise) return leafletPromise

  leafletPromise = new Promise((resolve, reject) => {
    if (!document.querySelector('link[data-leaflet-css]')) {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
      link.setAttribute('data-leaflet-css', 'true')
      document.head.appendChild(link)
    }

    const script = document.createElement('script')
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
    script.async = true
    script.onload = () => resolve(window.L)
    script.onerror = () => {
      leafletPromise = null
      reject(new Error('Could not load map library'))
    }
    document.head.appendChild(script)
  })
  return leafletPromise
}

function makeDotIcon(L, color, label) {
  return L.divIcon({
    className: 'yatrio-map-marker',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:999px;background:${color};color:#fff;font-weight:700;font-size:11px;border:2.5px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3);">${label}</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  })
}

/**
 * Interactive route preview map powered by Leaflet + OpenStreetMap tiles.
 * Renders the actual OSRM road polyline when `routeGeometry` is provided.
 */
export default function RouteMap({
  from,
  to,
  fromMeta,
  toMeta,
  stops = [],
  routeGeometry = [],
  heightClass = 'h-64',
  className = '',
}) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const [mapError, setMapError] = useState(false)

  const points = []
  const startCoords = resolveCoords(from, fromMeta)
  if (startCoords) points.push({ label: 'A', name: from || 'Pickup', role: 'Start', color: '#0f4c4a', ...startCoords })

  stops.forEach((s, idx) => {
    const name = typeof s === 'string' ? s : s?.name
    if (!name) return
    const coords = resolveCoords(name, typeof s === 'string' ? null : s)
    if (coords) {
      points.push({ label: String(idx + 1), name, role: `Stop ${idx + 1}`, color: '#f59e0b', ...coords })
    }
  })

  const endCoords = resolveCoords(to, toMeta)
  if (endCoords) points.push({ label: 'B', name: to || 'Destination', role: 'Destination', color: '#ea580c', ...endCoords })

  const hasRoadLine = Array.isArray(routeGeometry) && routeGeometry.length >= 2
  const pointKey = `${points.map((p) => `${p.lat.toFixed(3)},${p.lon.toFixed(3)},${p.name}`).join('|')}|geom:${hasRoadLine ? routeGeometry.length : 0}`

  useEffect(() => {
    if (!containerRef.current || (points.length === 0 && !hasRoadLine)) return
    let alive = true

    loadLeaflet()
      .then((L) => {
        if (!alive || !containerRef.current) return
        setMapError(false)

        if (mapRef.current) {
          mapRef.current.remove()
          mapRef.current = null
        }

        const map = L.map(containerRef.current, { scrollWheelZoom: false })
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap',
          maxZoom: 18,
        }).addTo(map)

        let bounds = null
        if (hasRoadLine) {
          const roadLine = L.polyline(routeGeometry, { color: '#0f4c4a', weight: 4.5, opacity: 0.92 }).addTo(map)
          bounds = roadLine.getBounds()
        } else if (points.length >= 2) {
          const approxLine = L.polyline(
            points.map((p) => [p.lat, p.lon]),
            { color: '#0f4c4a', weight: 3.5, opacity: 0.65, dashArray: '8, 6' }
          ).addTo(map)
          bounds = approxLine.getBounds()
        }

        points.forEach((p) => {
          L.marker([p.lat, p.lon], { icon: makeDotIcon(L, p.color, p.label) })
            .addTo(map)
            .bindPopup(`<strong>${p.role}:</strong> ${p.name}`)
        })

        if (bounds && bounds.isValid()) {
          map.fitBounds(bounds, { padding: [36, 36] })
        } else if (points.length === 1) {
          map.setView([points[0].lat, points[0].lon], 11)
        }

        mapRef.current = map
      })
      .catch(() => {
        if (alive) setMapError(true)
      })

    return () => {
      alive = false
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pointKey])

  if ((points.length === 0 && !hasRoadLine) || mapError) {
    return (
      <div className={`flex flex-col justify-center rounded-2xl border border-ink-900/10 bg-teal-50/70 p-5 ${heightClass} ${className}`}>
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-teal-900">
          <Navigation size={14} aria-hidden="true" />
          <span>Route overview</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink-900">
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 shadow-sm">
            <MapPin size={13} className="text-teal-700" /> {from || 'Start'}
          </span>
          {stops.map((s, i) => {
            const name = typeof s === 'string' ? s : s?.name
            if (!name) return null
            return (
              <span key={`${name}-${i}`} className="inline-flex items-center gap-1 text-xs text-ink-600">
                → <span className="rounded-full bg-marigold-100 px-2.5 py-0.5 font-medium text-ink-900">{name}</span>
              </span>
            )
          })}
          <span className="text-ink-400">→</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 shadow-sm">
            <MapPin size={13} className="text-orange-500" /> {to || 'Destination'}
          </span>
        </div>
        <p className="mt-3 text-xs text-ink-400">
          {mapError ? 'Interactive map offline — route stops shown above.' : 'Enter locations to preview the road route on the map.'}
        </p>
      </div>
    )
  }

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-ink-900/10 ${heightClass} ${className}`}>
      <div ref={containerRef} className="h-full w-full z-0" aria-label={`Interactive route map from ${from} to ${to}`} />
      <div className="pointer-events-none absolute bottom-2 left-2 z-[400] flex flex-wrap gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-ink-900 shadow backdrop-blur-sm">
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-teal-900" /> Start</span>
        {stops.length > 0 && <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-marigold-500" /> Stop</span>}
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-orange-500" /> Drop</span>
        {hasRoadLine && <span className="text-teal-900">· OSRM Road Route</span>}
      </div>
    </div>
  )
}
