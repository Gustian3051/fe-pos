import logo from '@/assets/kita-pos-logo.png'
import { cn } from '@/lib/utils'

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-xl bg-white px-3 py-1.5', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- berkas kecil, tidak perlu optimasi gambar */}
      <img src={logo.src} alt="Kita POS" className="h-9 w-auto" />
    </span>
  )
}
