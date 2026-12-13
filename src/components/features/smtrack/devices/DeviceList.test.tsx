import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as devicesApi from '@/lib/api/devices'
import * as meApi from '@/lib/api/me'
import * as tenantsApi from '@/lib/api/tenants'

import { DeviceList } from './DeviceList'

jest.mock('@/lib/api/devices')
jest.mock('@/lib/api/me')
jest.mock('@/lib/api/tenants', () => ({
  ...jest.requireActual('@/lib/api/tenants'),
  getTenants: jest.fn(),
}))

let currentSearch = ''
const replace = jest.fn((url: string) => {
  const queryIndex = url.indexOf('?')
  currentSearch = queryIndex === -1 ? '' : url.slice(queryIndex + 1)
})
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(currentSearch),
}))

// ตัวกรองเป็น SearchableSelect (combobox ที่พิมพ์ค้นได้) ไม่ใช่ native select แล้ว
// จึงเลือกค่าด้วยการเปิด panel แล้วคลิก option แทน user.selectOptions()
async function pickOption(
  user: ReturnType<typeof userEvent.setup>,
  comboboxName: string,
  optionName: string,
) {
  await user.click(screen.getByRole('combobox', { name: comboboxName }))
  await user.click(screen.getByRole('option', { name: optionName }))
}

function renderWithClient(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

const baseDevice = {
  serial: null,
  staticName: 'static',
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
  {
    ...baseDevice,
    id: 'd-icu',
    name: 'icu-device',
    tenantId: 'h-1',
    departmentId: 'w-1',
  },
  {
    ...baseDevice,
    id: 'd-opd',
    name: 'opd-device',
    // tenantId ยังไม่ backfill — ต้องหา tenant จาก department
    tenantId: null,
    departmentId: 'w-2',
  },
  {
    ...baseDevice,
    id: 'd-other',
    name: 'other-device',
    tenantId: 'h-2',
    departmentId: 'w-3',
  },
]

const tenants: tenantsApi.Tenant[] = [
  {
    id: 'h-1',
    seq: 1,
    name: 'รพ.ทดสอบ',
    kind: 'HOSPITAL',
    pic: null,
    departments: [
      { id: 'w-2', seq: 2, tenantId: 'h-1', name: 'OPD' },
      { id: 'w-1', seq: 1, tenantId: 'h-1', name: 'ICU' },
    ],
  },
  { id: 'h-2', seq: 2, name: 'รพ.อื่น', kind: 'HOSPITAL', pic: null },
]

beforeEach(() => {
  jest.clearAllMocks()
  currentSearch = ''
  jest.mocked(devicesApi.getDevices).mockResolvedValue(devices)
  jest.mocked(tenantsApi.getTenants).mockResolvedValue(tenants)
  jest.mocked(meApi.getMe).mockResolvedValue(undefined as never)
})

describe('DeviceList tenant/department filter', () => {
  it('filters by tenant, selecting its first department by seq', async () => {
    const user = userEvent.setup()
    renderWithClient(<DeviceList />)
    await screen.findByText('icu-device')

    await pickOption(user, 'กรองตามโรงพยาบาล', 'รพ.ทดสอบ')
    expect(screen.getByText('icu-device')).toBeInTheDocument()
    expect(screen.queryByText('opd-device')).not.toBeInTheDocument()

    await pickOption(user, 'กรองตามวอร์ด', 'ALL')
    expect(screen.getByText('opd-device')).toBeInTheDocument()
    expect(screen.queryByText('other-device')).not.toBeInTheDocument()
  })

  it('reflects the department filter into the URL', async () => {
    const user = userEvent.setup()
    renderWithClient(<DeviceList />)
    await screen.findByText('icu-device')

    await pickOption(user, 'กรองตามโรงพยาบาล', 'รพ.ทดสอบ')
    expect(replace).toHaveBeenLastCalledWith('/?departmentId=w-1', {
      scroll: false,
    })

    await pickOption(user, 'กรองตามวอร์ด', 'ALL')
    expect(replace).toHaveBeenLastCalledWith(
      '/?departmentId=w-1&departmentId=w-2',
      { scroll: false },
    )

    await pickOption(user, 'กรองตามโรงพยาบาล', 'ALL')
    expect(replace).toHaveBeenLastCalledWith('/', { scroll: false })
  })
})
