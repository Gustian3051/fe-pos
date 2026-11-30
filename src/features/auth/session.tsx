'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, type ReactNode } from 'react'
import { api, ApiError, onUnauthenticated, setCsrf } from '@/lib/api/client'
import type { Session } from '@/lib/api/types'
import { can } from './access'

const KEY = ['session']

async function fetchSession(): Promise<Session | null> {
  try {
    const { data } = await api<Session>('GET', '/auth/me')
    setCsrf(data.csrf_token)
    return data
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}

export function useSessionQuery() {
  const client = useQueryClient()
  const query = useQuery({ queryKey: KEY, queryFn: fetchSession, staleTime: 60_000, retry: 1 })

  const end = useCallback(() => {
    setCsrf(null)
    client.setQueryData(KEY, null)
    // Data pengguna sebelumnya tidak boleh tersisa. Keranjang dan transaksi
    // tertunda disimpan per pengguna dan tetap ada.
    client.removeQueries({ predicate: (q) => q.queryKey[0] !== 'session' })
  }, [client])

  useEffect(() => {
    onUnauthenticated(end)
  }, [end])

  const login = useCallback(
    async (username: string, password: string) => {
      const { data } = await api<Session>('POST', '/auth/login', { body: { username, password } })
      setCsrf(data.csrf_token)
      client.setQueryData(KEY, data)
      return data
    },
    [client],
  )

  const logout = useCallback(async () => {
    try {
      await api('POST', '/auth/logout')
    } finally {
      end()
    }
  }, [end])

  return { ...query, login, logout }
}

type SessionValue = Session & { can: (...anyOf: string[]) => boolean; logout: () => Promise<void> }

const SessionContext = createContext<SessionValue | null>(null)

export function SessionProvider({ session, logout, children }: { session: Session; logout: () => Promise<void>; children: ReactNode }) {
  const value: SessionValue = { ...session, logout, can: (...anyOf) => can(session.permissions, ...anyOf) }
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession() {
  const value = useContext(SessionContext)
  if (!value) throw new Error('useSession di luar SessionProvider')
  return value
}
