'use client'

import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'

import {
  commonLabel,
  getTenants,
  tenantLabel,
  type Department,
  type Labels,
  type Tenant,
} from '@/lib/api/tenants'

/**
 * รายชื่อ tenant พร้อม department ที่ผู้ใช้เห็นได้ — `/log` เก็บแค่ id
 * ชื่อและคำเรียกจึงต้อง join ฝั่ง client จากข้อมูลชุดนี้
 */
export function useTenants(enabled = true) {
  const query = useQuery({
    queryKey: ['tenants'],
    queryFn: getTenants,
    enabled,
    staleTime: 5 * 60_000,
  })

  const directory = useMemo(() => {
    const tenants = [...(query.data ?? [])].sort((a, b) => a.seq - b.seq)
    const tenantById = new Map<string, Tenant>()
    const departmentById = new Map<string, Department>()
    for (const tenant of tenants) {
      tenantById.set(tenant.id, tenant)
      for (const department of tenant.departments ?? []) {
        departmentById.set(department.id, department)
      }
    }
    return { tenants, tenantById, departmentById }
  }, [query.data])

  return { ...directory, isLoading: query.isLoading, isError: query.isError }
}

/**
 * คำเรียก tenant/department ตาม label profile — ระบุ `selected` = ใช้คำของ tenant นั้น
 * ไม่ระบุ = คำร่วมของทุก tenant ที่ผู้ใช้เห็น
 */
export function useTenantWords(
  selected?: { labels?: Labels | null; kind?: string } | null,
  enabled = true,
) {
  const { tenants } = useTenants(enabled)
  return {
    tenantWord: selected
      ? tenantLabel(selected, 'tenant')
      : commonLabel(tenants, 'tenant'),
    departmentWord: selected
      ? tenantLabel(selected, 'department')
      : commonLabel(tenants, 'department'),
  }
}

export function sortedDepartments(tenant: Tenant | undefined): Department[] {
  return [...(tenant?.departments ?? [])].sort((a, b) => a.seq - b.seq)
}
