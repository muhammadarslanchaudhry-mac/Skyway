import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authApi, getStoredToken, setStoredToken } from '../services/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()))

  useEffect(() => {
    const token = getStoredToken()
    if (!token) return undefined

    let cancelled = false
    authApi
      .me()
      .then((res) => {
        if (!cancelled) setUser(res.user)
      })
      .catch(() => {
        if (!cancelled) {
          setStoredToken(null)
          setUser(null)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const register = useCallback(async ({ firstName, lastName, email, phone = '', password }) => {
    try {
      const res = await authApi.register({ firstName, lastName, email, phone, password })
      setStoredToken(res.token)
      setUser(res.user)
      return { ok: true, user: res.user }
    } catch (error) {
      return { ok: false, error: error.message }
    }
  }, [])

  const login = useCallback(async ({ email, password }) => {
    try {
      const res = await authApi.login({ email, password })
      setStoredToken(res.token)
      setUser(res.user)
      return { ok: true, user: res.user }
    } catch (error) {
      return { ok: false, error: error.message }
    }
  }, [])

  const logout = useCallback(() => {
    setStoredToken(null)
    setUser(null)
  }, [])

  const updateProfile = useCallback(async (changes) => {
    try {
      const res = await authApi.updateProfile(changes)
      setUser(res.user)
      return { ok: true, user: res.user }
    } catch (error) {
      return { ok: false, error: error.message }
    }
  }, [])

  const changePassword = useCallback(async ({ currentPassword, newPassword }) => {
    try {
      await authApi.changePassword({ currentPassword, newPassword })
      return { ok: true }
    } catch (error) {
      return { ok: false, error: error.message }
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      register,
      login,
      logout,
      updateProfile,
      changePassword,
    }),
    [user, loading, register, login, logout, updateProfile, changePassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.')
  return context
}
