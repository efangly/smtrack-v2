import { authApiClient } from '@/lib/apiClient'

import {
  createUser,
  getUsers,
  resetPassword,
  updateUser,
  updateUserPicture,
} from './users'

jest.mock('@/lib/apiClient', () => ({
  authApiClient: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}))

const mockClient = jest.mocked(authApiClient)

const userPayload = {
  id: 'u-1',
  tenantId: 't-1',
  departmentIds: ['d-1'],
  username: 'somchai',
  status: true,
  role: 'ADMIN',
  display: 'สมชาย',
  pic: null,
  comment: null,
  tenant: { name: 'รพ.ทดสอบ', kind: 'HOSPITAL', labels: {} },
  departments: [{ id: 'd-1', name: 'ICU' }],
}

beforeEach(() => {
  jest.clearAllMocks()
})

describe('getUsers', () => {
  it('parses the list with tenant and departments', async () => {
    mockClient.get.mockResolvedValue({ data: [userPayload] })

    const users = await getUsers()

    expect(mockClient.get).toHaveBeenCalledWith('/user')
    expect(users[0].departments?.[0].name).toBe('ICU')
  })

  it('accepts custom role names', async () => {
    mockClient.get.mockResolvedValue({
      data: [{ ...userPayload, role: 'LAB_HEAD' }],
    })

    await expect(getUsers()).resolves.toHaveLength(1)
  })
})

describe('createUser', () => {
  it('sends a plain JSON body', async () => {
    mockClient.post.mockResolvedValue({ data: userPayload })
    const dto = { tenantId: 't-1', username: 'somchai', password: '1234' }

    await createUser(dto)

    expect(mockClient.post).toHaveBeenCalledWith('/user', dto)
  })
})

describe('updateUser', () => {
  it('sends JSON and encodes the id into the path', async () => {
    mockClient.put.mockResolvedValue({ data: userPayload })

    await updateUser('u/1', { departmentIds: [] })

    expect(mockClient.put).toHaveBeenCalledWith('/user/u%2F1', {
      departmentIds: [],
    })
  })

  it('uploads the picture as multipart', async () => {
    mockClient.put.mockResolvedValue({ data: userPayload })
    const image = new File(['x'], 'avatar.png', { type: 'image/png' })

    await updateUserPicture('u-1', image)

    const [, body] = mockClient.put.mock.calls[0]
    expect((body as FormData).get('image')).toBe(image)
  })
})

describe('resetPassword', () => {
  it('addresses the account by username and parses the string response', async () => {
    mockClient.patch.mockResolvedValue({ data: 'Password reset successfully' })

    const result = await resetPassword('somchai', {
      password: '5678',
      oldPassword: '1234',
    })

    expect(mockClient.patch).toHaveBeenCalledWith('/reset/somchai', {
      password: '5678',
      oldPassword: '1234',
    })
    expect(result).toBe('Password reset successfully')
  })
})
