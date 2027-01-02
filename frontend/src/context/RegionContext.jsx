import { createContext, useContext, useState } from 'react'
import { getAllCountries, getStatesForCountry, ALL_COUNTRIES_OPTION } from '../services/locationService'
import {
  getCountryExperience,
  getLanguageCodesForSelection,
  getOfficialLanguageNames,
} from '../data/countryConfig'
import { LANGUAGES } from '../data/translations'
import { load, save } from '../services/storage'

const RegionContext = createContext(null)

const COUNTRIES = getAllCountries()
const DEFAULT_COUNTRY = COUNTRIES.find((c) => c.code === 'IN') || COUNTRIES[0]

export function RegionProvider({ children }) {
  const [selectedCountry, setSelectedCountryState] = useState(() => {
    const saved = load('region', null)
    if (!saved) return DEFAULT_COUNTRY
    if (saved.code === 'ALL') return ALL_COUNTRIES_OPTION
    return COUNTRIES.find((c) => c.code === saved.code) || DEFAULT_COUNTRY
  })

  const [selectedState, setSelectedState] = useState('')

  const setSelectedCountry = (country) => {
    setSelectedCountryState(country)
    setSelectedState('')
    save('region', country)
  }

  const states = getStatesForCountry(selectedCountry.code)
  const experience = getCountryExperience(selectedCountry.code)
  const availableLanguageCodes = getLanguageCodesForSelection(selectedCountry.code, selectedState, LANGUAGES)
  const officialLanguageNames = getOfficialLanguageNames(selectedCountry.code)

  return (
    <RegionContext.Provider
      value={{
        countries: COUNTRIES,
        selectedCountry,
        setSelectedCountry,
        selectedState,
        setSelectedState,
        states,
        experience,
        availableLanguageCodes,
        officialLanguageNames,
        currency: selectedCountry.currency || 'INR',
        symbol: selectedCountry.symbol || '₹',
        allOption: ALL_COUNTRIES_OPTION,
      }}
    >
      {children}
    </RegionContext.Provider>
  )
}

export function useRegion() {
  return useContext(RegionContext)
}
