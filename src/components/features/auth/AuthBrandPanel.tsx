import { Activity, BellRing, Thermometer } from 'lucide-react'

import { ThanesWordmark } from '@/components/ui/ThanesWordmark'

const FEATURES = [
  { icon: Thermometer, label: 'อุณหภูมิและความชื้น' },
  { icon: BellRing, label: 'แจ้งเตือนทันที' },
  { icon: Activity, label: 'เฝ้าระวังตลอด 24 ชม.' },
]

/** แบนเนอร์หน้า login: จอเล็กเป็นแถบด้านบน จอใหญ่เป็นแผงซ้ายเต็มความสูง */
export function AuthBrandPanel() {
  return (
    <div className="auth-brand relative overflow-hidden bg-primary text-primary-content lg:flex lg:flex-col lg:justify-center lg:p-10 xl:p-14">
      <div className="brand-grid absolute inset-0 opacity-50" aria-hidden />
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(120%_80%_at_15%_0%,color-mix(in_oklch,var(--color-primary-content)_14%,transparent),transparent_60%)]"
      />

      <div className="relative mx-auto w-full max-w-lg px-8 py-14 lg:p-0">
        <ThanesWordmark className="mx-auto w-full max-w-60 lg:max-w-none" />
        <div className="mt-10 hidden text-center lg:block">
          <p className="text-2xl font-semibold leading-snug xl:text-3xl">
            เฝ้าระวังอุณหภูมิทุกตู้แช่ ตลอดเวลา
          </p>
          <p className="mt-3 text-sm leading-relaxed text-primary-content/70">
            ติดตามค่าจากอุปกรณ์ IoT พร้อมแจ้งเตือนทันทีเมื่อค่าหลุดเกณฑ์ที่กำหนด
          </p>
          <ul className="mt-10 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-primary-content/70">
            {FEATURES.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2">
                <Icon className="h-4 w-4" aria-hidden />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
