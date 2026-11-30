'use client'

import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { use } from 'react'
import { PageTitle } from '@/components/layout/AppShell'
import { RequirePermission } from '@/components/layout/RequirePermission'
import { Button } from '@/components/ui/button'
import { SaleItems } from '@/features/sales/History'
import { ReceiptView } from '@/features/sales/Receipt'

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  return (
    <RequirePermission anyOf={['sales.read.own', 'sales.read.all']}>
      <PageTitle
        title="Detail penjualan"
        actions={
          <Button asChild variant="outline" className="h-11">
            <Link href="/penjualan">
              <ArrowLeft aria-hidden />
              Kembali
            </Link>
          </Button>
        }
      />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <ReceiptView id={id} />
        <SaleItems id={id} />
      </div>
    </RequirePermission>
  )
}
