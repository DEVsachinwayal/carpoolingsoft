import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Flag } from 'lucide-react'
import { Button, Input, Textarea, Alert, Card, Spinner, EmptyState } from '../../components/ui'
import { reportRide, getRide } from '../../services/rideService'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

const SUBJECTS = ['Safety concern', 'Late or no show', 'Bad behaviour', 'Price issue', 'Parcel or goods request', 'Other']

export default function ReportRide() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [ride, setRide] = useState(null)
  const [form, setForm] = useState({ subject: SUBJECTS[0], message: '' })
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    let alive = true
    getRide(id).then((r) => alive && setRide(r))
    return () => { alive = false }
  }, [id])

  if (!ride) return <Spinner label="Loading ride" />
  if (!user) return <EmptyState title="Log in to report" body="You need an account to report a ride." action={<Link to="/login"><Button>Log in</Button></Link>} />

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.message.trim() || form.message.trim().length < 10) errs.message = 'Describe what happened in at least 10 characters.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSending(true)
    try {
      await reportRide({ rideId: id, from: user.id, subject: form.subject, message: form.message })
      setDone(true)
      toast('Report sent. Our team will review it.')
    } catch (err) {
      setErrors({ message: err.message })
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <button onClick={() => navigate(`/rides/${id}`)} className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-teal-900 hover:underline">
        <ArrowLeft size={15} aria-hidden="true" /> Back to ride
      </button>

      <Card className="p-6">
        <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-teal-900"><Flag size={20} aria-hidden="true" /> Report this ride</h1>
        <p className="mt-1 text-sm text-ink-600">{ride.from} to {ride.to}, {ride.date}. Our trust and safety team reviews every report.</p>

        {done ? (
          <div className="mt-5 space-y-4">
            <Alert tone="success">Thank you for speaking up. Your report is with our safety team and we may contact you on email.</Alert>
            <Link to={`/rides/${id}`}><Button variant="outline" className="w-full">Back to ride</Button></Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
            <div>
              <label htmlFor="subject" className="mb-1.5 block text-sm font-medium text-ink-900">What is it about?</label>
              <select id="subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full rounded-xl border border-ink-900/15 bg-white px-3.5 py-2.5 text-sm focus:border-teal-900 focus:outline-none">
                {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <Textarea label="Tell us what happened" name="message" rows={5} value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })} error={errors.message} />
            <Button type="submit" variant="danger" className="w-full" loading={sending}>Send report</Button>
          </form>
        )}
      </Card>
    </div>
  )
}
