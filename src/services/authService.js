import { delay, load, save } from './storage'
import { users as seedUsers } from '../data/users'

let users = load('users', null) || seedUsers
save('users', users)

const publicUser = (u) => {
  if (!u) return null
  const { password, ...rest } = u
  return rest
}

export async function login(email, password) {
  await delay()
  const user = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
  if (!user || user.password !== password) {
    throw new Error('Wrong email or password. Try the demo buttons below.')
  }
  save('session', user.id)
  return publicUser(user)
}

export async function loginDemo(role) {
  await delay()
  const user = users.find((u) => u.role === role)
  if (!user) throw new Error('Demo account not found.')
  save('session', user.id)
  return publicUser(user)
}

export async function register({ name, email, phone, password }) {
  await delay()
  if (users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
    throw new Error('An account with this email already exists.')
  }
  const user = {
    id: 'u' + Date.now(),
    name, email: email.trim(), phone, password,
    role: 'user', gender: '', bio: '', city: '',
    avatar: 'https://i.pravatar.cc/150?img=' + (10 + (users.length % 60)),
    verified: false, joined: new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' }),
    rating: 0, trips: 0,
  }
  users = [...users, user]
  save('users', users)
  save('session', user.id)
  return publicUser(user)
}

export async function getSession() {
  await delay(150)
  const id = load('session', null)
  if (!id) return null
  return publicUser(users.find((u) => u.id === id))
}

export async function logout() {
  await delay(100)
  save('session', null)
}

export async function forgotPassword(email) {
  await delay()
  const user = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
  // Do not reveal whether the email exists.
  return { ok: true, resetToken: user ? user.id : null }
}

export async function resetPassword(userId, password) {
  await delay()
  users = users.map((u) => (u.id === userId ? { ...u, password } : u))
  save('users', users)
  return { ok: true }
}

export async function updateProfile(userId, updates) {
  await delay()
  users = users.map((u) => (u.id === userId ? { ...u, ...updates } : u))
  save('users', users)
  return publicUser(users.find((u) => u.id === userId))
}

export async function changePassword(userId, oldPassword, newPassword) {
  await delay()
  const user = users.find((u) => u.id === userId)
  if (!user || user.password !== oldPassword) throw new Error('Current password is wrong.')
  users = users.map((u) => (u.id === userId ? { ...u, password: newPassword } : u))
  save('users', users)
  return { ok: true }
}

export async function getUser(userId) {
  await delay(150)
  return publicUser(users.find((u) => u.id === userId))
}
