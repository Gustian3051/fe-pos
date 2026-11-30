import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

const TONES = {
  success: { icon: CircleCheck, box: 'border-primary/30 bg-accent text-accent-foreground' },
  info: { icon: Info, box: 'border-info/25 bg-info-soft text-info' },
  warning: { icon: TriangleAlert, box: 'border-warning/30 bg-warning-soft text-warning' },
  danger: { icon: CircleAlert, box: 'border-danger/30 bg-danger-soft text-danger' },
}

/** `role` sengaja tidak diisi otomatis: hanya pesan yang baru muncul yang perlu diumumkan. */
export function Alert({ tone = 'info', title, className, children, ...props }: Omit<ComponentProps<'div'>, 'title'> & { tone?: keyof typeof TONES; title?: ReactNode }) {
  const { icon: Icon, box } = TONES[tone]
  return (
    <div className={cn('flex gap-3 rounded-xl border p-3 text-sm', box, className)} {...props}>
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1 space-y-1">
        {title && <p className="font-bold">{title}</p>}
        {children}
      </div>
    </div>
  )
}
