import { useState } from 'react'
import Img from '../../components/Img'
import LocationInput from '../../components/LocationInput'
import { Button, Input, Select, Textarea, Card, Badge, Alert, PageHeading } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useRegion } from '../../context/RegionContext'
import { useToast } from '../../context/ToastContext'

export default function Profile() {
  const { user, updateProfile } = useAuth()
  const { selectedCountry, selectedState } = useRegion()
  const toast = useToast()
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    city: user?.city || '',
    gender: user?.gender || '',
    bio: user?.bio || '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) { setError('Name is required.'); return }
    setSaving(true)
    try {
      await updateProfile({
        name: form.name.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        gender: form.gender,
        bio: form.bio.trim(),
      })
      toast('Profile updated.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <PageHeading
        title="Profile"
        subtitle="Keep your details accurate so drivers and passengers recognise you."
      />

      <Card className="p-6">
        <div className="mb-6 flex flex-col items-center gap-4 border-b border-ink-900/10 pb-6 sm:flex-row">
          <Img src={user?.avatar} alt="" className="h-20 w-20 rounded-full object-cover" />
          <div className="text-center sm:text-left">
            <h2 className="font-display text-xl font-bold text-ink-900">{user?.name}</h2>
            <p className="text-sm text-ink-600">{user?.email}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">
              <Badge tone={user?.verified ? 'green' : 'gold'}>{user?.verified ? 'Verified member' : 'Pending Verification'}</Badge>
              <Badge tone={user?.mobileVerified ? 'green' : 'gray'}>{user?.mobileVerified ? 'Mobile verified' : 'Mobile unverified'}</Badge>
              <Badge tone="teal">Member since {user?.joined || '2024'}</Badge>
            </div>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4">
          {error && <Alert tone="error">{error}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Full name" value={form.name} onChange={set('name')} />
            <Input label="Phone number" value={form.phone} onChange={set('phone')} placeholder="+91 98200 11223" />
            <LocationInput
              id="profile-city"
              label={`City (${selectedCountry.name})`}
              value={form.city}
              onChange={(val) => setForm((prev) => ({ ...prev, city: val }))}
              countryCode={selectedCountry.code}
              stateBias={selectedState}
              placeholder="City, town or district"
            />
            <Select label="Gender" value={form.gender} onChange={set('gender')}>
              <option value="">Prefer not to say</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </Select>
          </div>
          <Textarea
            label="Short bio"
            rows={3}
            placeholder="Tell co-travellers a little about your travel style..."
            value={form.bio}
            onChange={set('bio')}
          />
          <Button type="submit" loading={saving}>Save profile</Button>
        </form>
      </Card>
    </div>
  )
}
