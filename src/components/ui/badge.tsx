import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

const TONES = {
  success: 'bg-accent text-accent-foreground',
  neutral: 'bg-muted text-muted-foreground',
  warning: 'bg-warning-soft text-warning ring-1 ring-warning/20',
  danger: 'bg-danger-soft text-danger ring-1 ring-danger/20',
  info: 'bg-info-soft text-info',
}

export function Badge({ tone = 'neutral', className, children }: { tone?: keyof typeof TONES; className?: string; children: ReactNode }) {
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', TONES[tone], className)}>{children}</span>
}

export const ActiveBadge = ({ active }: { active: boolean }) => <Badge tone={active ? 'success' : 'neutral'}>{active ? 'Aktif' : 'Nonaktif'}</Badge>
