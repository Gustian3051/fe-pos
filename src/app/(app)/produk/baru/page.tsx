'use client'

import { ArrowLeft, Check } from 'lucide-react'
import Link from 'next/link'
import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { useAction } from '@/components/form/fields'
import { PageTitle } from '@/components/layout/AppShell'
import { RequirePermission } from '@/components/layout/RequirePermission'
import { ErrorNote } from '@/components/state/states'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { toast } from '@/components/ui/toast'
import { useSession } from '@/features/auth/session'
import { emptyForm, toProductRequest } from '@/features/catalog/products/model'
import { ModeField, ProductFields } from '@/features/catalog/products/ProductFields'
import { UnitEditor } from '@/features/catalog/products/UnitEditor'
import { api } from '@/lib/api/client'
import type { Brand, Category, MeasureUnit, Product } from '@/lib/api/types'
import { useAll } from '@/lib/api/useAll'

function NewProduct() {
  const { can } = useSession()
  const router = useRouter()
  const client = useQueryClient()
  const categories = useAll<Category>('/categories')
  const brands = useAll<Brand>('/brands')
  const units = useAll<MeasureUnit>('/units')
  const [form, setForm] = useState(emptyForm)
  const action = useAction()
  const restrictedClass = categories.data?.find((c) => c.id === form.categoryId)?.regulatory_class ?? 'GENERAL'
  const abilities = { pricing: can('pricing.write'), compliance: can('compliance.write'), restricted: restrictedClass !== 'GENERAL' }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void action.run(async () => {
      const { data } = await api<Product>('POST', '/products', { body: toProductRequest(form, abilities) })
      await client.invalidateQueries()
      toast('Produk tersimpan.')
      router.push(`/produk/${data.id}${form.mode === 'RECIPE' ? '?resep=1' : ''}`)
    })
  }

  return (
    <form onSubmit={submit} className="max-w-4xl space-y-4">
      <Card title="Data produk">
        <ProductFields form={form} onChange={setForm} categories={categories.data ?? []} brands={brands.data ?? []} />
        <ModeField form={form} onChange={setForm} />
      </Card>
      <Card>
        <UnitEditor form={form} onChange={setForm} units={units.data ?? []} can={abilities} restrictedClass={restrictedClass} />
      </Card>
      <ErrorNote error={action.error} />
      <Button type="submit" className="h-12 w-full sm:w-auto sm:px-8" disabled={action.busy}>
        <Check aria-hidden />
        {action.busy ? 'Menyimpan…' : 'Simpan produk'}
      </Button>
    </form>
  )
}

export default function Page() {
  return (
    <RequirePermission anyOf={['catalog.write']}>
      <PageTitle
        title="Tambah produk"
        actions={
          <Button asChild variant="outline" className="h-11">
            <Link href="/produk">
              <ArrowLeft aria-hidden />
              Kembali
            </Link>
          </Button>
        }
      />
      <NewProduct />
    </RequirePermission>
  )
}
