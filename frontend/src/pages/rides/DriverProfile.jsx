import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft, MapPin, Calendar, Star, ShieldCheck, BadgeCheck, Clock,
  XCircle, Flag, Ban, Car, Bike,
} from 'lucide-react'
import Img from '../../components/Img'
import RideCard from '../../components/RideCard'
import { Badge, Card, Spinner, EmptyState, Button, Alert, Textarea, Stars } from '../../components/ui'
import { getDriverProfile, getMyDocuments, reportRide } from '../../services/rideService'
import { isUserBlocked, toggleBlockUser } from '../../services/preferencesService'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import { formatDate } from '../../utils/format'
import { getDocumentStatus, getStatusMeta, getVehicleVerificationStatus } from '../../utils/verification'

export default function DriverProfile() {
  const { id } = useParams()
  const { user } = useAuth()
  const { t } = useLanguage()
  const toast = useToast()

  const [data, setData] = useState(null)
  const [docs, setDocs] = useState([])
  const [notFound, setNotFound] = useState(false)
  const [blocked, setBlocked] = useState(() => isUserBlocked(id))
  const [showReport, setShowReport] = useState(false)
  const [reportText, setReportText] = useState('')
  const [reporting, setReporting] = useState(false)

  useEffect(() => {
    let alive = true
    Promise.all([getDriverProfile(id), getMyDocuments(id)]).then(([d, dList]) => {
      if (!alive) return
      if (!d.driver) setNotFound(true)
      else {
        setData(d)
        setDocs(dList)
      }
    })
    return () => { alive = false }
  }, [id])

  if (notFound) {
    return (
      <EmptyState
        title="Member not found"
        body="This profile does not exist."
        action={<Link to="/search"><Button>Back to search</Button></Link>}
      />
    )
  }
  if (!data) return <Spinner label={t('common.loading')} />

  const { driver, rides, reviews, vehicles } = data
  const avg = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : null
  const isSelf = user?.id === driver.id

  const docState = (type) => getDocumentStatus(docs.find((d) => d.type === type))

  const verificationItems = [
    { key: 'identity', label: t('trust.identity'), state: driver.verified ? 'verified' : 'pending_verification' },
    { key: 'licence', label: t('trust.licence'), state: docState('licence') },
    { key: 'rc', label: t('trust.rc'), state: docState('rc') },
    { key: 'insurance', label: t('trust.insurance'), state: docState('insurance') },
  ]

  const renderStateBadge = (state) => {
    const meta = getStatusMeta(state)
    const icon = state === 'verified'
      ? <BadgeCheck size={12} />
      : state === 'pending_verification'
        ? <Clock size={12} />
        : <XCircle size={12} />
    return <Badge tone={meta.tone}>{icon} {meta.label}</Badge>
  }

  const handleBlock = () => {
    const next = toggleBlockUser(driver.id)
    setBlocked(next)
    toast(next ? t('trust.blockedNotice') : 'User unblocked.')
  }

  const handleReport = async (e) => {
    e.preventDefault()
    if (!user) { toast('Log in to report a user.', 'error'); return }
    if (!reportText.trim()) { toast('Please describe your concern.', 'error'); return }
    setReporting(true)
    try {
      await reportRide({
        rideId: rides[0]?.id || 'profile',
        from: user.id,
        subject: `Profile report: ${driver.name}`,
        message: reportText.trim(),
      })
      toast('Report submitted to Trust & Safety team.')
      setReportText('')
      setShowReport(false)
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setReporting(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link to="/search" className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-900 hover:underline">
        <ArrowLeft size={15} aria-hidden="true" /> Back
      </Link>

      {/* Demo Verification Notice */}
      <Alert tone="info">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <ShieldCheck size={15} /> {t('trust.demoBanner')}
        </span>
      </Alert>

      {blocked && (
        <Alert tone="warn">{t('trust.blockedNotice')}</Alert>
      )}

      {/* Profile Header */}
      <Card className="p-6">
        <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
          <Img src={driver.avatar} alt="" className="h-24 w-24 rounded-full object-cover ring-2 ring-teal-900/10" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h1 className="font-display text-2xl font-bold text-ink-900">{driver.name}</h1>
              {renderStateBadge(driver.verified ? 'verified' : 'pending')}
            </div>
            <p className="mt-1 flex flex-wrap items-center justify-center gap-2 text-sm text-ink-600 sm:justify-start">
              <MapPin size={14} aria-hidden="true" /> {driver.city || 'Global'}
              <span>·</span>
              <span>Joined {driver.joined || '2024'}</span>
            </p>
            {driver.bio && <p className="mt-2 text-sm text-ink-600">{driver.bio}</p>}
          </div>

          {!isSelf && (
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" className="px-3.5 py-2 text-xs" onClick={() => setShowReport((s) => !s)}>
                <Flag size={13} /> {t('trust.reportUser')}
              </Button>
              <Button variant={blocked ? 'secondary' : 'danger'} className="px-3.5 py-2 text-xs" onClick={handleBlock}>
                <Ban size={13} /> {blocked ? t('trust.unblockUser') : t('trust.blockUser')}
              </Button>
            </div>
          )}
        </div>

        {/* Key Stats */}
        <div className="mt-6 grid grid-cols-3 gap-4 border-t border-ink-900/8 pt-5 text-center">
          <div>
            <p className="font-display text-2xl font-bold text-teal-900">{driver.trips || 0}</p>
            <p className="text-xs text-ink-400">{t('trust.completedRides')}</p>
          </div>
          <div>
            <p className="flex items-center justify-center gap-1 font-display text-2xl font-bold text-teal-900">
              {avg || driver.rating || '—'} <Star size={16} className="fill-marigold-500 text-marigold-500" />
            </p>
            <p className="text-xs text-ink-400">{t('trust.rating')}</p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-teal-900">{reviews.length}</p>
            <p className="text-xs text-ink-400">{t('trust.reviews')}</p>
          </div>
        </div>
      </Card>

      {/* Inline Report Form */}
      {showReport && (
        <Card className="border-red-200 p-5">
          <h2 className="font-display text-base font-bold text-red-700">{t('trust.reportUser')}</h2>
          <form onSubmit={handleReport} className="mt-3 space-y-3">
            <Textarea
              rows={3}
              placeholder="Describe the safety issue or concern..."
              value={reportText}
              onChange={(e) => setReportText(e.target.value)}
            />
            <div className="flex gap-2">
              <Button type="submit" variant="danger" loading={reporting}>Submit report</Button>
              <Button type="button" variant="outline" onClick={() => setShowReport(false)}>{t('common.cancel')}</Button>
            </div>
          </form>
        </Card>
      )}

      {/* Document Verification Matrix + Safety Guidelines */}
      <div className="grid gap-5 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-display text-base font-bold text-ink-900">{t('trust.title')}</h2>
          <ul className="mt-4 divide-y divide-ink-900/8">
            {verificationItems.map((item) => (
              <li key={item.key} className="flex items-center justify-between py-3">
                <span className="text-sm font-medium text-ink-900">{item.label}</span>
                {renderStateBadge(item.state)}
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-base font-bold text-ink-900">{t('trust.guidelines')}</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-600">
            <li className="flex items-start gap-2"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-teal-700" /> Always check ratings and vehicle number before boarding.</li>
            <li className="flex items-start gap-2"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-teal-700" /> Meet at well-lit, public pickup and drop points.</li>
            <li className="flex items-start gap-2"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-teal-700" /> Share your trip details with family or friends.</li>
            <li className="flex items-start gap-2"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-teal-700" /> Never carry or send unaccompanied parcels or goods.</li>
          </ul>
        </Card>
      </div>

      {/* Registered Vehicles */}
      {vehicles.length > 0 && (
        <Card className="p-6">
          <h2 className="font-display text-base font-bold text-ink-900">{t('trust.vehicles')}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {vehicles.map((v) => {
              const vMeta = getStatusMeta(getVehicleVerificationStatus(v))
              return (
                <div key={v.id} className="flex items-center gap-3 rounded-2xl border border-ink-900/10 p-3">
                  <Img src={v.photo} alt="" className="h-14 w-20 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-sm font-bold text-ink-900">
                      {v.type === 'bike' ? <Bike size={14} className="text-orange-500" /> : <Car size={14} className="text-teal-700" />}
                      <span className="truncate">{v.name}</span>
                    </p>
                    <p className="font-mono text-xs text-ink-400">{v.number}</p>
                    <div className="mt-1"><Badge tone={vMeta.tone}>{vMeta.label}</Badge></div>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      )}

      {/* Upcoming Rides */}
      {rides.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-xl font-bold text-ink-900">Upcoming rides</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {rides.map((r) => (
              <RideCard key={r.id} ride={r} driverName={driver.name} driverAvatar={driver.avatar} driverRating={driver.rating} driverVerified={driver.verified} />
            ))}
          </div>
        </section>
      )}

      {/* Reviews */}
      <section>
        <h2 className="mb-4 font-display text-xl font-bold text-ink-900">{t('trust.reviews')}</h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-ink-400">No reviews yet.</p>
        ) : (
          <ul className="space-y-3">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-2xl border border-ink-900/10 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-ink-900">{r.author}</p>
                  <Stars rating={r.rating} />
                  <span className="ml-auto text-xs text-ink-400"><Calendar size={12} className="mr-1 inline" aria-hidden="true" />{formatDate(r.date)}</span>
                </div>
                <p className="mt-1 text-sm text-ink-600">{r.text}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
