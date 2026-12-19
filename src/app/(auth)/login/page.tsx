import type { Metadata } from 'next'

import { LoginForm } from '@/components/features/auth/LoginForm'
import { LoginGuard } from '@/components/features/auth/LoginGuard'
import { LegalLinks } from '@/components/features/legal/LegalLinks'
import { AppLogo } from '@/components/ui/AppLogo'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'เข้าสู่ระบบ | SMtrack Dashboard',
}

export default function LoginPage() {
  return (
    <LoginGuard>
      <div className="w-full max-w-md">
        <div className="card surface-card">
          <div className="card-body gap-5 p-6 md:p-8">
            <div className="flex flex-col items-center text-center">
              <AppLogo className="h-16 w-16 shadow-md" />
              <p className="mt-3 font-semibold">SMtrack Dashboard</p>
              <h1 className="mt-4 text-2xl font-semibold">เข้าสู่ระบบ</h1>
              <p className="mt-1 text-sm text-base-content/60">
                กรอกชื่อผู้ใช้และรหัสผ่านเพื่อเข้าใช้งานระบบ
              </p>
            </div>

            <LoginForm />
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-base-content/50">
          SMtrack · ระบบเฝ้าระวังอุณหภูมิตู้แช่เย็น
        </p>
        <LegalLinks className="mt-2 text-xs text-base-content/60" />
      </div>
    </LoginGuard>
  )
}
