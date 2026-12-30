import { createContext, useContext, useEffect, useState } from 'react'
import * as authService from '../services/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    authService.getSession().then((u) => {
      if (alive) {
        setUser(u)
        setLoading(false)
      }
    })
    return () => { alive = false }
  }, [])

  const value = {
    user,
    loading,
    login: async (email, password) => {
      const u = await authService.login(email, password)
      setUser(u)
      return u
    },
    loginDemo: async (role) => {
      const u = await authService.loginDemo(role)
      setUser(u)
      return u
    },
    register: async (data) => {
      const u = await authService.register(data)
      setUser(u)
      return u
    },
    logout: async () => {
      await authService.logout()
      setUser(null)
    },
    updateProfile: async (updates) => {
      const updated = await authService.updateProfile(user.id, updates)
      setUser(updated)
      return updated
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
