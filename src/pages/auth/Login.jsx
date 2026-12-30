import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button, Input, Alert, Card } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { LogIn } from 'lucide-react'

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login, loginDemo } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || (location.state?.from === '/login' ? '/dashboard' : location.state?.from)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.email.trim() || !form.password) {
      setError('Enter your email and password.')
      return
    }
    setLoading(true)
    try {
      const user = await login(form.email, form.password)
      navigate(user.role === 'admin' ? '/admin' : from || '/dashboard', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const demo = async (role) => {
    setError('')
    setLoading(true)
    try {
      const user = await loginDemo(role)
      navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <Card className="p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-teal-900">Welcome back</h1>
        <p className="mt-1 text-sm text-ink-600">Log in to book seats, publish rides and message co-travellers.</p>

        {error && <div className="mt-4"><Alert tone="error">{error}</Alert></div>}

        <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
          <Input label="Email" name="email" type="email" autoComplete="email" value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Password" name="password" type="password" autoComplete="current-password" value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <div className="flex items-center justify-between text-sm">
            <Link to="/forgot-password" className="font-medium text-teal-900 hover:underline">Forgot password?</Link>
          </div>
          <Button type="submit" className="w-full" loading={loading}>
            <LogIn size={16} aria-hidden="true" /> {loading ? 'Logging in' : 'Log in'}
          </Button>
        </form>

        <div className="mt-5 rounded-xl border border-dashed border-teal-900/30 bg-teal-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-900">Demo accounts</p>
          <p className="mt-1 text-xs text-ink-600">One tap signs you in. No password needed.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => demo('user')} disabled={loading}>Demo User</Button>
            <Button variant="outline" onClick={() => demo('admin')} disabled={loading}>Demo Admin</Button>
          </div>
        </div>

        <p className="mt-5 text-center text-sm text-ink-600">
          New to MULUKH? <Link to="/register" className="font-semibold text-teal-900 hover:underline">Create an account</Link>
        </p>
      </Card>
    </div>
  )
}
