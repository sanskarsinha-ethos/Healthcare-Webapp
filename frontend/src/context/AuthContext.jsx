import { createContext, useContext, useState, useCallback } from 'react'
import { authAPI } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const s = localStorage.getItem('healthai_user')
      return s ? JSON.parse(s) : null
    } catch { return null }
  })

  const login = useCallback(async (email, password) => {
    const { data } = await authAPI.login({ email, password })
    localStorage.setItem('healthai_token', data.access_token)
    const userData = { name: data.user_name, email: data.user_email }
    localStorage.setItem('healthai_user', JSON.stringify(userData))
    setUser(userData)
    return userData
  }, [])

  const register = useCallback(async (name, email, password) => {
    await authAPI.register({ name, email, password })
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('healthai_token')
    localStorage.removeItem('healthai_user')
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: !!user && !!localStorage.getItem('healthai_token'),
      login, register, logout,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be inside AuthProvider')
  return ctx
}
