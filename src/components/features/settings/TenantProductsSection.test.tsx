import { fireEvent, render, screen } from '@testing-library/react'

import { TenantProductsSection } from './TenantProductsSection'

const mutate = jest.fn()
let products: string[] | undefined

jest.mock('@/hooks/useTenantMutations', () => ({
  useSaveTenantProducts: () => ({ mutate, isPending: false }),
}))
jest.mock('@/hooks/useTenants', () => ({
  useTenants: () => ({
    tenantById: new Map([['t1', { id: 't1', name: 'รพ. ทดสอบ', products }]]),
  }),
}))

beforeEach(() => {
  mutate.mockClear()
  products = ['smtrack']
  HTMLDialogElement.prototype.showModal = jest.fn(function (
    this: HTMLDialogElement,
  ) {
    this.open = true
  })
  HTMLDialogElement.prototype.close = jest.fn()
})

const save = () => screen.getByRole('button', { name: 'บันทึกระบบที่ใช้' })

it('saves an added product without asking', () => {
  render(<TenantProductsSection tenantId="t1" />)
  expect(save()).toBeDisabled()

  fireEvent.click(screen.getByRole('checkbox', { name: 'tlog' }))
  fireEvent.click(save())
  expect(mutate).toHaveBeenCalledWith(['smtrack', 'tlog'], expect.anything())
})

it('asks before removing a product', () => {
  render(<TenantProductsSection tenantId="t1" />)
  fireEvent.click(screen.getByRole('checkbox', { name: 'SMtrack' }))
  fireEvent.click(save())
  expect(mutate).not.toHaveBeenCalled()

  fireEvent.click(screen.getByRole('button', { name: 'ปิดระบบ' }))
  expect(mutate).toHaveBeenCalledWith([], expect.anything())
})

it('is hidden when the auth service does not know products', () => {
  products = undefined
  const { container } = render(<TenantProductsSection tenantId="t1" />)
  expect(container).toBeEmptyDOMElement()
})
