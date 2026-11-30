import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { api } from './client'

const withParams = (path: string, params: Record<string, string>) => {
  const query = new URLSearchParams(params).toString()
  return query ? `${path}${path.includes('?') ? '&' : '?'}${query}` : path
}

/** Mengikuti cursor sampai habis; hanya untuk data induk yang kecil. */
export async function fetchAll<T>(path: string): Promise<T[]> {
  const all: T[] = []
  let cursor: string | null = null
  do {
    const page: Awaited<ReturnType<typeof api<T[]>>> = await api<T[]>('GET', withParams(path, { limit: '100', ...(cursor && { cursor }) }))
    all.push(...page.data)
    cursor = page.meta?.next_cursor ?? null
  } while (cursor)
  return all
}

export function useAll<T>(path: string, enabled = true) {
  return useQuery({ queryKey: [path, 'all'], queryFn: () => fetchAll<T>(path), enabled })
}

/** Daftar berhalaman dengan "muat lagi". */
export function usePaged<T>(path: string, enabled = true) {
  const query = useInfiniteQuery({
    queryKey: [path, 'paged'],
    initialPageParam: '',
    queryFn: ({ pageParam }) => api<T[]>('GET', pageParam ? withParams(path, { cursor: pageParam }) : path),
    getNextPageParam: (last) => last.meta?.next_cursor ?? undefined,
    enabled,
  })
  return { ...query, items: query.data?.pages.flatMap((p) => p.data) ?? [] }
}
