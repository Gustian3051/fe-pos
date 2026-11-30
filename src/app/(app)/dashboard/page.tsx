'use client'

import { PageTitle } from '@/components/layout/AppShell'
import { RequirePermission } from '@/components/layout/RequirePermission'
import { Dashboard } from '@/features/reports/Dashboard'

export default function Page() {
  return (
    <RequirePermission anyOf={['reports.sales']}>
      <PageTitle title="Dashboard" />
      <Dashboard />
    </RequirePermission>
  )
}
