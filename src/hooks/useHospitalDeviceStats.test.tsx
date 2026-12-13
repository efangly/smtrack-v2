import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'

import * as devicesApi from '@/lib/api/devices'

import { useHospitalDeviceStats } from './useHospitalDeviceStats'

jest.mock('@/lib/api/devices')

const baseDevice = {
  serial: null,
  staticName: 'static',
  departmentId: 'w-1',
  name: null,
  status: true,
  seq: 1,
  location: null,
  remark: null,
  position: null,
  positionPic: null,
  online: true,
  tag: null,
  hardware: null,
  createAt: '2026-07-01T00:00:00Z',
  updateAt: '2026-07-01T00:00:00Z',
}

const devices: devicesApi.Device[] = [
  { ...baseDevice, id: 'd-1', tenantId: 'h-1' },
  { ...baseDevice, id: 'd-2', tenantId: 'h-1' },
  { ...baseDevice, id: 'd-3', tenantId: 'h-1', online: false },
  { ...baseDevice, id: 'd-4', tenantId: null },
]

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
}

beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(devicesApi.getDevices).mockResolvedValue(devices)
})

describe('useHospitalDeviceStats', () => {
  it('รวมจำนวนอุปกรณ์ online/offline ต่อ tenant และข้ามเครื่องที่ยังไม่มี tenant', async () => {
    const { result } = renderHook(() => useHospitalDeviceStats(), { wrapper })

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.statsByHospitalId.get('h-1')).toEqual({
      online: 2,
      offline: 1,
      total: 3,
    })
    expect(result.current.statsByHospitalId.size).toBe(1)
  })
})
