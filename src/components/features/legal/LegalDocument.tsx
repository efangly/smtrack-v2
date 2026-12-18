import type { ReactNode } from 'react'

interface LegalDocumentProps {
  title: string
  /** วันที่มีผลบังคับใช้ เช่น "4 ตุลาคม 2024" */
  effectiveDate: string
  children: ReactNode
}

/** กรอบเนื้อหาของหน้านโยบาย/ข้อกำหนด — เนื้อหาใน children ใช้ h2 / p / ul ตามปกติ */
export function LegalDocument({
  title,
  effectiveDate,
  children,
}: LegalDocumentProps) {
  return (
    <article className="card surface-card">
      <div className="card-body gap-4 p-6 md:p-8">
        <header>
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="mt-1 text-sm text-base-content/60">
            มีผลบังคับใช้ตั้งแต่วันที่ {effectiveDate}
          </p>
        </header>
        <div className="flex flex-col gap-3 leading-relaxed [&_h2]:mt-3 [&_h2]:text-lg [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-6 [&_li]:mt-1 [&_a]:link [&_a]:link-primary">
          {children}
        </div>
      </div>
    </article>
  )
}
