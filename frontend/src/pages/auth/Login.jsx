import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LogIn, KeyRound, MessageSquare, Eye, EyeOff } from 'lucide-react'
import { Button, Input, Alert, Card } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { sendOtp } from '../../services/authService'
import { isBackendEnabled } from '../../services/apiClient'
import { clearPendingAction, getPendingAction, savePendingAction } from '../../utils/authValidation'

function resolvePostLoginRoute(user, fromPath) {
  const isAdmin = (user?.role || '').toLowerCase() === 'admin'
  if (isAdmin) return '/admin'
  if (!fromPath || fromPath === '/login' || fromPath === '/register' || fromPath.startsWith('/admin')) {
    return '/dashboard'
  }
  return fromPath
}

export default function Login() {
  const [mode, setMode] = useState('password') // password | otp
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)

  const { user, login, loginWithOtp } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || getPendingAction() || ''
  const backendConnected = isBackendEnabled()

  useEffect(() => {
    if (location.state?.from) savePendingAction(location.state.from)
  }, [location.state?.from])

  useEffect(() => {
    if (user) {
      const target = resolvePostLoginRoute(user, from)
      clearPendingAction()
      navigate(target, { replace: true })
    }
  }, [user, from, navigate])

  useEffect(() => {
    if (countdown <= 0) return
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [countdown])

  const submitPassword = async (e) => {
    e.preventDefault()
    setError('')
    if (!identifier.trim() || !password) {
      setError('Enter your registered email or mobile number and password.')
      return
    }
    setLoading(true)
    try {
      const signedIn = await login(identifier, password)
      const target = resolvePostLoginRoute(signedIn, from)
      clearPendingAction()
      navigate(target, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSendOtp = async () => {
    setError('')
    setInfo('')
    if (!identifier.trim()) {
      setError('Enter your registered email or mobile number.')
      return
    }
    setLoading(true)
    try {
      const res = await sendOtp(identifier, 'sms')
      setOtpSent(true)
      setCountdown(30)
      setInfo(res.message)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const submitOtp = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const signedIn = await loginWithOtp(identifier, otpCode)
      const target = resolvePostLoginRoute(signedIn, from)
      clearPendingAction()
      navigate(target, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <Card className="p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-teal-900">Sign in to YATRIO</h1>
        <p className="mt-1 text-sm text-ink-600">Access your bookings, offered rides, vehicles, and account settings.</p>

        {/* Login Method Switch */}
        <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl bg-cream p-1">
          <button
            type="button"
            onClick={() => { setMode('password'); setError(''); setInfo('') }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'password' ? 'bg-white text-teal-900 shadow-sm' : 'text-ink-600'
            }`}
          >
            <KeyRound size={13} /> Password
          </button>
          <button
            type="button"
            onClick={() => { setMode('otp'); setError(''); setInfo('') }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'otp' ? 'bg-white text-teal-900 shadow-sm' : 'text-ink-600'
            }`}
          >
            <MessageSquare size={13} /> OTP Login
          </button>
        </div>

        {error && <div className="mt-4"><Alert tone="error">{error}</Alert></div>}
        {info && <div className="mt-4"><Alert tone="info">{info}</Alert></div>}

        {mode === 'password' ? (
          <form onSubmit={submitPassword} className="mt-5 space-y-4" noValidate>
            <Input
              label="Email or mobile number"
              name="identifier"
              autoComplete="username"
              placeholder="you@example.com"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
            />
            <div className="relative">
              <Input
                label="Password"
                name="password"
                type={showPw ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-9 text-ink-400 hover:text-ink-900"
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <div className="flex items-center justify-end text-sm">
              <Link to="/forgot-password" className="font-medium text-teal-900 hover:underline">Forgot password?</Link>
            </div>
            <Button type="submit" className="w-full" loading={loading}>
              <LogIn size={16} aria-hidden="true" /> {loading ? 'Signing in' : 'Sign in'}
            </Button>
          </form>
        ) : (
          <form onSubmit={submitOtp} className="mt-5 space-y-4" noValidate>
            {!backendConnected && (
              <Alert tone="warn">
                Server-side OTP login requires the Spring Boot backend and SMS/WhatsApp provider. Use password login in local development mode.
              </Alert>
            )}
            <Input
              label="Registered email or mobile"
              placeholder="you@example.com"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
            />
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              disabled={!backendConnected || countdown > 0 || loading}
              onClick={handleSendOtp}
            >
              {otpSent ? (countdown > 0 ? `Resend OTP in ${countdown}s` : 'Resend OTP') : 'Send OTP'}
            </Button>
            {otpSent && backendConnected && (
              <>
                <Input
                  label="6-digit OTP"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter OTP"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
                <Button type="submit" className="w-full" loading={loading}>Verify & Sign in</Button>
              </>
            )}
          </form>
        )}

        <p className="mt-6 border-t border-ink-900/8 pt-5 text-center text-sm text-ink-600">
          New to YATRIO?{' '}
          <Link to="/register" state={{ from }} className="font-semibold text-teal-900 hover:underline">
            Create an account
          </Link>
        </p>

        {!backendConnected && (
          <p className="mt-3 text-center text-[11px] text-ink-400">
            Local development mode: backend API is not connected. Real server-side authentication activates when <code className="font-mono">VITE_USE_BACKEND=true</code>.
          </p>
        )}
      </Card>
    </div>
  )
}
