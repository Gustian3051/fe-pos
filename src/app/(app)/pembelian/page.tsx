'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { PageTitle } from '@/components/layout/AppShell'
import { RequirePermission } from '@/components/layout/RequirePermission'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useSession } from '@/features/auth/session'
import { PurchaseHistory } from '@/features/purchasing/History'
import { PurchaseForm } from '@/features/purchasing/PurchaseForm'
import { Suppliers } from '@/features/purchasing/Suppliers'

function Purchasing() {
  const { can } = useSession()
  const router = useRouter()
  const [tab, setTab] = useState(can('purchasing.read') ? 'riwayat' : 'supplier')
  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList>
        {can('purchasing.read') && <TabsTrigger value="riwayat">Riwayat</TabsTrigger>}
        {can('purchasing.post') && <TabsTrigger value="baru">Pembelian baru</TabsTrigger>}
        {can('suppliers.read') && <TabsTrigger value="supplier">Supplier</TabsTrigger>}
      </TabsList>
      <TabsContent value="riwayat">
        <PurchaseHistory />
      </TabsContent>
      <TabsContent value="baru">
        <PurchaseForm onDone={(id) => (id ? router.push(`/pembelian/${id}`) : setTab('riwayat'))} />
      </TabsContent>
      <TabsContent value="supplier">
        <Suppliers />
      </TabsContent>
    </Tabs>
  )
}

export default function Page() {
  return (
    <RequirePermission anyOf={['purchasing.read', 'suppliers.read']}>
      <PageTitle title="Pembelian" description="Barang masuk dari supplier." />
      <Purchasing />
    </RequirePermission>
  )
}
