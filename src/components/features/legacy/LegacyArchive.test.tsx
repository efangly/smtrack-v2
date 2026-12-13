import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import * as client from '@/lib/api/legacy/client'

import { LegacyArchive } from './LegacyArchive'

jest.mock('@/lib/api/legacy/client', () => ({
  legacyApiClient: { get: jest.fn(), post: jest.fn(), delete: jest.fn() },
}))

const api = jest.mocked(client.legacyApiClient)

function renderArchive() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <LegacyArchive />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  jest.clearAllMocks()
  api.get.mockResolvedValue({
    data: [{ month: '2025-03', sizeBytes: 1024, restored: false }],
  })
})
afterEach(() => {
  delete process.env.NEXT_PUBLIC_LEGACY_WRITES_ENABLED
})

it('is read-only until writes are enabled', async () => {
  renderArchive()

  expect(
    await screen.findByRole('button', { name: 'ดึงข้อมูลกลับ 2025-03' }),
  ).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Export' })).toBeDisabled()
  expect(screen.getByText(/ปิดอยู่/)).toBeInTheDocument()
})

it('restores only after confirmation', async () => {
  process.env.NEXT_PUBLIC_LEGACY_WRITES_ENABLED = 'true'
  api.post.mockResolvedValue({ data: {} })
  const user = userEvent.setup()
  renderArchive()

  await user.click(
    await screen.findByRole('button', { name: 'ดึงข้อมูลกลับ 2025-03' }),
  )
  expect(api.post).not.toHaveBeenCalled()

  await user.click(
    screen.getByRole('button', { name: 'ดึงกลับ', hidden: true }),
  )
  expect(api.post).toHaveBeenCalledWith('/backup/restores/2025-03')
})
