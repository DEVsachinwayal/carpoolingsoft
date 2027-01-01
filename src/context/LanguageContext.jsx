import { createContext, useContext, useEffect, useState } from 'react'
import { translations, LANGUAGES } from '../data/translations'
import { load, save } from '../services/storage'

const LanguageContext = createContext(null)

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = load('lang', 'en')
    return translations[saved] ? saved : 'en'
  })

  const activeMeta = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0]
  const isRtl = !!activeMeta.rtl

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr'
    save('lang', lang)
  }, [lang, isRtl])

  const setLang = (code) => {
    if (translations[code]) setLangState(code)
  }

  const t = (key) => {
    const parts = key.split('.')
    let val = translations[lang]
    let fb = translations.en
    for (const p of parts) {
      val = val?.[p]
      fb = fb?.[p]
    }
    return val ?? fb ?? key
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, isRtl, languages: LANGUAGES }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  return useContext(LanguageContext)
}
