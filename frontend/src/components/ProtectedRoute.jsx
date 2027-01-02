import { Navigate, useLocation } from 'react-router-dom'
import { Spinner } from './ui'
import { useAuth } from '../context/AuthContext'
import { savePendingAction } from '../utils/authValidation'

// Guards pages that require authentication (and optionally the ADMIN role).
export default function ProtectedRoute({ children, admin = false }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Spinner label="Checking your session" />
  if (!user) {
    const returnTo = `${location.pathname}${location.search || ''}`
    savePendingAction(returnTo)
    // New users clicking Offer a Ride are guided through multi-step registration first.
    const authTarget = ['/offer-ride', '/publish'].includes(location.pathname) ? '/register' : '/login'
    return <Navigate to={authTarget} state={{ from: returnTo }} replace />
  }
  if (admin && (user.role || '').toLowerCase() !== 'admin') {
    return <Navigate to="/dashboard" replace />
  }
  return children
}
