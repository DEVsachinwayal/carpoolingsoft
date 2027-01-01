import { useState, useRef, useEffect } from 'react'
import { Sparkles, Send, Trash2, Bot, User } from 'lucide-react'
import RideCard from '../../components/RideCard'
import { Button, Card, Alert, Badge } from '../../components/ui'
import { askTravelAssistant, getSuggestedQuestionsForCountry } from '../../services/aiAssistantService'
import { useRegion } from '../../context/RegionContext'
import { useLanguage } from '../../context/LanguageContext'
import { formatMoney } from '../../utils/format'

function makeWelcome(country) {
  return {
    id: `welcome-${country.code}`,
    role: 'assistant',
    text: `Hi! I’m the YATRIO Demo Travel Assistant for ${country.name} (${country.currency}). Ask me about available rides, estimated shared fuel costs, or safety guidelines.`,
    rides: [],
    estimate: null,
    isDemo: true,
  }
}

export default function AISearch() {
  const { selectedCountry } = useRegion()
  const { t } = useLanguage()
  const [messages, setMessages] = useState(() => [makeWelcome(selectedCountry)])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const endRef = useRef(null)

  const suggested = getSuggestedQuestionsForCountry(selectedCountry)

  // Reset conversation whenever country changes so previous-country rides never linger.
  useEffect(() => {
    setMessages([makeWelcome(selectedCountry)])
    setInput('')
  }, [selectedCountry])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, typing])

  const sendPrompt = async (text) => {
    const trimmed = text.trim()
    if (!trimmed || typing) return
    setInput('')
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: trimmed }])
    setTyping(true)
    try {
      const reply = await askTravelAssistant(trimmed, selectedCountry)
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', ...reply },
      ])
    } finally {
      setTyping(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-teal-900 sm:text-3xl">
            <Sparkles size={22} className="text-marigold-500" /> {t('ai.title')}
          </h1>
          <p className="mt-1 text-sm text-ink-600">
            {selectedCountry.name} ({selectedCountry.currency}) · {t('ai.subtitle')}
          </p>
        </div>
        <Button variant="outline" className="rounded-full px-4 py-2 text-xs" onClick={() => setMessages([makeWelcome(selectedCountry)])}>
          <Trash2 size={13} /> {t('ai.clearChat')}
        </Button>
      </div>

      <div className="mb-4">
        <Alert tone="warn">
          <strong>Demo mode:</strong> {t('ai.demoBadge')}
        </Alert>
      </div>

      <Card className="flex flex-col overflow-hidden p-0">
        <div className="max-h-[520px] min-h-[340px] flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((m) => (
            <div key={m.id} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {m.role === 'assistant' && (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-900 text-marigold-400">
                  <Bot size={16} aria-hidden="true" />
                </span>
              )}

              <div className={`max-w-[85%] space-y-3 ${m.role === 'user' ? 'order-first' : ''}`}>
                <div
                  className={`whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'rounded-tr-sm bg-teal-900 text-white'
                      : 'rounded-tl-sm bg-cream text-ink-900'
                  }`}
                >
                  {m.text}
                </div>

                {m.estimate && (
                  <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="font-display text-sm font-bold text-teal-900">{m.estimate.route} ({m.estimate.distanceKm} km)</p>
                      <Badge tone="gold">Demo estimate</Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                      <div className="rounded-xl bg-white p-2.5">
                        <p className="text-ink-400">Carpool share</p>
                        <p className="font-display text-base font-bold text-teal-900">{formatMoney(m.estimate.carShare, m.estimate.currency)}</p>
                      </div>
                      <div className="rounded-xl bg-white p-2.5">
                        <p className="text-ink-400">Bikepool share</p>
                        <p className="font-display text-base font-bold text-orange-500">{formatMoney(m.estimate.bikeShare, m.estimate.currency)}</p>
                      </div>
                      <div className="rounded-xl bg-white p-2.5">
                        <p className="text-ink-400">Solo fuel</p>
                        <p className="font-display text-base font-bold text-ink-900">{formatMoney(m.estimate.soloFuel, m.estimate.currency)}</p>
                      </div>
                      <div className="rounded-xl bg-white p-2.5">
                        <p className="text-ink-400">Private cab</p>
                        <p className="font-display text-base font-bold text-ink-600">{formatMoney(m.estimate.cabEst, m.estimate.currency)}</p>
                      </div>
                    </div>
                    <p className="mt-2 text-xs font-semibold text-green-700">{m.estimate.savingsText}</p>
                  </div>
                )}

                {m.rides?.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {m.rides.map((r) => (
                      <RideCard
                        key={r.id}
                        ride={r}
                        driverName={r.driverName}
                        driverAvatar={r.driverAvatar}
                        driverRating={r.driverRating}
                        driverVerified={r.driverVerified}
                        vehicleName={r.vehicleName}
                      />
                    ))}
                  </div>
                )}
              </div>

              {m.role === 'user' && (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-marigold-100 text-ink-900">
                  <User size={16} aria-hidden="true" />
                </span>
              )}
            </div>
          ))}

          {typing && (
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-900 text-marigold-400">
                <Bot size={16} aria-hidden="true" />
              </span>
              <div className="inline-flex items-center gap-1 rounded-2xl rounded-tl-sm bg-cream px-4 py-3">
                <span className="typing-dot h-2 w-2 rounded-full bg-teal-700" />
                <span className="typing-dot h-2 w-2 rounded-full bg-teal-700" />
                <span className="typing-dot h-2 w-2 rounded-full bg-teal-700" />
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="border-t border-ink-900/8 bg-cream/50 px-4 py-3">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-400">{t('ai.suggested')}</p>
          <div className="flex flex-wrap gap-1.5">
            {suggested.map((q) => (
              <button
                key={q}
                type="button"
                disabled={typing}
                onClick={() => sendPrompt(q)}
                className="rounded-full border border-ink-900/10 bg-white px-3 py-1 text-xs font-medium text-teal-900 hover:bg-teal-50 disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            sendPrompt(input)
          }}
          className="flex gap-2 border-t border-ink-900/8 bg-white p-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('ai.placeholder')}
            disabled={typing}
            className="flex-1 rounded-xl border border-ink-900/15 bg-cream/60 px-4 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-teal-900 focus:bg-white focus:outline-none"
          />
          <Button type="submit" disabled={typing || !input.trim()} className="rounded-xl px-5">
            <Send size={15} /> {t('ai.send')}
          </Button>
        </form>
      </Card>
    </div>
  )
}
