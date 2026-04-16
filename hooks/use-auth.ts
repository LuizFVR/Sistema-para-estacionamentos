"use client"

import { useState, useEffect, useCallback } from 'react'
import type { User, UserRole } from '@/lib/types'

interface AuthState {
  user: User | null
  isAuthenticated: boolean
}

interface AuthResponse {
  success: boolean
  message?: string
  user?: User
}

async function readJsonSafe<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T
  } catch {
    return null
  }
}

export function useAuth() {
  const [authState, setAuthState] = useState<AuthState>({ user: null, isAuthenticated: false })
  const [isLoaded, setIsLoaded] = useState(false)

  const refreshSession = useCallback(async () => {
    const response = await fetch('/api/auth/me', {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    })

    const data = await readJsonSafe<AuthResponse>(response)

    if (!response.ok || !data?.success || !data.user) {
      setAuthState({ user: null, isAuthenticated: false })
      return
    }

    setAuthState({ user: data.user, isAuthenticated: true })
  }, [])

  useEffect(() => {
    const load = async () => {
      try {
        await refreshSession()
      } finally {
        setIsLoaded(true)
      }
    }

    void load()
  }, [refreshSession])

  const login = useCallback(async (username: string, password: string): Promise<{ success: boolean; message: string }> => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })

      const data = await readJsonSafe<AuthResponse>(response)

      if (!response.ok || !data?.success || !data.user) {
        return { success: false, message: data?.message ?? 'Falha no login.' }
      }

      setAuthState({ user: data.user, isAuthenticated: true })
      return { success: true, message: data.message ?? 'Login realizado com sucesso.' }
    } catch {
      return { success: false, message: 'Erro de rede ao realizar login.' }
    }
  }, [])

  const logout = useCallback(async (): Promise<void> => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })
    } finally {
      setAuthState({ user: null, isAuthenticated: false })
    }
  }, [])

  const hasAccess = useCallback((allowedRoles: UserRole[]): boolean => {
    if (!authState.user) return false
    return allowedRoles.includes(authState.user.role)
  }, [authState.user])

  const isCoordenador = useCallback((): boolean => {
    return hasAccess(['coordenador', 'rh'])
  }, [hasAccess])

  return {
    user: authState.user,
    isAuthenticated: authState.isAuthenticated,
    isLoaded,
    login,
    logout,
    hasAccess,
    isCoordenador,
    refreshSession,
  }
}
