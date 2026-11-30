'use client'

import type { ReactNode } from 'react'
import { NoAccess } from '@/components/state/states'
import { useSession } from '@/features/auth/session'

export function RequirePermission({ anyOf, children }: { anyOf: string[]; children: ReactNode }) {
  const { can } = useSession()
  return can(...anyOf) ? <>{children}</> : <NoAccess />
}
