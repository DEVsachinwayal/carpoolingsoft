import { useState, useEffect } from 'react'
import { MessageSquare, Send } from 'lucide-react'
import Img from '../../components/Img'
import { Button, Card, Badge, Spinner, EmptyState, PageHeading } from '../../components/ui'
import { getMessages } from '../../services/notificationService'
import { useToast } from '../../context/ToastContext'

export default function Messages() {
  const toast = useToast()
  const [threads, setThreads] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [draft, setDraft] = useState('')
  const [replies, setReplies] = useState({})

  useEffect(() => {
    let alive = true
    getMessages().then((list) => {
      if (!alive) return
      setThreads(list)
      if (list.length) setSelectedId(list[0].id)
    })
    return () => { alive = false }
  }, [])

  if (!threads) return <Spinner label="Loading messages" />

  const active = threads.find((t) => t.id === selectedId)

  const handleSend = (e) => {
    e.preventDefault()
    if (!draft.trim() || !active) return
    setReplies((prev) => ({
      ...prev,
      [active.id]: [...(prev[active.id] || []), { id: Date.now(), text: draft.trim(), time: 'Just now' }],
    }))
    setDraft('')
    toast('Demo message sent.')
  }

  return (
    <div>
      <PageHeading
        title="Messages"
        subtitle="Coordinate pickup landmarks and luggage with co-travellers (demo chat)."
      />

      {threads.length === 0 ? (
        <EmptyState
          icon={<MessageSquare size={32} />}
          title="No conversations yet"
          body="Book or publish a ride to start chatting with co-travellers."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
          <Card className="p-2">
            <ul className="space-y-1">
              {threads.map((t) => {
                const isSelected = t.id === selectedId
                return (
                  <li key={t.id}>
                    <button
                      onClick={() => setSelectedId(t.id)}
                      className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${
                        isSelected ? 'bg-teal-50 text-teal-900' : 'hover:bg-cream'
                      }`}
                    >
                      <Img src={t.avatar} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-ink-900">{t.person}</p>
                          <span className="text-[11px] text-ink-400">{t.time}</span>
                        </div>
                        <p className="truncate text-xs text-ink-600">{t.last}</p>
                      </div>
                      {t.unread && <Badge tone="gold">New</Badge>}
                    </button>
                  </li>
                )
              })}
            </ul>
          </Card>

          <Card className="flex min-h-[380px] flex-col p-0">
            {active && (
              <>
                <div className="flex items-center gap-3 border-b border-ink-900/10 p-4">
                  <Img src={active.avatar} alt="" className="h-9 w-9 rounded-full object-cover" />
                  <div>
                    <p className="font-display text-sm font-bold text-ink-900">{active.person}</p>
                    <p className="text-xs text-ink-400">Co-traveller · Demo chat</p>
                  </div>
                </div>

                <div className="flex-1 space-y-3 p-4">
                  <div className="max-w-[80%] rounded-2xl rounded-tl-sm bg-teal-50 px-4 py-2.5 text-sm text-ink-900">
                    <p>{active.last}</p>
                    <p className="mt-1 text-[11px] text-ink-400">{active.time}</p>
                  </div>
                  {(replies[active.id] || []).map((msg) => (
                    <div key={msg.id} className="ml-auto max-w-[80%] rounded-2xl rounded-tr-sm bg-teal-900 px-4 py-2.5 text-sm text-white">
                      <p>{msg.text}</p>
                      <p className="mt-1 text-[11px] text-teal-200">{msg.time}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSend} className="flex gap-2 border-t border-ink-900/10 p-3">
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 rounded-xl border border-ink-900/15 bg-white px-3.5 py-2 text-sm focus:border-teal-900 focus:outline-none"
                  />
                  <Button type="submit" disabled={!draft.trim()}>
                    <Send size={15} /> Send
                  </Button>
                </form>
              </>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}
