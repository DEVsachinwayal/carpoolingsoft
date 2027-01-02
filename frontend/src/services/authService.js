import { delay, load, save } from './storage'
import { users as publicProfilesFallback } from '../data/users'
import { apiRequest, getAuthToken, isBackendEnabled, setAuthToken } from './apiClient'

// Do not auto-create demo user or admin accounts in the auth store.
let users = load('users', [])
const demoOtpStore = new Map()

const normalizePhoneDigits = (raw) => String(raw || '').replace(/\D/g, '')

const publicUser = (u) => {
  if (!u) return null
  const { password, ...rest } = u
  return {
    ...rest,
    role: (rest.role || 'user').toLowerCase(),
    joined: rest.joined || (rest.createdAt
      ? new Date(rest.createdAt).toLocaleString('en-IN', { month: 'long', year: 'numeric' })
      : 'Member'),
  }
}

const findUserByIdentifier = (identifier) => {
  const raw = String(identifier || '').trim()
  const lower = raw.toLowerCase()
  const digits = normalizePhoneDigits(raw)
  return users.find((u) => {
    if (u.email?.toLowerCase() === lower) return true
    if (digits.length >= 7 && normalizePhoneDigits(u.phone).endsWith(digits.slice(-10))) return true
    return false
  })
}

export async function login(identifier, password) {
  if (isBackendEnabled()) {
    const res = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: String(identifier || '').trim(), password },
      auth: false,
    })
    setAuthToken(res.token)
    return publicUser(res.user)
  }
  await delay()
  const user = findUserByIdentifier(identifier)
  if (!user || user.password !== password) {
    throw new Error('Incorrect email/mobile or password. Please check your credentials or create an account.')
  }
  save('session', user.id)
  return publicUser(user)
}

export async function register(payload) {
  const {
    name,
    firstName = '',
    lastName = '',
    email,
    phone = '',
    dialCode = '+91',
    countryCode = 'IN',
    whatsapp = '',
    password,
    dob = '',
    gender = '',
    title = 'Prefer not to say',
    avatar = '',
    mobileVerified = false,
    marketingConsentEmail = false,
    marketingConsentSms = false,
  } = payload

  const fullName = (name || `${firstName} ${lastName}`).trim()
  const cleanEmail = String(email || '').trim().toLowerCase()
  const cleanPhone = String(phone || '').trim()

  if (isBackendEnabled()) {
    const res = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: fullName,
        email: cleanEmail,
        phone: cleanPhone ? `${dialCode} ${cleanPhone}` : '',
        password,
      },
      auth: false,
    })
    setAuthToken(res.token)
    return publicUser(res.user)
  }

  await delay()
  if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    throw new Error('An account with this email already exists.')
  }
  const phoneDigits = normalizePhoneDigits(cleanPhone)
  if (phoneDigits.length >= 7 && users.some((u) => normalizePhoneDigits(u.phone).endsWith(phoneDigits.slice(-10)))) {
    throw new Error('An account with this mobile number already exists.')
  }

  const user = {
    id: 'u' + Date.now(),
    name: fullName,
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email: cleanEmail,
    phone: cleanPhone ? `${dialCode} ${cleanPhone}` : '',
    dialCode,
    countryCode,
    whatsapp: whatsapp ? `${dialCode} ${whatsapp}` : '',
    password,
    role: 'user',
    dob,
    gender,
    title,
    bio: '',
    city: '',
    avatar: avatar || `https://i.pravatar.cc/150?img=${10 + (users.length % 60)}`,
    verified: false,
    mobileVerified: Boolean(mobileVerified),
    marketingConsentEmail: Boolean(marketingConsentEmail),
    marketingConsentSms: Boolean(marketingConsentSms),
    joined: new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' }),
    rating: 0,
    trips: 0,
  }
  users = [...users, user]
  save('users', users)
  save('session', user.id)
  return publicUser(user)
}

/**
 * OTP Adapter (keeps Demo OTP strictly separated from real backend SMS/WhatsApp verification).
 * Never logs OTP codes and never claims a real SMS/WhatsApp message was sent in demo mode.
 */
export async function sendOtp(target, channel = 'sms') {
  const key = normalizePhoneDigits(target) || String(target || '').trim().toLowerCase()
  if (!key) throw new Error('Enter a valid mobile number or email first.')

  if (isBackendEnabled()) {
    return apiRequest('/api/auth/otp/send', {
      method: 'POST',
      body: { target, channel },
      auth: false,
    })
  }

  await delay(400)
  // Generate 6-digit demo code stored in memory only (valid 5 minutes)
  const code = String(Math.floor(100000 + Math.random() * 900000))
  demoOtpStore.set(key, { code, expiresAt: Date.now() + 5 * 60 * 1000 })
  return {
    ok: true,
    mode: 'demo',
    demoCode: code,
    message: `Demo mode: real ${channel.toUpperCase()} delivery is unavailable without backend integration.`,
  }
}

export async function verifyOtp(target, codeInput) {
  const key = normalizePhoneDigits(target) || String(target || '').trim().toLowerCase()
  const entered = String(codeInput || '').replace(/\D/g, '')
  if (entered.length !== 6) {
    throw new Error('Enter the 6-digit OTP code.')
  }

  if (isBackendEnabled()) {
    return apiRequest('/api/auth/otp/verify', {
      method: 'POST',
      body: { target, code: entered },
      auth: false,
    })
  }

  await delay(300)
  const entry = demoOtpStore.get(key)
  if (!entry) {
    throw new Error('No active OTP found. Please request a new code.')
  }
  if (Date.now() > entry.expiresAt) {
    demoOtpStore.delete(key)
    throw new Error('This OTP has expired. Request a new code.')
  }
  if (entry.code !== entered) {
    throw new Error('Incorrect OTP code. Please check and try again.')
  }
  demoOtpStore.delete(key)
  return { ok: true, mode: 'demo', verified: true }
}

export async function loginWithOtp(identifier, codeInput) {
  if (isBackendEnabled()) {
    const res = await apiRequest('/api/auth/login/otp', {
      method: 'POST',
      body: { identifier, code: String(codeInput || '').replace(/\D/g, '') },
      auth: false,
    })
    setAuthToken(res.token)
    return publicUser(res.user)
  }

  const user = findUserByIdentifier(identifier)
  if (!user) throw new Error('No account matches that email or mobile number.')
  await verifyOtp(identifier, codeInput)
  save('session', user.id)
  return publicUser(user)
}

export async function getSession() {
  if (isBackendEnabled()) {
    if (!getAuthToken()) return null
    try {
      const user = await apiRequest('/api/auth/me')
      return publicUser(user)
    } catch {
      setAuthToken('')
      return null
    }
  }
  await delay(150)
  const id = load('session', null)
  if (!id) return null
  return publicUser(users.find((u) => u.id === id))
}

export async function logout() {
  if (isBackendEnabled()) {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' })
    } catch {
      // clear local token regardless
    }
    setAuthToken('')
    return
  }
  await delay(100)
  save('session', null)
}

export async function forgotPassword(email) {
  if (isBackendEnabled()) {
    return apiRequest('/api/auth/forgot-password', {
      method: 'POST',
      body: { email: email.trim() },
      auth: false,
    })
  }
  await delay()
  const user = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
  // Do not reveal whether the email exists.
  return { ok: true, resetToken: user ? user.id : null }
}

export async function resetPassword(userIdOrToken, password) {
  if (isBackendEnabled()) {
    return apiRequest('/api/auth/reset-password', {
      method: 'POST',
      body: { token: userIdOrToken, password },
      auth: false,
    })
  }
  await delay()
  users = users.map((u) => (u.id === userIdOrToken ? { ...u, password } : u))
  save('users', users)
  return { ok: true }
}

export async function updateProfile(userId, updates) {
  if (isBackendEnabled()) {
    const updated = await apiRequest('/api/users/me', {
      method: 'PUT',
      body: updates,
    })
    return publicUser(updated)
  }
  await delay()
  users = users.map((u) => (u.id === userId ? { ...u, ...updates } : u))
  save('users', users)
  return publicUser(users.find((u) => u.id === userId))
}

export async function changePassword(userId, oldPassword, newPassword) {
  if (isBackendEnabled()) {
    return apiRequest('/api/auth/change-password', {
      method: 'POST',
      body: { oldPassword, newPassword },
    })
  }
  await delay()
  const user = users.find((u) => u.id === userId)
  if (!user || user.password !== oldPassword) throw new Error('Current password is wrong.')
  users = users.map((u) => (u.id === userId ? { ...u, password: newPassword } : u))
  save('users', users)
  return { ok: true }
}

export async function getUser(userId) {
  if (isBackendEnabled()) {
    try {
      const user = await apiRequest(`/api/users/${userId}`, { auth: false })
      return publicUser(user)
    } catch {
      return null
    }
  }
  await delay(150)
  const local = users.find((u) => u.id === userId)
  if (local) return publicUser(local)
  // Read-only fallback for seed ride driver cards (never used for login/authentication)
  return publicUser(publicProfilesFallback.find((u) => u.id === userId))
}
