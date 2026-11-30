'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { Loading } from '@/components/state/states'
import { homePath } from '@/features/auth/access'
import { useSession } from '@/features/auth/session'

export default function Home() {
  const router = useRouter()
  const { permissions } = useSession()
  useEffect(() => {
    router.replace(homePath(permissions))
  }, [router, permissions])
  return <Loading />
}
