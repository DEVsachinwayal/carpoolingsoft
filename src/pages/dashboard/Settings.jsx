import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock, Bell, LogOut } from 'lucide-react'
import { Button, Input, Card, Alert, PageHeading } from '../../components/ui'
import { changePassword } from '../../services/authService'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

export default function Settings() {
  const { user, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [pw, setPw] = useState({ oldPassword: '', newPassword: '', confirm: '' })
  const [pwError, setPwError] = useState('')
  const [pwSaving, setPwSaving] = useState(false)

  const [prefs, setPrefs] = useState({
    rideReminders: true,
    chatAlerts: true,
    promoEmails: false,
  })

  const handlePassword = async (e) => {
    e.preventDefault()
    setPwError('')
    if (!pw.oldPassword || !pw.newPassword) { setPwError('Enter your current and new password.'); return }
    if (pw.newPassword.length < 6) { setPwError('New password must be at least 6 characters.'); return }
    if (pw.newPassword !== pw.confirm) { setPwError('Passwords do not match.'); return }

    setPwSaving(true)
    try {
      await changePassword(user.id, pw.oldPassword, pw.newPassword)
      toast('Password updated (demo).')
      setPw({ oldPassword: '', newPassword: '', confirm: '' })
    } catch (err) {
      setPwError(err.message)
    } finally {
      setPwSaving(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <div className="space-y-6">
      <PageHeading
        title="Settings"
        subtitle="Manage your password, notifications and session."
      />

      <Card className="p-6">
        <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink-900">
          <Lock size={17} className="text-teal-900" /> Change password
        </h2>
        <form onSubmit={handlePassword} className="mt-4 max-w-md space-y-4">
          {pwError && <Alert tone="error">{pwError}</Alert>}
          <Input
            label="Current password"
            type="password"
            value={pw.oldPassword}
            onChange={(e) => setPw({ ...pw, oldPassword: e.target.value })}
          />
          <Input
            label="New password"
            type="password"
            value={pw.newPassword}
            onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
          />
          <Input
            label="Confirm new password"
            type="password"
            value={pw.confirm}
            onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
          />
          <Button type="submit" loading={pwSaving}>Update password</Button>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink-900">
          <Bell size={17} className="text-teal-900" /> Notification preferences
        </h2>
        <div className="mt-4 space-y-3">
          {[
            { key: 'rideReminders', title: 'Ride reminders', desc: 'Get reminded before departure.' },
            { key: 'chatAlerts', title: 'Message alerts', desc: 'Notify when co-travellers send a message.' },
            { key: 'promoEmails', title: 'New route updates', desc: 'Hear when MULUKH launches in new cities.' },
          ].map((item) => (
            <label key={item.key} className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-ink-900/10 p-3.5">
              <div>
                <p className="text-sm font-semibold text-ink-900">{item.title}</p>
                <p className="text-xs text-ink-600">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={(e) => {
                  setPrefs((prev) => ({ ...prev, [item.key]: e.target.checked }))
                  toast('Preference saved.')
                }}
                className="h-4 w-4 accent-teal-900"
              />
            </label>
          ))}
        </div>
      </Card>

      <Card className="flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="font-display text-base font-bold text-ink-900">Sign out</h2>
          <p className="text-xs text-ink-600">End your current demo session on this browser.</p>
        </div>
        <Button variant="outline" onClick={handleLogout}>
          <LogOut size={15} /> Log out
        </Button>
      </Card>
    </div>
  )
}
