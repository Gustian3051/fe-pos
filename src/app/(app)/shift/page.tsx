'use client'

import { PageTitle } from '@/components/layout/AppShell'
import { RequirePermission } from '@/components/layout/RequirePermission'
import { useSession } from '@/features/auth/session'
import { CashDrawer } from '@/features/shift/CashDrawer'
import { MyShift } from '@/features/shift/MyShift'
import { ShiftList } from '@/features/shift/ShiftList'

function Shifts() {
  const { can } = useSession()
  return (
    <div className="space-y-6">
      {can('cashier.open') && <MyShift />}
      {can('cash.record') && <CashDrawer />}
      {can('cashier.emergency_close') && <ShiftList />}
    </div>
  )
}

export default function Page() {
  return (
    <RequirePermission anyOf={['cashier.open', 'cashier.emergency_close', 'cash.record']}>
      <PageTitle title="Shift" description="Buka, tutup, dan catat kas laci." />
      <Shifts />
    </RequirePermission>
  )
}
