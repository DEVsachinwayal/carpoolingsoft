// Small, reusable building blocks shared by every page.

export function Button({ variant = 'primary', className = '', children, loading = false, ...props }) {
  const base = 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 focus-visible:outline-2 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none'
  const styles = {
    primary: 'bg-marigold-500 text-ink-900 shadow-sm hover:bg-marigold-400 hover:shadow',
    secondary: 'bg-teal-900 text-white shadow-sm hover:bg-teal-800 hover:shadow',
    outline: 'border border-ink-900/15 bg-white text-teal-900 hover:border-teal-700/40 hover:bg-teal-50',
    danger: 'bg-red-600 text-white hover:bg-red-700',
    ghost: 'text-teal-900 hover:bg-teal-50',
  }
  return (
    <button className={`${base} ${styles[variant]} ${className}`} disabled={loading || props.disabled} {...props}>
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
      )}
      {children}
    </button>
  )
}

export function Input({ label, error, hint, className = '', id, ...props }) {
  const inputId = id || props.name
  return (
    <div className={className}>
      {label && <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-ink-900">{label}</label>}
      <input
        id={inputId}
        aria-invalid={!!error}
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-teal-900 focus:outline-none ${error ? 'border-red-400' : 'border-ink-900/15'}`}
        {...props}
      />
      {error ? <p className="mt-1 text-xs text-red-600" role="alert">{error}</p> : hint ? <p className="mt-1 text-xs text-ink-400">{hint}</p> : null}
    </div>
  )
}

export function Select({ label, error, className = '', id, children, ...props }) {
  const inputId = id || props.name
  return (
    <div className={className}>
      {label && <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-ink-900">{label}</label>}
      <select
        id={inputId}
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink-900 focus:border-teal-900 focus:outline-none ${error ? 'border-red-400' : 'border-ink-900/15'}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-1 text-xs text-red-600" role="alert">{error}</p>}
    </div>
  )
}

export function Textarea({ label, error, className = '', id, ...props }) {
  const inputId = id || props.name
  return (
    <div className={className}>
      {label && <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-ink-900">{label}</label>}
      <textarea
        id={inputId}
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-teal-900 focus:outline-none ${error ? 'border-red-400' : 'border-ink-900/15'}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-red-600" role="alert">{error}</p>}
    </div>
  )
}

export function Badge({ tone = 'teal', children }) {
  const tones = {
    teal: 'bg-teal-50 text-teal-900 border-teal-200',
    gold: 'bg-marigold-100 text-ink-900 border-marigold-400/60',
    orange: 'bg-orange-50 text-orange-700 border-orange-200',
    green: 'bg-green-50 text-green-800 border-green-200',
    red: 'bg-red-50 text-red-700 border-red-200',
    gray: 'bg-ink-900/5 text-ink-600 border-ink-900/10',
  }
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone] || tones.teal}`}>{children}</span>
}

export function Card({ className = '', children }) {
  return <div className={`rounded-2xl border border-ink-900/10 bg-white p-5 shadow-sm ${className}`}>{children}</div>
}

export function Alert({ tone = 'info', children }) {
  const tones = {
    info: 'bg-teal-50 border-teal-200 text-teal-900',
    success: 'bg-green-50 border-green-200 text-green-800',
    error: 'bg-red-50 border-red-200 text-red-700',
    warn: 'bg-marigold-100 border-marigold-400/50 text-ink-900',
  }
  return <div role="alert" className={`rounded-xl border px-4 py-3 text-sm ${tones[tone]}`}>{children}</div>
}

export function Spinner({ label = 'Loading' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-ink-600" role="status" aria-live="polite">
      <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-teal-900 border-t-transparent" aria-hidden="true" />
      <span className="text-sm">{label}...</span>
    </div>
  )
}

export function EmptyState({ icon, title, body, action }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-ink-900/20 bg-white px-6 py-14 text-center">
      {icon && <div className="text-teal-700">{icon}</div>}
      <h3 className="font-display text-lg font-semibold text-ink-900">{title}</h3>
      {body && <p className="max-w-sm text-sm text-ink-600">{body}</p>}
      {action}
    </div>
  )
}

export function PageHeading({ title, subtitle, back }) {
  return (
    <div className="mb-6">
      {back}
      <h1 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-ink-600">{subtitle}</p>}
    </div>
  )
}

export function Stars({ rating = 0, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} aria-label={`Rated ${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width="14" height="14" viewBox="0 0 24 24" fill={i <= Math.round(rating) ? '#F2A71B' : '#d9d5cc'} aria-hidden="true">
          <path d="M12 2l2.9 6.26L21.5 9.27l-4.75 4.63L17.8 20.5 12 17.27 6.2 20.5l1.05-6.6L2.5 9.27l6.6-2.01z" />
        </svg>
      ))}
    </span>
  )
}

export function RideCardSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-ink-900/10 bg-white p-5 shadow-sm" aria-hidden="true">
      <div className="flex justify-between">
        <div className="space-y-2">
          <div className="h-4 w-28 rounded bg-ink-900/10" />
          <div className="h-3 w-20 rounded bg-ink-900/10" />
        </div>
        <div className="h-6 w-14 rounded bg-ink-900/10" />
      </div>
      <div className="my-5 space-y-2.5">
        <div className="h-3.5 w-3/4 rounded bg-ink-900/10" />
        <div className="h-3.5 w-2/3 rounded bg-ink-900/10" />
      </div>
      <div className="flex items-center justify-between border-t border-ink-900/8 pt-3.5">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-full bg-ink-900/10" />
          <div className="h-3 w-24 rounded bg-ink-900/10" />
        </div>
        <div className="h-5 w-16 rounded-full bg-ink-900/10" />
      </div>
    </div>
  )
}
