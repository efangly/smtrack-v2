'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

import {
  clearTlogHotfix,
  deleteTlogDevice,
  deleteTlogFirmware,
  getTlogConfig,
  getTlogConfigHistory,
  getTlogFirmwares,
  getTlogOta,
  registerTlogDevice,
  startTlogOta,
  updateTlogDevice,
  uploadTlogFirmware,
  type TlogDeviceFields,
} from '@/lib/api/tlog/manage'

export function useTlogConfig(sn: string) {
  return useQuery({
    queryKey: ['tlog', 'config', sn, 'view'],
    queryFn: () => getTlogConfig(sn),
  })
}

export function useTlogConfigHistory(sn: string) {
  return useQuery({
    queryKey: ['tlog', 'config', sn, 'history'],
    queryFn: () => getTlogConfigHistory(sn),
  })
}

export function useTlogFirmwares() {
  return useQuery({
    queryKey: ['tlog', 'firmwares'],
    queryFn: getTlogFirmwares,
  })
}

export function useTlogOta(sn: string) {
  return useQuery({
    queryKey: ['tlog', 'ota', sn],
    queryFn: () => getTlogOta(sn),
  })
}

function useTlogMutation<TInput>(
  mutationFn: (input: TInput) => Promise<void>,
  success: string,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => toast.success(success),
    onError: (error) => toast.error(error.message),
    // พลาดก็ดึงใหม่: เช่น 502 คือเลข rev ถูกใช้ไปแล้วแม้ส่งไม่ถึง
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['tlog'] }),
  })
}

export function useRegisterTlogDevice() {
  return useTlogMutation(registerTlogDevice, 'ลงทะเบียนอุปกรณ์แล้ว')
}

export function useUpdateTlogDevice() {
  return useTlogMutation(
    ({ sn, changes }: { sn: string; changes: Partial<TlogDeviceFields> }) =>
      updateTlogDevice(sn, changes),
    'บันทึกแล้ว',
  )
}

export function useDeleteTlogDevice() {
  return useTlogMutation(deleteTlogDevice, 'ลบอุปกรณ์แล้ว')
}

export function useUploadTlogFirmware() {
  return useTlogMutation(uploadTlogFirmware, 'อัปโหลดเฟิร์มแวร์แล้ว')
}

export function useDeleteTlogFirmware() {
  return useTlogMutation(deleteTlogFirmware, 'ลบเฟิร์มแวร์แล้ว')
}

export function useClearTlogHotfix() {
  return useTlogMutation(clearTlogHotfix, 'ยกเลิก hotfix แล้ว')
}

export function useStartTlogOta() {
  return useTlogMutation(
    ({ sn, firmwareId }: { sn: string; firmwareId: number }) =>
      startTlogOta(sn, firmwareId),
    'สั่งอัปเดตแล้ว รออุปกรณ์ตอบรับ',
  )
}
