import { load, save } from './storage'
import { NOTIFICATIONS, MESSAGES } from '../data/constants'
import { apiRequest, isBackendEnabled } from './apiClient'

let notifications = load('notifications', null) || NOTIFICATIONS
let messages = load('messages', null) || MESSAGES
save('notifications', notifications)
save('messages', messages)

export async function getNotifications() {
  if (isBackendEnabled()) {
    return apiRequest('/api/notifications/me')
  }
  await new Promise((r) => setTimeout(r, 250))
  return notifications
}

export async function markAllRead() {
  if (isBackendEnabled()) {
    return apiRequest('/api/notifications/mark-all-read', { method: 'POST' })
  }
  await new Promise((r) => setTimeout(r, 150))
  notifications = notifications.map((n) => ({ ...n, unread: false }))
  save('notifications', notifications)
  return { ok: true }
}

export async function getMessages() {
  if (isBackendEnabled()) {
    return apiRequest('/api/messages/conversations')
  }
  await new Promise((r) => setTimeout(r, 250))
  return messages
}
