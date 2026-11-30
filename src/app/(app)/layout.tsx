'use client'

import { useRouter } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { Loading, QueryState } from '@/components/state/states'
import { SessionProvider, useSessionQuery } from '@/features/auth/session'

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  const router = useRouter()
  const session = useSessionQuery()

  useEffect(() => {
    if (session.data === null) router.replace('/login')
  }, [session.data, router])

  if (session.data)
    return (
      <SessionProvider session={session.data} logout={session.logout}>
        <AppShell>{children}</AppShell>
      </SessionProvider>
    )
  if (session.isError)
    return (
      <div className="p-6">
        <QueryState query={session}>{null}</QueryState>
      </div>
    )
  return <Loading />
}
