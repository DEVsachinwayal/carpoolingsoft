import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Input, Alert, Card } from '../../components/ui'
import { resetPassword } from '../../services/authService'
import { ShieldCheck } from 'lucide-react'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const [form, setForm] = useState({ password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!token) errs.form = 'This reset link is invalid. Request a new one from the forgot password page.'
    if (form.password.length < 6) errs.password = 'Use at least 6 characters.'
    if (form.password !== form.confirm) errs.confirm = 'Passwords do not match.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setLoading(true)
    try {
      await resetPassword(token, form.password)
      setDone(true)
    } catch (err) {
      setErrors({ form: err.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <Card className="p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-teal-900">Set a new password</h1>
        <p className="mt-1 text-sm text-ink-600">Pick something you have not used before.</p>

        {done ? (
          <div className="mt-5 space-y-4">
            <Alert tone="success">Password updated. Log in with your new password.</Alert>
            <Button className="w-full" onClick={() => navigate('/login')}>Go to log in</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
            {errors.form && <Alert tone="error">{errors.form}</Alert>}
            <Input label="New password" name="password" type="password" autoComplete="new-password"
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} />
            <Input label="Confirm new password" name="confirm" type="password" autoComplete="new-password"
              value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} error={errors.confirm} />
            <Button type="submit" className="w-full" loading={loading}>
              <ShieldCheck size={16} aria-hidden="true" /> {loading ? 'Saving' : 'Save new password'}
            </Button>
            <Link to="/forgot-password" className="block text-center text-sm font-medium text-teal-900 hover:underline">Request a new link</Link>
          </form>
        )}
      </Card>
    </div>
  )
}
