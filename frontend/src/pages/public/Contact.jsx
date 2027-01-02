import { useState } from 'react'
import { Mail, Phone, MapPin } from 'lucide-react'
import { Button, Input, Textarea, Alert } from '../../components/ui'
import { useToast } from '../../context/ToastContext'

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const toast = useToast()

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.name.trim()) errs.name = 'Your name is required.'
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Enter a valid email.'
    if (!form.message.trim()) errs.message = 'Tell us how we can help.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSending(true)
    await new Promise((r) => setTimeout(r, 700))
    setSending(false)
    setSent(true)
    setForm({ name: '', email: '', message: '' })
    toast('Message sent. We usually reply within a day.')
  }

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-display text-3xl font-bold text-teal-900 sm:text-4xl">Contact us</h1>
      <p className="mt-2 text-ink-600">Questions, feedback or a safety concern. We read everything.</p>

      <div className="mt-8 grid gap-6 sm:grid-cols-[1fr_1.4fr]">
        <div className="space-y-4">
          {[
            { icon: Mail, label: 'Email', value: 'hello@yatrio.in' },
            { icon: Phone, label: 'Phone (10am-7pm IST)', value: '1800-000-0000' },
            { icon: MapPin, label: 'Office', value: 'Baner, Pune, Maharashtra 411045' },
          ].map((c) => (
            <div key={c.label} className="flex items-start gap-3 rounded-2xl border border-ink-900/10 bg-white p-4 shadow-sm">
              <c.icon size={20} className="mt-0.5 text-teal-900" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{c.label}</p>
                <p className="text-sm font-medium text-ink-900">{c.value}</p>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={submit} className="rounded-2xl border border-ink-900/10 bg-white p-5 shadow-sm" noValidate>
          {sent && <Alert tone="success">Thanks for writing in. Our team will reply on email soon.</Alert>}
          <div className="space-y-4">
            <Input label="Your name" name="name" value={form.name} onChange={set('name')} error={errors.name} autoComplete="name" />
            <Input label="Email" name="email" type="email" value={form.email} onChange={set('email')} error={errors.email} autoComplete="email" />
            <Textarea label="Message" name="message" rows={5} value={form.message} onChange={set('message')} error={errors.message} />
            <Button type="submit" loading={sending}>{sending ? 'Sending' : 'Send message'}</Button>
          </div>
        </form>
      </div>
    </div>
  )
}
