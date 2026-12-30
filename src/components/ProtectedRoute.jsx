import { Navigate, useLocation } from 'react-router-dom'
import { Spinner } from './ui'
import { useAuth } from '../context/AuthContext'

// Guards pages that need a signed-in user (optionally an admin).
export default function ProtectedRoute({ children, admin = false }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Spinner label="Checking your session" />
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />
  if (admin && user.role !== 'admin') return <Navigate to="/dashboard" replace />
  return children
}
