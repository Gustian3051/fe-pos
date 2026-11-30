'use client'

import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { PageTitle } from '@/components/layout/AppShell'
import { RequirePermission } from '@/components/layout/RequirePermission'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { BrandPanel, CategoryPanel, UnitPanel } from '@/features/catalog/masters/panels'

export default function Page() {
  return (
    <RequirePermission anyOf={['catalog.read']}>
      <PageTitle
        title="Data induk"
        actions={
          <Button asChild variant="outline" className="h-11">
            <Link href="/produk">
              <ArrowLeft aria-hidden />
              Kembali ke produk
            </Link>
          </Button>
        }
      />
      <Tabs defaultValue="kategori">
        <TabsList>
          <TabsTrigger value="kategori">Kategori</TabsTrigger>
          <TabsTrigger value="merek">Merek</TabsTrigger>
          <TabsTrigger value="satuan">Satuan</TabsTrigger>
        </TabsList>
        <TabsContent value="kategori">
          <CategoryPanel />
        </TabsContent>
        <TabsContent value="merek">
          <BrandPanel />
        </TabsContent>
        <TabsContent value="satuan">
          <UnitPanel />
        </TabsContent>
      </Tabs>
    </RequirePermission>
  )
}
