import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Input, Alert, Card } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { UserPlus } from 'lucide-react'

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const validate = () => {
    const errs = {}
    if (!form.name.trim()) errs.name = 'Your name is required.'
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Enter a valid email.'
    if (!/^[+0-9][0-9\s+-]{8,14}$/.test(form.phone.trim())) errs.phone = 'Enter a valid phone number.'
    if (form.password.length < 6) errs.password = 'Use at least 6 characters.'
    if (form.password !== form.confirm) errs.confirm = 'Passwords do not match.'
    return errs
  }

  const submit = async (e) => {
    e.preventDefault()
    const errs = validate()
    setErrors(errs)
    if (Object.keys(errs).length) return
    setLoading(true)
    try {
      await register(form)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setErrors({ email: err.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <Card className="p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-teal-900">Create your account</h1>
        <p className="mt-1 text-sm text-ink-600">One account works as both passenger and driver.</p>

        <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
          <Input label="Full name" name="name" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} />
          <Input label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
          <Input label="Phone" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} error={errors.phone} hint="10 digit Indian mobile number" />
          <Input label="Password" name="password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} />
          <Input label="Confirm password" name="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
          <Button type="submit" className="w-full" loading={loading}>
            <UserPlus size={16} aria-hidden="true" /> {loading ? 'Creating account' : 'Sign up'}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-ink-600">
          Already have an account? <Link to="/login" className="font-semibold text-teal-900 hover:underline">Log in</Link>
        </p>
        <p className="mt-2 text-center text-xs text-ink-400">Demo build. Your details stay in this browser only.</p>
      </Card>
    </div>
  )
}
