// Tiny async helper: simulates network delay so pages show loading states.
export const delay = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms))

// Read/write a slice of localStorage with JSON, always falling back safely.
export function load(key, fallback) {
  try {
    const raw = localStorage.getItem('mulukh.' + key)
    if (raw === null) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function save(key, value) {
  try {
    localStorage.setItem('mulukh.' + key, JSON.stringify(value))
  } catch {
    // storage full or blocked; demo keeps working in memory only
  }
}

export function remove(key) {
  try {
    localStorage.removeItem('mulukh.' + key)
  } catch {
    // ignore
  }
}

export const isPastDate = (dateStr) => {
  if (!dateStr) return true
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return new Date(dateStr + 'T00:00:00') < today
}
