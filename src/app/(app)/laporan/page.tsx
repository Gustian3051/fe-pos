'use client'

import { PageTitle } from '@/components/layout/AppShell'
import { RequirePermission } from '@/components/layout/RequirePermission'
import { Reports } from '@/features/reports/Reports'

export default function Page() {
  return (
    <RequirePermission anyOf={['reports.sales', 'reports.cost', 'reports.stock']}>
      <PageTitle title="Laporan" />
      <Reports />
    </RequirePermission>
  )
}
