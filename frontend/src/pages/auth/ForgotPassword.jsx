import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Input, Alert, Card } from '../../components/ui'
import { forgotPassword } from '../../services/authService'
import { KeyRound } from 'lucide-react'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Enter a valid email.')
      return
    }
    setError('')
    setLoading(true)
    const res = await forgotPassword(email)
    setLoading(false)
    setSent(true)
    setToken(res.resetToken)
  }

  return (
    <div className="mx-auto max-w-md">
      <Card className="p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-teal-900">Forgot password</h1>
        <p className="mt-1 text-sm text-ink-600">Enter your email and we will send a reset link.</p>

        {sent ? (
          <div className="mt-5 space-y-4">
            <Alert tone="success">If an account exists for this email, a reset link is on its way.</Alert>
            <p className="text-xs text-ink-400">Demo notice: no real email is sent{token ? '. Use the button below to continue in the demo.' : '.'}</p>
            {token && (
              <Button className="w-full" onClick={() => navigate('/reset-password?token=' + encodeURIComponent(token))}>
                Continue to reset (demo)
              </Button>
            )}
            <Link to="/login" className="block text-center text-sm font-medium text-teal-900 hover:underline">Back to log in</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
            {error && <Alert tone="error">{error}</Alert>}
            <Input label="Email" name="email" type="email" autoComplete="email" value={email}
              onChange={(e) => setEmail(e.target.value)} />
            <Button type="submit" className="w-full" loading={loading}>
              <KeyRound size={16} aria-hidden="true" /> Send reset link
            </Button>
            <Link to="/login" className="block text-center text-sm font-medium text-teal-900 hover:underline">Back to log in</Link>
          </form>
        )}
      </Card>
    </div>
  )
}
