import type { LucideIcon } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Card({ className, title, description, actions, children, ...props }: Omit<ComponentProps<'section'>, 'title'> & {
  title?: ReactNode
  description?: ReactNode
  actions?: ReactNode
}) {
  return (
    <section className={cn('space-y-3 rounded-xl border bg-card p-4 shadow-card', className)} {...props}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            {title && <h2 className="font-bold">{title}</h2>}
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}

const ICON_TONES = {
  brand: 'bg-accent text-primary',
  info: 'bg-info-soft text-info',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
}

export function StatCard({ label, value, icon: Icon, tone = 'brand' }: {
  label: string
  value: string
  icon?: LucideIcon
  tone?: keyof typeof ICON_TONES
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-card p-4 shadow-card">
      {Icon && (
        <span className={cn('grid size-11 shrink-0 place-items-center rounded-lg', ICON_TONES[tone])}>
          <Icon aria-hidden className="size-5" />
        </span>
      )}
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className={cn('text-2xl font-extrabold break-words tabular-nums', tone === 'danger' && 'text-danger')}>{value}</p>
      </div>
    </div>
  )
}
