// Shared validation and pending-action helpers for registration, login, and ride drafts.

const PENDING_ACTION_KEY = 'yatrio.pendingAction'
const RIDE_DRAFT_KEY = 'yatrio.offerRideDraft'

export function isValidEmail(email) {
  return /^\S+@\S+\.\S+$/.test(String(email || '').trim())
}

export function evaluatePasswordStrength(password = '') {
  const pw = String(password || '')
  const checks = {
    length: pw.length >= 8,
    letter: /[A-Za-z]/.test(pw),
    number: /\d/.test(pw),
    special: /[^A-Za-z0-9]/.test(pw),
  }
  const score = Object.values(checks).filter(Boolean).length
  const label = score <= 1 ? 'Weak' : score === 2 ? 'Fair' : score === 3 ? 'Good' : 'Strong'
  const valid = checks.length && checks.letter && checks.number && checks.special
  return { valid, score, label, checks }
}

export function savePendingAction(path) {
  try {
    if (path) sessionStorage.setItem(PENDING_ACTION_KEY, path)
  } catch {
    // ignore storage errors
  }
}

export function getPendingAction() {
  try {
    return sessionStorage.getItem(PENDING_ACTION_KEY) || ''
  } catch {
    return ''
  }
}

export function clearPendingAction() {
  try {
    sessionStorage.removeItem(PENDING_ACTION_KEY)
  } catch {
    // ignore storage errors
  }
}

export function saveRideDraft(draft) {
  try {
    // Avoid storing huge transient route geometry arrays in sessionStorage
    const { routeGeometry, ...lite } = draft || {}
    sessionStorage.setItem(RIDE_DRAFT_KEY, JSON.stringify(lite))
  } catch {
    // ignore storage errors
  }
}

export function loadRideDraft() {
  try {
    const raw = sessionStorage.getItem(RIDE_DRAFT_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function clearRideDraft() {
  try {
    sessionStorage.removeItem(RIDE_DRAFT_KEY)
  } catch {
    // ignore storage errors
  }
}
