import { useState, useEffect } from 'react'
import { Bell, CheckCheck } from 'lucide-react'
import { Button, Card, Badge, Spinner, EmptyState, PageHeading } from '../../components/ui'
import { getNotifications, markAllRead } from '../../services/notificationService'
import { useToast } from '../../context/ToastContext'
import { useLanguage } from '../../context/LanguageContext'

export default function Notifications() {
  const toast = useToast()
  const { t } = useLanguage()
  const [items, setItems] = useState(null)
  const [marking, setMarking] = useState(false)

  useEffect(() => {
    let alive = true
    getNotifications().then((list) => alive && setItems(list))
    return () => { alive = false }
  }, [])

  const handleMarkAll = async () => {
    setMarking(true)
    try {
      await markAllRead()
      setItems((prev) => prev.map((n) => ({ ...n, unread: false })))
      toast('All notifications marked as read.')
    } finally {
      setMarking(false)
    }
  }

  if (!items) return <Spinner label="Loading notifications" />

  const unreadCount = items.filter((n) => n.unread).length

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <PageHeading
          title={t('nav.notifications')}
          subtitle={unreadCount ? `${unreadCount} ${t('nav.unreadUpdates')}` : t('nav.allCaughtUp')}
        />
        {unreadCount > 0 && (
          <Button variant="outline" loading={marking} onClick={handleMarkAll}>
            <CheckCheck size={15} /> {t('nav.markAllRead')}
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<Bell size={32} />}
          title="No notifications"
          body="Ride reminders, booking updates and verification alerts will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <Card
              key={n.id}
              className={`flex items-start gap-3 ${n.unread ? 'border-marigold-400/60 bg-marigold-100/20' : ''}`}
            >
              <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${n.unread ? 'bg-marigold-100 text-ink-900' : 'bg-teal-50 text-teal-900'}`}>
                <Bell size={16} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-sm font-bold text-ink-900">{n.title}</h2>
                  {n.unread && <Badge tone="gold">Unread</Badge>}
                  <span className="ml-auto text-xs text-ink-400">{n.time}</span>
                </div>
                <p className="mt-1 text-sm text-ink-600">{n.body}</p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
