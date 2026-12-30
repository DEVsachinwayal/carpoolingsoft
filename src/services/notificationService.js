import { load, save } from './storage'
import { NOTIFICATIONS, MESSAGES } from '../data/constants'

let notifications = load('notifications', null) || NOTIFICATIONS
let messages = load('messages', null) || MESSAGES
save('notifications', notifications)
save('messages', messages)

export async function getNotifications() {
  await new Promise((r) => setTimeout(r, 250))
  return notifications
}

export async function markAllRead() {
  await new Promise((r) => setTimeout(r, 150))
  notifications = notifications.map((n) => ({ ...n, unread: false }))
  save('notifications', notifications)
  return { ok: true }
}

export async function getMessages() {
  await new Promise((r) => setTimeout(r, 250))
  return messages
}
