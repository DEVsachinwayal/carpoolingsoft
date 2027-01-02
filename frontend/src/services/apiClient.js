const TOKEN_KEY = 'yatrio.jwt'

// Single-origin by default: requests go to /api/** on the same domain (proxied by Vite in dev, Nginx in prod).
// Optionally override with VITE_API_URL when hosting frontend and API Gateway on different origins.
export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')

// Set VITE_USE_BACKEND=true in frontend/.env to route all requests through the Spring Cloud API Gateway.
export function isBackendEnabled() {
  return String(import.meta.env.VITE_USE_BACKEND || '').toLowerCase() === 'true'
}

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function setAuthToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // ignore storage errors
  }
}

export async function apiRequest(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth) {
    const token = getAuthToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  const endpointLabel = API_BASE_URL || window.location.origin
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error(`Cannot reach YATRIO API Gateway via ${endpointLabel}. Ensure the backend stack is running.`)
  }

  if (response.status === 204) return null

  let payload = null
  const text = await response.text()
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = { message: text }
    }
  }

  if (!response.ok) {
    const err = new Error(payload?.message || payload?.error || `Request failed (${response.status})`)
    err.status = response.status
    err.code = payload?.code
    if (payload?.fields) err.fields = payload.fields
    if (payload?.fieldErrors) err.fields = payload.fieldErrors
    throw err
  }

  return payload
}
