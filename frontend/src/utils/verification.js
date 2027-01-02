// Shared verification status labels and ride-publishing eligibility helpers.
// Canonical statuses: not_submitted | pending_verification | verified | rejected | expired

export const VERIFICATION_STATUS_META = {
  not_submitted: { label: 'Not Submitted', tone: 'gray' },
  pending_verification: { label: 'Pending Verification', tone: 'gold' },
  verified: { label: 'Verified', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
  expired: { label: 'Expired', tone: 'red' },
}

export function normalizeVerificationStatus(status, fallbackApproved = false) {
  const raw = String(status || '').trim().toLowerCase()
  if (raw === 'pending' || raw === 'pending_verification') return 'pending_verification'
  if (raw === 'verified' || raw === 'approved') return 'verified'
  if (raw === 'rejected') return 'rejected'
  if (raw === 'expired') return 'expired'
  if (raw === 'not_submitted' || raw === 'not uploaded') return 'not_submitted'
  return fallbackApproved ? 'verified' : 'not_submitted'
}

export function isDateExpired(isoDate) {
  if (!isoDate) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const d = new Date(`${isoDate}T00:00:00`)
  return !Number.isNaN(d.getTime()) && d < today
}

export function getDocumentStatus(doc) {
  if (!doc) return 'not_submitted'
  if (doc.expiresAt && isDateExpired(doc.expiresAt)) return 'expired'
  return normalizeVerificationStatus(doc.status)
}

export function getVehicleVerificationStatus(vehicle) {
  if (!vehicle) return 'not_submitted'
  if (isDateExpired(vehicle.rcExpiryDate) || isDateExpired(vehicle.insuranceExpiryDate)) {
    return 'expired'
  }
  if (vehicle.verificationStatus) {
    return normalizeVerificationStatus(vehicle.verificationStatus, vehicle.approved)
  }
  if (vehicle.approved) return 'verified'
  if (vehicle.rcNumber || vehicle.insuranceNumber) return 'pending_verification'
  return 'not_submitted'
}

export function getStatusMeta(status, fallbackApproved = false) {
  const key = normalizeVerificationStatus(status, fallbackApproved)
  return VERIFICATION_STATUS_META[key] || VERIFICATION_STATUS_META.not_submitted
}

/**
 * Ride publishing eligibility is SEPARATE from manual admin verification.
 * Drivers may publish rides with an unverified vehicle as long as required
 * vehicle fields are present and mandatory RC/insurance documents are not expired.
 */
export function getVehiclePublishEligibility(vehicle) {
  if (!vehicle) return { eligible: false, reason: 'Select a registered vehicle.' }
  if (vehicle.eligibleToPublish === false && vehicle.eligibilityMessage) {
    return { eligible: false, reason: vehicle.eligibilityMessage }
  }
  if (isDateExpired(vehicle.rcExpiryDate)) {
    return { eligible: false, reason: `Vehicle RC expired on ${vehicle.rcExpiryDate}. Update RC details to publish rides.` }
  }
  if (isDateExpired(vehicle.insuranceExpiryDate)) {
    return { eligible: false, reason: `Vehicle insurance expired on ${vehicle.insuranceExpiryDate}. Update insurance details to publish rides.` }
  }
  if (normalizeVerificationStatus(vehicle.verificationStatus, vehicle.approved) === 'expired') {
    return { eligible: false, reason: 'One or more vehicle documents are marked Expired. Update them before publishing a ride.' }
  }
  return { eligible: true, reason: 'Eligible to publish rides.' }
}
