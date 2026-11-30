'use client'

import { PageTitle } from '@/components/layout/AppShell'
import { RequirePermission } from '@/components/layout/RequirePermission'
import { Settings } from '@/features/settings/Settings'

export default function Page() {
  return (
    <RequirePermission anyOf={['settings.read', 'users.write', 'compliance.write', 'registers.write', 'audit.read']}>
      <PageTitle title="Pengaturan" description="Toko, pengguna, terminal, dan riwayat perubahan." />
      <Settings />
    </RequirePermission>
  )
}
