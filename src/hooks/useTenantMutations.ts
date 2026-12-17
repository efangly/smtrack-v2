'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

import {
  createDepartment,
  deleteDepartment,
  updateDepartment,
} from '@/lib/api/departments'
import {
  createTenant,
  deleteTenant,
  updateTenant,
  updateTenantLabels,
  updateTenantProducts,
  type Labels,
  type TenantInput,
} from '@/lib/api/tenants'
import { ApiError } from '@/lib/apiClient'
import type { ProductId } from '@/lib/products'

/** ข้อมูล tenant และ department มาจาก query เดียวกัน จึง invalidate ที่เดียว */
function useDirectoryMutation<TVariables>(
  mutationFn: (variables: TVariables) => Promise<unknown>,
  successMessage: string,
  errorMessage: string,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => {
      toast.success(successMessage)
      queryClient.invalidateQueries({ queryKey: ['tenants'] })
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : errorMessage)
    },
  })
}

export function useSaveTenant() {
  return useDirectoryMutation(
    ({ id, dto }: { id: string | null; dto: TenantInput }) =>
      id ? updateTenant(id, dto) : createTenant(dto),
    'บันทึกสำเร็จ',
    'บันทึกไม่สำเร็จ',
  )
}

export function useSaveTenantLabels(tenantId: string) {
  return useDirectoryMutation(
    (labels: Labels) => updateTenantLabels(tenantId, labels),
    'บันทึกคำเรียกสำเร็จ',
    'บันทึกคำเรียกไม่สำเร็จ',
  )
}

export function useSaveTenantProducts(tenantId: string) {
  return useDirectoryMutation(
    (products: ProductId[]) => updateTenantProducts(tenantId, products),
    'บันทึกระบบที่ใช้สำเร็จ',
    'บันทึกระบบที่ใช้ไม่สำเร็จ',
  )
}

export function useDeleteTenant() {
  return useDirectoryMutation(deleteTenant, 'ลบสำเร็จ', 'ลบไม่สำเร็จ')
}

export function useSaveDepartment(tenantId: string) {
  return useDirectoryMutation(
    ({ id, name }: { id: string | null; name: string }) =>
      id
        ? updateDepartment(id, { name })
        : createDepartment({ tenantId, name }),
    'บันทึกสำเร็จ',
    'บันทึกไม่สำเร็จ',
  )
}

export function useDeleteDepartment() {
  return useDirectoryMutation(deleteDepartment, 'ลบสำเร็จ', 'ลบไม่สำเร็จ')
}
