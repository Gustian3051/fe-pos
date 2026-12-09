'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { PageTitle } from '@/components/layout/AppShell'
import { RequirePermission } from '@/components/layout/RequirePermission'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useSession } from '@/features/auth/session'
import { ProductionForm } from '@/features/production/ProductionForm'
import { ProductionList } from '@/features/production/ProductionList'

function Production() {
  const { can } = useSession()
  const router = useRouter()
  const [tab, setTab] = useState(can('production.read') ? 'riwayat' : 'baru')
  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList>
        {can('production.read') && <TabsTrigger value="riwayat">Riwayat</TabsTrigger>}
        {can('production.post') && <TabsTrigger value="baru">Produksi baru</TabsTrigger>}
      </TabsList>
      <TabsContent value="riwayat">
        <ProductionList />
      </TabsContent>
      <TabsContent value="baru">
        <ProductionForm onDone={(id) => router.push(`/produksi/${id}`)} />
      </TabsContent>
    </Tabs>
  )
}

export default function Page() {
  return (
    <RequirePermission anyOf={['production.read', 'production.post']}>
      <PageTitle title="Produksi" description="Konversi bahan baku menjadi produk jadi." />
      <Production />
    </RequirePermission>
  )
}
