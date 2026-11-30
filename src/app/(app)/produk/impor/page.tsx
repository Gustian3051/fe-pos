'use client'

import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { PageTitle } from '@/components/layout/AppShell'
import { RequirePermission } from '@/components/layout/RequirePermission'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/auth/session'
import { ImportProducts } from '@/features/catalog/import/ImportProducts'
import { NoAccess } from '@/components/state/states'

function Gate() {
  const { can } = useSession()
  return can('pricing.write') ? <ImportProducts /> : <NoAccess />
}

export default function Page() {
  return (
    <RequirePermission anyOf={['catalog.write']}>
      <PageTitle
        title="Impor dari Excel"
        actions={
          <Button asChild variant="outline" className="h-11">
            <Link href="/produk">
              <ArrowLeft aria-hidden />
              Kembali
            </Link>
          </Button>
        }
      />
      <Gate />
    </RequirePermission>
  )
}
