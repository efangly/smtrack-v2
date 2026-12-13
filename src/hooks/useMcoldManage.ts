'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

import {
  createMcoldFirmware,
  deleteMcoldDevice,
  getMcoldConfig,
  getMcoldConfigHistory,
  getMcoldFirmwares,
  getMcoldOta,
  registerMcoldDevice,
  startMcoldOta,
  updateMcoldDevice,
  type McoldDeviceFields,
} from '@/lib/api/mcold/manage'

export function useMcoldConfig(sn: string) {
  return useQuery({
    queryKey: ['mcold', 'config', sn, 'view'],
    queryFn: () => getMcoldConfig(sn),
  })
}

export function useMcoldConfigHistory(sn: string) {
  return useQuery({
    queryKey: ['mcold', 'config', sn, 'history'],
    queryFn: () => getMcoldConfigHistory(sn),
  })
}

export function useMcoldFirmwares() {
  return useQuery({
    queryKey: ['mcold', 'firmwares'],
    queryFn: getMcoldFirmwares,
  })
}

export function useMcoldOta(sn: string) {
  return useQuery({
    queryKey: ['mcold', 'ota', sn],
    queryFn: () => getMcoldOta(sn),
  })
}

function useMcoldMutation<TInput>(
  mutationFn: (input: TInput) => Promise<void>,
  success: string,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => toast.success(success),
    onError: (error) => toast.error(error.message),
    // พลาดก็ดึงใหม่: เช่น 502 คือเลข rev ถูกใช้ไปแล้วแม้ส่งไม่ถึง
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['mcold'] }),
  })
}

export function useRegisterMcoldDevice() {
  return useMcoldMutation(registerMcoldDevice, 'ลงทะเบียนอุปกรณ์แล้ว')
}

export function useUpdateMcoldDevice() {
  return useMcoldMutation(
    ({ sn, changes }: { sn: string; changes: Partial<McoldDeviceFields> }) =>
      updateMcoldDevice(sn, changes),
    'บันทึกแล้ว',
  )
}

export function useDeleteMcoldDevice() {
  return useMcoldMutation(deleteMcoldDevice, 'ลบอุปกรณ์แล้ว')
}

export function useCreateMcoldFirmware() {
  return useMcoldMutation(createMcoldFirmware, 'เพิ่มเฟิร์มแวร์แล้ว')
}

export function useStartMcoldOta() {
  return useMcoldMutation(
    ({ sn, firmwareId }: { sn: string; firmwareId: number }) =>
      startMcoldOta(sn, firmwareId),
    'สั่งอัปเดตแล้ว รออุปกรณ์ตอบรับ',
  )
}
