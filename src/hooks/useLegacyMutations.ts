'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

import {
  exportLegacyMonth,
  removeLegacyRestore,
  restoreLegacyMonth,
} from '@/lib/api/legacy/archive'
import {
  createLegacyDevice,
  deleteLegacyDevice,
  updateLegacyDevice,
  type LegacyDeviceFields,
} from '@/lib/api/legacy/devices'

function useLegacyMutation<TInput, TResult>(
  mutationFn: (input: TInput) => Promise<TResult>,
  success: (result: TResult) => string,
  failure: (message: string) => string = (message) => message,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (result) => {
      toast.success(success(result))
      queryClient.invalidateQueries({ queryKey: ['legacy'] })
    },
    onError: (error) => {
      toast.error(failure(error.message))
    },
  })
}

export function useCreateLegacyDevice() {
  return useLegacyMutation(createLegacyDevice, () => 'เพิ่มอุปกรณ์แล้ว')
}

export function useUpdateLegacyDevice() {
  return useLegacyMutation(
    ({ sn, changes }: { sn: string; changes: Partial<LegacyDeviceFields> }) =>
      updateLegacyDevice(sn, changes),
    () => 'บันทึกแล้ว',
  )
}

export function useDeleteLegacyDevice() {
  return useLegacyMutation(
    deleteLegacyDevice,
    () => 'ลบอุปกรณ์แล้ว',
    // P2003 = ยังมี log อ้างถึงอุปกรณ์อยู่
    (message) =>
      message.includes('P2003')
        ? 'ลบไม่ได้ อุปกรณ์นี้ยังมีข้อมูลที่บันทึกไว้'
        : message,
  )
}

export function useExportLegacyMonth() {
  return useLegacyMutation(
    exportLegacyMonth,
    (result) => `Export เดือน ${result.month} สำเร็จ (${result.rowCount} แถว)`,
  )
}

export function useRestoreLegacyMonth() {
  return useLegacyMutation(restoreLegacyMonth, () => 'ดึงข้อมูลกลับแล้ว')
}

export function useRemoveLegacyRestore() {
  return useLegacyMutation(removeLegacyRestore, () => 'ลบข้อมูลที่ดึงกลับแล้ว')
}
