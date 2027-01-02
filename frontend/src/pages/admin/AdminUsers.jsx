import { useState, useEffect } from 'react'
import DataTable from '../../components/DataTable'
import Img from '../../components/Img'
import { Badge, Button, Spinner, PageHeading } from '../../components/ui'
import { getAllUsers, setUserVerified } from '../../services/rideService'
import { useToast } from '../../context/ToastContext'

const COLUMNS = [
  { key: 'name', label: 'Member' },
  { key: 'role', label: 'Role' },
  { key: 'city', label: 'City' },
  { key: 'trips', label: 'Trips' },
  { key: 'verified', label: 'Status' },
  { key: 'actions', label: 'Action' },
]

export default function AdminUsers() {
  const toast = useToast()
  const [users, setUsers] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const refresh = () => getAllUsers().then((list) => setUsers(list))

  useEffect(() => {
    let alive = true
    getAllUsers().then((list) => alive && setUsers(list))
    return () => { alive = false }
  }, [])

  const toggleVerify = async (u) => {
    setBusyId(u.id)
    try {
      await setUserVerified(u.id, !u.verified)
      toast(u.verified ? `${u.name} marked unverified.` : `${u.name} verified.`)
      await refresh()
    } finally {
      setBusyId(null)
    }
  }

  if (!users) return <Spinner label="Loading members" />

  return (
    <div>
      <PageHeading
        title="Users"
        subtitle={`${users.length} registered accounts on YATRIO.`}
      />

      <DataTable
        columns={COLUMNS}
        rows={users}
        renderCell={(row, key) => {
          if (key === 'name') {
            return (
              <div className="flex items-center gap-2.5">
                <Img src={row.avatar} alt="" className="h-8 w-8 rounded-full object-cover" />
                <div>
                  <p className="font-semibold text-ink-900">{row.name}</p>
                  <p className="text-xs text-ink-400">{row.email}</p>
                </div>
              </div>
            )
          }
          if (key === 'role') return <Badge tone={row.role === 'admin' ? 'gold' : 'teal'}>{row.role}</Badge>
          if (key === 'city') return row.city || '—'
          if (key === 'trips') return row.trips ?? 0
          if (key === 'verified') return <Badge tone={row.verified ? 'green' : 'gray'}>{row.verified ? 'Verified' : 'Unverified'}</Badge>
          if (key === 'actions') {
            if (row.role === 'admin') return <span className="text-xs text-ink-400">Admin</span>
            return (
              <Button
                variant={row.verified ? 'outline' : 'secondary'}
                className="px-3 py-1.5 text-xs"
                loading={busyId === row.id}
                onClick={() => toggleVerify(row)}
              >
                {row.verified ? 'Unverify' : 'Verify'}
              </Button>
            )
          }
          return null
        }}
      />
    </div>
  )
}
