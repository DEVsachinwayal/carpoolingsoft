import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, ArrowRight, Eye, EyeOff, CheckCircle2, XCircle,
  Mail, User, Lock, Phone, ShieldCheck, Upload, MessageSquare,
} from 'lucide-react'
import { Button, Input, Select, Alert, Card, Badge } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useRegion } from '../../context/RegionContext'
import { useToast } from '../../context/ToastContext'
import { sendOtp, verifyOtp } from '../../services/authService'
import { validatePhoneNumber } from '../../services/routingService'
import {
  clearPendingAction,
  evaluatePasswordStrength,
  getPendingAction,
  isValidEmail,
  savePendingAction,
} from '../../utils/authValidation'

const STEPS = [
  { id: 1, label: 'Email', icon: Mail },
  { id: 2, label: 'Profile', icon: User },
  { id: 3, label: 'Password', icon: Lock },
  { id: 4, label: 'Mobile', icon: Phone },
  { id: 5, label: 'Verify', icon: ShieldCheck },
]

export default function Register() {
  const { user, register } = useAuth()
  const { countries, selectedCountry } = useRegion()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const defaultCountry = selectedCountry?.code && selectedCountry.code !== 'ALL'
    ? selectedCountry
    : countries.find((c) => c.code === 'IN') || countries[0]

  const intendedFrom = location.state?.from || getPendingAction() || ''

  useEffect(() => {
    if (location.state?.from) savePendingAction(location.state.from)
  }, [location.state?.from])

  useEffect(() => {
    if (user) {
      const target = intendedFrom && !intendedFrom.startsWith('/admin')
        ? intendedFrom
        : (user.role === 'admin' ? '/admin' : '/dashboard')
      clearPendingAction()
      navigate(target, { replace: true })
    }
  }, [user, intendedFrom, navigate])

  const [step, setStep] = useState(1)
  const [error, setError] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)

  // Step 5 OTP state
  const [otpChannel, setOtpChannel] = useState('sms')
  const [otpSent, setOtpSent] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [otpVerified, setOtpVerified] = useState(false)
  const [otpInfo, setOtpInfo] = useState('')
  const [demoNoticeCode, setDemoNoticeCode] = useState('')
  const [otpBusy, setOtpBusy] = useState(false)
  const [countdown, setCountdown] = useState(0)

  const [form, setForm] = useState({
    email: '',
    marketingConsentEmail: false,
    firstName: '',
    lastName: '',
    dob: '',
    gender: '',
    title: 'Prefer not to say',
    avatar: '',
    password: '',
    confirm: '',
    countryCode: defaultCountry?.code || 'IN',
    phone: '',
    sameWhatsapp: true,
    whatsapp: '',
    marketingConsentSms: false,
  })

  useEffect(() => {
    if (countdown <= 0) return
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [countdown])

  const activeCountry = countries.find((c) => c.code === form.countryCode) || defaultCountry
  const dialCode = activeCountry?.dialCode || '+91'
  const pwStrength = evaluatePasswordStrength(form.password)
  const fullTargetPhone = `${dialCode}${form.phone.replace(/\D/g, '')}`

  const set = (key) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((prev) => ({ ...prev, [key]: val }))
    setError('')
  }

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 1_500_000) {
      setError('Profile photo must be smaller than 1.5 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => setForm((prev) => ({ ...prev, avatar: String(reader.result || '') }))
    reader.readAsDataURL(file)
  }

  const validateStep = (s) => {
    if (s === 1) {
      if (!isValidEmail(form.email)) return 'Enter a valid email address.'
    }
    if (s === 2) {
      if (!form.firstName.trim()) return 'First name is required.'
      if (!form.lastName.trim()) return 'Last name is required.'
      if (!form.dob) return 'Date of birth is required.'
      const birth = new Date(`${form.dob}T00:00:00`)
      const minAge = new Date()
      minAge.setFullYear(minAge.getFullYear() - 18)
      if (Number.isNaN(birth.getTime()) || birth > minAge) {
        return 'You must be at least 18 years old to create a YATRIO account.'
      }
    }
    if (s === 3) {
      if (!pwStrength.valid) {
        return 'Password must be at least 8 characters with a letter, a number, and a special character.'
      }
      if (form.password !== form.confirm) return 'Passwords do not match.'
    }
    if (s === 4) {
      const phoneErr = validatePhoneNumber(form.phone, form.countryCode)
      if (phoneErr) return phoneErr
      if (!form.sameWhatsapp) {
        const waErr = validatePhoneNumber(form.whatsapp, form.countryCode)
        if (waErr) return `WhatsApp: ${waErr}`
      }
    }
    return ''
  }

  const nextStep = () => {
    const err = validateStep(step)
    if (err) { setError(err); return }
    setError('')
    setStep((s) => Math.min(5, s + 1))
  }

  const handleSendOtp = async () => {
    setError('')
    setOtpBusy(true)
    try {
      const res = await sendOtp(fullTargetPhone, otpChannel)
      setOtpSent(true)
      setCountdown(30)
      setOtpVerified(false)
      setOtpInfo(res.message || `OTP requested via ${otpChannel.toUpperCase()}.`)
      setDemoNoticeCode(res.mode === 'demo' ? res.demoCode || '' : '')
    } catch (err) {
      setError(err.message)
    } finally {
      setOtpBusy(false)
    }
  }

  const handleVerifyOtp = async () => {
    setError('')
    setOtpBusy(true)
    try {
      await verifyOtp(fullTargetPhone, otpCode)
      setOtpVerified(true)
      setDemoNoticeCode('')
      toast('Mobile number verified.')
    } catch (err) {
      setError(err.message)
    } finally {
      setOtpBusy(false)
    }
  }

  const finishRegistration = async () => {
    setError('')
    setLoading(true)
    try {
      await register({
        name: `${form.firstName.trim()} ${form.lastName.trim()}`,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        dialCode,
        countryCode: form.countryCode,
        whatsapp: form.sameWhatsapp ? form.phone.trim() : form.whatsapp.trim(),
        password: form.password,
        dob: form.dob,
        gender: form.gender,
        title: form.title,
        avatar: form.avatar,
        mobileVerified: otpVerified,
        marketingConsentEmail: form.marketingConsentEmail,
        marketingConsentSms: form.marketingConsentSms,
      })
      const target = intendedFrom && !intendedFrom.startsWith('/admin') ? intendedFrom : '/dashboard'
      clearPendingAction()
      toast(otpVerified ? 'Account created & mobile verified!' : 'Account created! You can verify your mobile anytime.')
      navigate(target, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const progress = Math.round((step / STEPS.length) * 100)

  return (
    <div className="mx-auto max-w-xl">
      {intendedFrom === '/offer-ride' || intendedFrom === '/publish' ? (
        <div className="mb-4">
          <Alert tone="info">
            Create your free YATRIO account (or <Link to="/login" state={{ from: intendedFrom }} className="font-semibold underline">log in</Link>) to continue offering your ride.
          </Alert>
        </div>
      ) : null}

      {/* Progress Indicator */}
      <div className="mb-5">
        <div className="mb-2 flex justify-between text-[11px] font-semibold text-ink-400">
          {STEPS.map((st) => (
            <span key={st.id} className={st.id <= step ? 'text-teal-900' : ''}>
              {st.id}. {st.label}
            </span>
          ))}
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-ink-900/10">
          <div className="h-full rounded-full bg-teal-900 transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <Card className="p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-teal-900">Create your YATRIO account</h1>
        <p className="mt-1 text-sm text-ink-600">One account works as both Passenger and Driver.</p>

        {error && <div className="mt-4"><Alert tone="error">{error}</Alert></div>}

        <div className="mt-6 space-y-4">
          {/* Step 1: Email */}
          {step === 1 && (
            <>
              <Input
                label="Email address"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={set('email')}
              />
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-ink-900/10 bg-cream/60 p-3.5 text-xs text-ink-600">
                <input
                  type="checkbox"
                  checked={form.marketingConsentEmail}
                  onChange={set('marketingConsentEmail')}
                  className="mt-0.5 accent-teal-900"
                />
                <span>
                  <strong className="text-ink-900">Optional:</strong> Send me route recommendations, offers, and YATRIO updates by email. Uncheck anytime in Settings.
                </span>
              </label>
            </>
          )}

          {/* Step 2: Personal Info */}
          {step === 2 && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="First name" autoComplete="given-name" value={form.firstName} onChange={set('firstName')} />
                <Input label="Last name" autoComplete="family-name" value={form.lastName} onChange={set('lastName')} />
                <Input label="Date of birth" type="date" value={form.dob} onChange={set('dob')} />
                <Select label="Gender (optional)" value={form.gender} onChange={set('gender')}>
                  <option value="">Prefer not to say</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </Select>
              </div>
              <Select label="How would you like to be addressed?" value={form.title} onChange={set('title')}>
                <option value="Miss / Madam">Miss / Madam</option>
                <option value="Sir">Sir</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </Select>
              <div className="rounded-xl border border-dashed border-ink-900/15 bg-cream/50 p-4">
                <p className="mb-2 text-xs font-semibold text-ink-900">Profile photo (optional)</p>
                <div className="flex flex-wrap items-center gap-3">
                  {form.avatar && (
                    <img src={form.avatar} alt="Preview" className="h-12 w-12 rounded-full object-cover ring-2 ring-teal-900/15" />
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ink-900/15 bg-white px-3.5 py-2 text-xs font-semibold text-ink-900 hover:bg-teal-50">
                    <Upload size={13} /> Upload image
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="sr-only" />
                  </label>
                  <span className="text-[11px] text-ink-400">Max 1.5 MB. You can add it later too.</span>
                </div>
              </div>
            </>
          )}

          {/* Step 3: Password */}
          {step === 3 && (
            <>
              <div className="relative">
                <Input
                  label="Password"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={set('password')}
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

              {/* Password Strength Meter */}
              <div className="space-y-2 rounded-xl bg-cream p-3.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-ink-600">Password strength</span>
                  <span className={pwStrength.valid ? 'text-green-700' : 'text-marigold-600'}>{pwStrength.label}</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((lvl) => (
                    <div
                      key={lvl}
                      className={`h-1.5 rounded-full transition ${
                        lvl <= pwStrength.score
                          ? pwStrength.score >= 4 ? 'bg-green-600' : pwStrength.score >= 3 ? 'bg-teal-700' : 'bg-marigold-500'
                          : 'bg-ink-900/10'
                      }`}
                    />
                  ))}
                </div>
                <ul className="grid grid-cols-2 gap-1 text-[11px]">
                  {[
                    ['length', '8+ characters'],
                    ['letter', 'At least 1 letter'],
                    ['number', 'At least 1 number'],
                    ['special', 'At least 1 special char'],
                  ].map(([k, txt]) => (
                    <li key={k} className={`flex items-center gap-1 ${pwStrength.checks[k] ? 'text-green-700' : 'text-ink-400'}`}>
                      {pwStrength.checks[k] ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                      {txt}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="relative">
                <Input
                  label="Confirm password"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.confirm}
                  onChange={set('confirm')}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((s) => !s)}
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-3 top-9 text-ink-400 hover:text-ink-900"
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </>
          )}

          {/* Step 4: Mobile Number (All 195 Countries) */}
          {step === 4 && (
            <>
              <div>
                <label htmlFor="reg-country" className="mb-1.5 block text-sm font-medium text-ink-900">
                  Country & calling code ({countries.length} countries)
                </label>
                <select
                  id="reg-country"
                  value={form.countryCode}
                  onChange={set('countryCode')}
                  className="w-full rounded-xl border border-ink-900/15 bg-white px-3.5 py-2.5 text-sm text-ink-900 focus:border-teal-900 focus:outline-none"
                >
                  {countries.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.name} ({c.code}{c.dialCode ? ` ${c.dialCode}` : ''})
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label={`Mobile number (${dialCode})`}
                type="tel"
                autoComplete="tel"
                placeholder={form.countryCode === 'IN' ? '9822011223' : '5550102030'}
                value={form.phone}
                onChange={set('phone')}
              />

              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-ink-900">
                <input
                  type="checkbox"
                  checked={form.sameWhatsapp}
                  onChange={set('sameWhatsapp')}
                  className="accent-teal-900"
                />
                Use same mobile number for WhatsApp
              </label>

              {!form.sameWhatsapp && (
                <Input
                  label={`WhatsApp number (${dialCode})`}
                  type="tel"
                  value={form.whatsapp}
                  onChange={set('whatsapp')}
                />
              )}

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-ink-900/10 bg-cream/60 p-3.5 text-xs text-ink-600">
                <input
                  type="checkbox"
                  checked={form.marketingConsentSms}
                  onChange={set('marketingConsentSms')}
                  className="mt-0.5 accent-teal-900"
                />
                <span>
                  <strong className="text-ink-900">Optional:</strong> Receive promotional SMS or WhatsApp updates. Unchecked by default and never shared publicly.
                </span>
              </label>
            </>
          )}

          {/* Step 5: Mobile Verification (OTP) */}
          {step === 5 && (
            <div className="space-y-4">
              <Alert tone="info">
                <strong>Demo Mode Notice:</strong> Real SMS and WhatsApp OTP delivery requires the Java Spring Boot backend + provider credentials. When connected, OTP codes are generated and verified strictly server-side.
              </Alert>

              <p className="text-sm text-ink-600">
                Verify <strong className="text-ink-900">{activeCountry?.flag} {dialCode} {form.phone}</strong>
              </p>

              <div className="flex gap-2">
                {['sms', 'whatsapp'].map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setOtpChannel(ch)}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      otpChannel === ch ? 'border-teal-900 bg-teal-900 text-white' : 'border-ink-900/15 bg-white text-ink-600'
                    }`}
                  >
                    <MessageSquare size={13} /> {ch === 'sms' ? 'SMS' : 'WhatsApp'}
                  </button>
                ))}
              </div>

              {!otpVerified && (
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="secondary" loading={otpBusy && !otpSent} disabled={countdown > 0} onClick={handleSendOtp}>
                    {otpSent ? (countdown > 0 ? `Resend OTP in ${countdown}s` : 'Resend OTP') : `Send OTP via ${otpChannel.toUpperCase()}`}
                  </Button>
                </div>
              )}

              {otpInfo && (
                <p className="text-xs text-ink-600">
                  {otpInfo}
                  {demoNoticeCode && (
                    <span className="ml-1 font-mono font-bold text-teal-900">(Demo test code: {demoNoticeCode})</span>
                  )}
                </p>
              )}

              {otpSent && !otpVerified && (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <Input
                    className="flex-1"
                    label="6-digit OTP"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                  <Button type="button" loading={otpBusy} onClick={handleVerifyOtp}>Verify OTP</Button>
                </div>
              )}

              {otpVerified && (
                <div className="flex items-center gap-2 rounded-xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-800">
                  <Badge tone="green"><CheckCircle2 size={13} /> Verified</Badge>
                  <span>Mobile number verified for this session.</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Navigation Buttons */}
        <div className="mt-8 flex items-center justify-between gap-3 border-t border-ink-900/8 pt-5">
          <Button type="button" variant="ghost" onClick={() => { setError(''); setStep((s) => Math.max(1, s - 1)) }} disabled={step === 1}>
            <ArrowLeft size={15} /> Back
          </Button>

          {step < 5 ? (
            <Button type="button" onClick={nextStep} className="rounded-full px-6">
              Continue <ArrowRight size={15} />
            </Button>
          ) : (
            <Button type="button" loading={loading} onClick={finishRegistration} className="rounded-full px-6">
              {otpVerified ? 'Complete registration' : 'Finish (verify later)'}
            </Button>
          )}
        </div>

        <p className="mt-5 text-center text-sm text-ink-600">
          Already have an account? <Link to="/login" state={{ from: intendedFrom }} className="font-semibold text-teal-900 hover:underline">Log in</Link>
        </p>
      </Card>
    </div>
  )
}
