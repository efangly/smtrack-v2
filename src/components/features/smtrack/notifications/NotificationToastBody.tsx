import { X } from 'lucide-react'
import toast, { type Toast } from 'react-hot-toast'

import type { Notification } from '@/lib/api/notifications'
import {
  CATEGORY_ACCENT_CLASS,
  classifyNotification,
  TONE_CLASS,
} from '@/lib/notificationType'

export function NotificationToastBody({
  t,
  notification,
}: {
  t: Toast
  notification: Notification
}) {
  const {
    icon: Icon,
    tone,
    category,
  } = classifyNotification(notification.message)

  return (
    <div
      // surface-card ให้ขอบ/เงามาแล้ว ไม่ต้องประกาศ border ซ้ำ
      data-accent={tone === 'error' ? 'active' : 'quiet'}
      className={`accent-bar before:inset-s-auto before:inset-e-0 card surface-card w-80 flex-row shadow-lg ${CATEGORY_ACCENT_CLASS[category]} ${
        t.visible ? 'animate-enter' : 'animate-leave'
      }`}
      role="status"
      onClick={() => toast.dismiss(t.id)}
    >
      <div
        className={`accent-chip flex w-12 shrink-0 items-center justify-center ${TONE_CLASS[tone]}`}
      >
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <div className="card-body min-w-0 flex-1 gap-1 p-3 pr-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium">
            {notification.serial}
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-xs btn-circle"
            aria-label="ปิด"
            onClick={(e) => {
              e.stopPropagation()
              toast.dismiss(t.id)
            }}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        {notification.detail && (
          <p className="text-sm font-medium">{notification.detail}</p>
        )}
      </div>
    </div>
  )
}
