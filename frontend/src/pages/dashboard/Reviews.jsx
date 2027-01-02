import { useState, useEffect, useCallback } from 'react'
import { Star, MessageSquarePlus } from 'lucide-react'
import { Button, Select, Textarea, Card, Alert, Spinner, EmptyState, PageHeading, Stars } from '../../components/ui'
import { getReviewsFor, getReviewsByAuthor, addReview, getAllUsers } from '../../services/rideService'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { formatDate } from '../../utils/format'

export default function Reviews() {
  const { user } = useAuth()
  const toast = useToast()
  const [received, setReceived] = useState(null)
  const [written, setWritten] = useState(null)
  const [drivers, setDrivers] = useState([])
  const [tab, setTab] = useState('received')

  const [form, setForm] = useState({ driverId: '', rating: 5, text: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const refresh = useCallback(async () => {
    const [rec, wrt, allUsers] = await Promise.all([
      getReviewsFor(user.id),
      getReviewsByAuthor(user.id),
      getAllUsers(),
    ])
    setReceived(rec)
    setWritten(wrt)
    const others = allUsers.filter((u) => u.id !== user.id && u.role === 'user')
    setDrivers(others)
    setForm((prev) => ({ ...prev, driverId: prev.driverId || others[0]?.id || '' }))
  }, [user.id])

  useEffect(() => {
    refresh()
  }, [refresh])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.driverId) { setError('Pick a member to review.'); return }
    if (!form.text.trim()) { setError('Write a short note about the ride.'); return }
    setSaving(true)
    try {
      await addReview(form.driverId, user.id, user.name, form.rating, form.text)
      toast('Review published. Thank you!')
      setForm((prev) => ({ ...prev, rating: 5, text: '' }))
      await refresh()
      setTab('written')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (!received || !written) return <Spinner label="Loading reviews" />

  const activeList = tab === 'received' ? received : written

  return (
    <div>
      <PageHeading
        title="Reviews"
        subtitle="Build trust in the YATRIO community by sharing honest trip feedback."
      />

      <Card className="mb-6 p-6">
        <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink-900">
          <MessageSquarePlus size={18} className="text-teal-900" /> Write a review
        </h2>
        <form onSubmit={submit} className="mt-4 space-y-4">
          {error && <Alert tone="error">{error}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Member / driver" value={form.driverId} onChange={(e) => setForm({ ...form, driverId: e.target.value })}>
              {drivers.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.city || 'India'})</option>)}
            </Select>
            <Select label="Rating" value={form.rating} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}>
              {[5, 4, 3, 2, 1].map((r) => <option key={r} value={r}>{r} star{r > 1 ? 's' : ''}</option>)}
            </Select>
          </div>
          <Textarea
            label="Your feedback"
            rows={3}
            placeholder="Was the driver punctual and safe? How was the trip?"
            value={form.text}
            onChange={(e) => setForm({ ...form, text: e.target.value })}
          />
          <Button type="submit" loading={saving}>Post review</Button>
        </form>
      </Card>

      <div className="mb-4 flex gap-2">
        <button
          onClick={() => setTab('received')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            tab === 'received' ? 'bg-teal-900 text-white' : 'border border-ink-900/15 bg-white text-ink-600'
          }`}
        >
          Received ({received.length})
        </button>
        <button
          onClick={() => setTab('written')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            tab === 'written' ? 'bg-teal-900 text-white' : 'border border-ink-900/15 bg-white text-ink-600'
          }`}
        >
          Written by me ({written.length})
        </button>
      </div>

      {activeList.length === 0 ? (
        <EmptyState
          icon={<Star size={32} />}
          title={tab === 'received' ? 'No reviews received yet' : 'No reviews written yet'}
          body="Ratings from completed trips appear here."
        />
      ) : (
        <div className="space-y-3">
          {activeList.map((r) => {
            const target = drivers.find((d) => d.id === r.driverId)?.name || r.driverId
            return (
              <Card key={r.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-ink-900">
                    {tab === 'received' ? r.author : `For ${target}`}
                  </p>
                  <Stars rating={r.rating} />
                  <span className="ml-auto text-xs text-ink-400">{formatDate(r.date)}</span>
                </div>
                <p className="mt-2 text-sm text-ink-600">{r.text}</p>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
