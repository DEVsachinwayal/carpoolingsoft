import { useState, useEffect } from 'react'
import DataTable from '../../components/DataTable'
import { Badge, Button, Spinner, PageHeading } from '../../components/ui'
import { getRegions, setRegionActive } from '../../services/rideService'
import { useToast } from '../../context/ToastContext'

const COLUMNS = [
  { key: 'city', label: 'City' },
  { key: 'state', label: 'State' },
  { key: 'active', label: 'Availability' },
  { key: 'actions', label: 'Action' },
]

export default function AdminRegions() {
  const toast = useToast()
  const [regions, setRegions] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const refresh = () => getRegions().then((list) => setRegions(list))

  useEffect(() => {
    let alive = true
    getRegions().then((list) => alive && setRegions(list))
    return () => { alive = false }
  }, [])

  const toggleRegion = async (reg) => {
    setBusyId(reg.id)
    try {
      await setRegionActive(reg.id, !reg.active)
      toast(`${reg.city} is now ${reg.active ? 'paused' : 'active'}.`)
      await refresh()
    } finally {
      setBusyId(null)
    }
  }

  if (!regions) return <Spinner label="Loading regions" />

  return (
    <div>
      <PageHeading
        title="Regional availability"
        subtitle="Control which cities are actively supported on YATRIO."
      />

      <DataTable
        columns={COLUMNS}
        rows={regions}
        renderCell={(row, key) => {
          if (key === 'city') return <span className="font-semibold text-ink-900">{row.city}</span>
          if (key === 'state') return row.state
          if (key === 'active') return <Badge tone={row.active ? 'green' : 'gray'}>{row.active ? 'Active' : 'Paused'}</Badge>
          if (key === 'actions') {
            return (
              <Button
                variant={row.active ? 'outline' : 'secondary'}
                className="px-3 py-1.5 text-xs"
                loading={busyId === row.id}
                onClick={() => toggleRegion(row)}
              >
                {row.active ? 'Pause' : 'Activate'}
              </Button>
            )
          }
          return null
        }}
      />
    </div>
  )
}
