export default function Privacy() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-3xl font-bold text-teal-900 sm:text-4xl">Privacy policy</h1>
      <p className="mt-2 text-sm text-ink-400">Last updated: December 2026. Demo document.</p>
      <div className="mt-6 space-y-6 text-sm text-ink-600">
        <section>
          <h2 className="font-display text-base font-semibold text-ink-900">What we collect</h2>
          <p className="mt-1">Your name, email, phone number, city and profile photo, plus vehicle and document details if you drive. For this demo everything stays in your browser's local storage and never leaves your device.</p>
        </section>
        <section>
          <h2 className="font-display text-base font-semibold text-ink-900">What co-travellers see</h2>
          <p className="mt-1">Only your first name, avatar, city, rating and trip count. Your phone number and email are shared only after a confirmed booking, and never publicly.</p>
        </section>
        <section>
          <h2 className="font-display text-base font-semibold text-ink-900">Documents</h2>
          <p className="mt-1">Licence, registration and insurance numbers are visible only to the MULUKH trust and safety team, never to other users.</p>
        </section>
        <section>
          <h2 className="font-display text-base font-semibold text-ink-900">Payments</h2>
          <p className="mt-1">This demo never asks for card or UPI details and never processes real money.</p>
        </section>
        <section>
          <h2 className="font-display text-base font-semibold text-ink-900">Your choices</h2>
          <p className="mt-1">You can update or clear all demo data any time from Dashboard → Settings, or by clearing your browser storage.</p>
        </section>
      </div>
    </div>
  )
}
