import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api/client'
import type { Shift } from '@/lib/api/types'

/** Shift terbuka milik pengguna ini, atau null. */
export function useCurrentShift(enabled = true) {
  const query = useQuery({
    queryKey: ['shift', 'current'],
    queryFn: async () => (await api<Shift | null>('GET', '/cashier/sessions/current')).data,
    enabled,
  })
  return { ...query, shift: query.data ?? null }
}
