import { RequirePermission } from '@/components/layout/RequirePermission'
import { ProductionDetail } from '@/features/production/ProductionDetail'

export default function Page({ params }: { params: { id: string } }) {
  return (
    <RequirePermission anyOf={['production.read']}>
      <ProductionDetail id={params.id} />
    </RequirePermission>
  )
}
