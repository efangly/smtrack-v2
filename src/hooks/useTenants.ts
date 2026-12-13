'use client'

import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'

import { getTenants, type Department, type Tenant } from '@/lib/api/tenants'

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

export function sortedDepartments(tenant: Tenant | undefined): Department[] {
  return [...(tenant?.departments ?? [])].sort((a, b) => a.seq - b.seq)
}
