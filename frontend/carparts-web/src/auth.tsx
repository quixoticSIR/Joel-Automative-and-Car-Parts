import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { api, clearSession, getStoredUser, setSession } from './api'
import type { User } from './types'

type AuthContextValue = {
  user: User | null
  login: (username: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(getStoredUser)

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      login: async (username, password) => {
        const result = await api.login(username, password)
        setSession(result.token, result.user)
        setUser(result.user)
      },
      logout: () => {
        clearSession()
        setUser(null)
      },
    }),
    [user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('AuthProvider missing')
  return ctx
}
