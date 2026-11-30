'use client'

import { TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'

/** Modal "yakin?" untuk aksi yang tidak bisa langsung dibatalkan. */
export function ConfirmDialog({ title, children, confirmLabel, onConfirm, onClose }: {
  title: string
  children: ReactNode
  confirmLabel: string
  onConfirm: () => unknown
  onClose: () => void
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <span className="grid size-12 place-items-center rounded-full bg-warning-soft text-warning">
          <TriangleAlert aria-hidden />
        </span>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{children}</DialogDescription>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" className="h-11" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="button"
            className="h-11"
            onClick={() => {
              onClose()
              void onConfirm()
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
