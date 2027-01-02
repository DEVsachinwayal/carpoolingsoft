import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import { RegionProvider } from './context/RegionContext'
import { ThemeProvider } from './context/ThemeContext'
import { LanguageProvider } from './context/LanguageContext'

import Home from './pages/Home'
import Carpooling from './pages/public/Carpooling'
import Bikepooling from './pages/public/Bikepooling'
import HowItWorks from './pages/public/HowItWorks'
import About from './pages/public/About'
import Safety from './pages/public/Safety'
import Help from './pages/public/Help'
import Contact from './pages/public/Contact'
import Terms from './pages/public/Terms'
import Privacy from './pages/public/Privacy'
import NotFound from './pages/public/NotFound'

import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import ForgotPassword from './pages/auth/ForgotPassword'
import ResetPassword from './pages/auth/ResetPassword'

import SearchRides from './pages/rides/SearchRides'
import RideDetails from './pages/rides/RideDetails'
import DriverProfile from './pages/rides/DriverProfile'
import ReportRide from './pages/rides/ReportRide'
import PublishRide from './pages/rides/PublishRide'
import EditRide from './pages/rides/EditRide'
import AISearch from './pages/rides/AISearch'

import ReviewBooking from './pages/booking/ReviewBooking'
import DemoPayment from './pages/booking/DemoPayment'
import BookingConfirmation from './pages/booking/BookingConfirmation'
import CancelBooking from './pages/booking/CancelBooking'

import DashboardLayout from './pages/dashboard/DashboardLayout'
import Bookings from './pages/dashboard/Bookings'
import PublishedRides from './pages/dashboard/PublishedRides'
import Vehicles from './pages/dashboard/Vehicles'
import Verification from './pages/dashboard/Verification'
import Messages from './pages/dashboard/Messages'
import Notifications from './pages/dashboard/Notifications'
import ReviewsPage from './pages/dashboard/Reviews'
import Profile from './pages/dashboard/Profile'
import Settings from './pages/dashboard/Settings'

import AdminLayout from './pages/admin/AdminLayout'
import AdminOverview from './pages/admin/AdminOverview'
import AdminUsers from './pages/admin/AdminUsers'
import AdminVehicles from './pages/admin/AdminVehicles'
import AdminVerification from './pages/admin/AdminVerification'
import AdminRides from './pages/admin/AdminRides'
import AdminBookings from './pages/admin/AdminBookings'
import AdminComplaints from './pages/admin/AdminComplaints'
import AdminRegions from './pages/admin/AdminRegions'

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <LanguageProvider>
          <RegionProvider>
            <AuthProvider>
              <ToastProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/carpooling" element={<Carpooling />} />
              <Route path="/bikepooling" element={<Bikepooling />} />
              <Route path="/how-it-works" element={<HowItWorks />} />
              <Route path="/about" element={<About />} />
              <Route path="/safety" element={<Safety />} />
              <Route path="/help" element={<Help />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/privacy" element={<Privacy />} />

              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />

              <Route path="/search" element={<SearchRides />} />
              <Route path="/find-ride" element={<SearchRides />} />
              <Route path="/rides/:id" element={<RideDetails />} />
              <Route path="/drivers/:id" element={<DriverProfile />} />
              <Route path="/rides/:id/report" element={<ReportRide />} />
              <Route path="/ai-search" element={<AISearch />} />

              <Route path="/offer-ride" element={<ProtectedRoute><PublishRide /></ProtectedRoute>} />
              <Route path="/publish" element={<ProtectedRoute><PublishRide /></ProtectedRoute>} />
              <Route path="/rides/:id/edit" element={<ProtectedRoute><EditRide /></ProtectedRoute>} />

              <Route path="/book/:rideId/review" element={<ProtectedRoute><ReviewBooking /></ProtectedRoute>} />
              <Route path="/book/:rideId/pay" element={<ProtectedRoute><DemoPayment /></ProtectedRoute>} />
              <Route path="/book/:rideId/confirmation" element={<ProtectedRoute><BookingConfirmation /></ProtectedRoute>} />
              <Route path="/bookings/:bookingId/cancel" element={<ProtectedRoute><CancelBooking /></ProtectedRoute>} />

              <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
                <Route index element={<Bookings />} />
                <Route path="bookings" element={<Bookings />} />
                <Route path="rides" element={<PublishedRides />} />
                <Route path="vehicles" element={<Vehicles />} />
                <Route path="verification" element={<Verification />} />
                <Route path="messages" element={<Messages />} />
                <Route path="notifications" element={<Notifications />} />
                <Route path="reviews" element={<ReviewsPage />} />
                <Route path="profile" element={<Profile />} />
                <Route path="settings" element={<Settings />} />
              </Route>

              <Route path="/admin" element={<ProtectedRoute admin><AdminLayout /></ProtectedRoute>}>
                <Route index element={<AdminOverview />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="vehicles" element={<AdminVehicles />} />
                <Route path="verification" element={<AdminVerification />} />
                <Route path="rides" element={<AdminRides />} />
                <Route path="bookings" element={<AdminBookings />} />
                <Route path="complaints" element={<AdminComplaints />} />
                <Route path="regions" element={<AdminRegions />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Route>
              </Routes>
            </ToastProvider>
          </AuthProvider>
        </RegionProvider>
      </LanguageProvider>
    </ThemeProvider>
  </BrowserRouter>
  )
}
