import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import * as rolesApi from '@/lib/api/roles'
import * as tenantsApi from '@/lib/api/tenants'
import * as usersApi from '@/lib/api/users'
import { useAuthStore } from '@/store/useAuthStore'
import type { Tier } from '@/types/auth'

import { UserList } from './UserList'

jest.mock('@/lib/api/users')
jest.mock('@/lib/api/roles')
jest.mock('@/lib/api/tenants', () => ({
  ...jest.requireActual('@/lib/api/tenants'),
  getTenants: jest.fn(),
}))

// usePaginationParams เรียก useRouter/useSearchParams ซึ่งไม่มี app router ในเทส
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn() }),
  usePathname: () => '/settings/users',
  useSearchParams: () => new URLSearchParams(),
}))

function renderList() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <UserList />
    </QueryClientProvider>,
  )
}

function signInAs(role: string, tier: Tier) {
  useAuthStore.setState({
    token: 'token',
    refreshToken: 'refresh',
    payload: {
      id: 'me',
      name: 'ฉัน',
      role,
      tier,
      tenantId: 't-1',
      tenantKind: 'HOSPITAL',
      departmentIds: ['d-1'],
      permissions: [],
    },
  })
}

function makeUser(overrides: Partial<usersApi.User>): usersApi.User {
  return {
    id: 'u-1',
    tenantId: 't-1',
    departmentIds: ['d-1'],
    username: 'somchai',
    status: true,
    role: 'ADMIN',
    display: 'สมชาย',
    pic: null,
    comment: null,
    tenant: { name: 'รพ.ทดสอบ', kind: 'HOSPITAL' },
    departments: [{ id: 'd-1', name: 'ICU' }],
    ...overrides,
  }
}

const users = [
  makeUser({}),
  makeUser({
    id: 'u-2',
    username: 'malee',
    role: 'USER',
    status: false,
    display: null,
    departmentIds: ['d-2'],
    departments: [{ id: 'd-2', name: 'OPD' }],
  }),
]

beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(usersApi.getUsers).mockResolvedValue(users)
  jest.mocked(rolesApi.getRoles).mockResolvedValue([
    { name: 'ADMIN', tier: 'ADMIN' },
    { name: 'USER', tier: 'MEMBER' },
  ])
  jest.mocked(tenantsApi.getTenants).mockResolvedValue([
    {
      id: 't-1',
      seq: 1,
      name: 'รพ.ทดสอบ',
      kind: 'HOSPITAL',
      pic: null,
      departments: [
        { id: 'd-1', seq: 1, tenantId: 't-1', name: 'ICU' },
        { id: 'd-2', seq: 2, tenantId: 't-1', name: 'OPD' },
      ],
    },
  ])
})

const dialogByTitle = (title: string) =>
  screen
    .getByText(title, { selector: 'h3' })
    .closest('.modal-box') as HTMLElement

describe('UserList', () => {
  it('renders each user with departments and status', async () => {
    signInAs('SUPER', 'SUPER')
    renderList()

    const row = (await screen.findByText('somchai')).closest(
      'tr',
    ) as HTMLElement
    expect(within(row).getByText('ICU')).toBeInTheDocument()
    expect(within(row).getByText('ใช้งาน')).toBeInTheDocument()

    const disabledRow = screen.getByText('malee').closest('tr') as HTMLElement
    expect(within(disabledRow).getByText('ปิดใช้งาน')).toBeInTheDocument()
  })

  it('hides management from members', async () => {
    signInAs('USER', 'MEMBER')
    renderList()

    await screen.findByText('somchai')
    expect(screen.queryByText('การจัดการ')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'เพิ่มผู้ใช้' }),
    ).not.toBeInTheDocument()
  })

  it('lets an ADMIN act only on users below its role ceiling', async () => {
    signInAs('ADMIN', 'ADMIN')
    renderList()

    expect(
      await screen.findByRole('button', { name: 'แก้ไข malee' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'แก้ไข somchai' }),
    ).not.toBeInTheDocument()
  })

  it('filters the table by department name', async () => {
    signInAs('SUPER', 'SUPER')
    const user = userEvent.setup()
    renderList()

    await screen.findByText('somchai')
    await user.type(
      screen.getByRole('searchbox', { name: 'ค้นหาผู้ใช้' }),
      'opd',
    )

    expect(screen.queryByText('somchai')).not.toBeInTheDocument()
    expect(screen.getByText('malee')).toBeInTheDocument()
  })

  it('creates a user with departments, then uploads the picture', async () => {
    signInAs('ADMIN', 'ADMIN')
    jest
      .mocked(usersApi.createUser)
      .mockResolvedValue(makeUser({ id: 'u-new' }))

    const user = userEvent.setup()
    renderList()

    await screen.findByText('somchai')
    await user.click(screen.getByRole('button', { name: 'เพิ่มผู้ใช้' }))
    const dialog = dialogByTitle('เพิ่มผู้ใช้')

    // tier ADMIN ไม่ได้เลือก tenant และให้ได้แค่ role ใต้เพดานของตัวเอง
    expect(within(dialog).queryByLabelText('องค์กร *')).not.toBeInTheDocument()
    await within(dialog).findByRole('checkbox', { name: 'OPD' })
    expect(
      within(within(dialog).getByLabelText('สิทธิ์'))
        .getAllByRole('option')
        .map((option) => option.getAttribute('value')),
    ).toEqual(['USER', 'GUEST'])

    await user.type(within(dialog).getByLabelText('ชื่อผู้ใช้ *'), 'newbie')
    await user.type(within(dialog).getByLabelText('รหัสผ่าน *'), 'secret')
    await user.click(within(dialog).getByRole('checkbox', { name: 'OPD' }))
    const pic = new File(['x'], 'avatar.png', { type: 'image/png' })
    await user.upload(within(dialog).getByLabelText('รูปโปรไฟล์'), pic)
    await user.click(within(dialog).getByRole('button', { name: 'บันทึก' }))

    await waitFor(() =>
      expect(usersApi.updateUserPicture).toHaveBeenCalledWith('u-new', pic),
    )
    expect(usersApi.createUser).toHaveBeenCalledWith({
      tenantId: 't-1',
      departmentIds: ['d-2'],
      username: 'newbie',
      password: 'secret',
      role: 'USER',
      status: true,
    })
  })

  it('sends only the fields that changed', async () => {
    signInAs('SUPER', 'SUPER')
    const user = userEvent.setup()
    renderList()

    await user.click(await screen.findByRole('button', { name: 'แก้ไข malee' }))
    const dialog = dialogByTitle('แก้ไขผู้ใช้')
    await user.click(
      await within(dialog).findByRole('checkbox', { name: 'ICU' }),
    )
    await user.click(within(dialog).getByRole('button', { name: 'บันทึก' }))

    await waitFor(() =>
      expect(usersApi.updateUser).toHaveBeenCalledWith('u-2', {
        departmentIds: expect.arrayContaining(['d-1', 'd-2']),
      }),
    )
  })

  it('asks for the old password unless the caller is SUPER', async () => {
    signInAs('SERVICE', 'SERVICE')
    const user = userEvent.setup()
    renderList()

    await user.click(
      await screen.findByRole('button', { name: 'รีเซ็ตรหัสผ่าน malee' }),
    )
    const dialog = dialogByTitle('รีเซ็ตรหัสผ่าน')
    await user.type(
      within(dialog).getByLabelText('รหัสผ่านเดิมของบัญชีนี้'),
      'old-pass',
    )
    const [next, confirm] = Array.from(
      dialog.querySelectorAll<HTMLInputElement>(
        'input[autocomplete="new-password"]',
      ),
    )
    await user.type(next, 'new-pass')
    await user.type(confirm, 'new-pass')
    await user.click(within(dialog).getByRole('button', { name: 'รีเซ็ต' }))

    await waitFor(() =>
      expect(usersApi.resetPassword).toHaveBeenCalledWith('malee', {
        password: 'new-pass',
        oldPassword: 'old-pass',
      }),
    )
  })

  it('does not delete until the confirm dialog is accepted', async () => {
    signInAs('SUPER', 'SUPER')
    const user = userEvent.setup()
    renderList()

    await user.click(await screen.findByRole('button', { name: 'ลบ somchai' }))

    expect(usersApi.deleteUser).not.toHaveBeenCalled()

    const dialog = screen
      .getByText('ยืนยันลบผู้ใช้')
      .closest('.modal-box') as HTMLElement
    await user.click(within(dialog).getByRole('button', { name: 'ลบ' }))

    expect(usersApi.deleteUser).toHaveBeenCalledWith('u-1')
  })
})
