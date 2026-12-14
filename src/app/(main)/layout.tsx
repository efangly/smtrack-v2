import { PendingApprovalGate } from '@/components/features/auth/PendingApprovalGate'
import { McoldStreamProvider } from '@/components/features/mcold/McoldStreamProvider'
import { RealtimeFeedProvider } from '@/components/features/smtrack/realtime/RealtimeFeedProvider'
import { NotificationToastEmitter } from '@/components/features/smtrack/notifications/NotificationToastEmitter'
import { Sidebar } from '@/components/layout/Sidebar'
import { Topbar } from '@/components/layout/Topbar'

export default function MainLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <RealtimeFeedProvider>
      <NotificationToastEmitter />
      <McoldStreamProvider>
        <div className="drawer lg:drawer-open">
          <input id="main-drawer" type="checkbox" className="drawer-toggle" />
          <div className="app-surface drawer-content flex min-h-screen flex-col">
            <Topbar />
            <main className="flex-1">
              <div className="mx-auto w-full max-w-[1920px] p-2 md:p-4">
                <PendingApprovalGate>{children}</PendingApprovalGate>
              </div>
            </main>
          </div>
          <div className="drawer-side z-50">
            <label
              htmlFor="main-drawer"
              aria-label="ปิดเมนู"
              className="drawer-overlay"
            />
            <Sidebar />
          </div>
        </div>
      </McoldStreamProvider>
    </RealtimeFeedProvider>
  )
}
