import { act, fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'

import { ConfirmDialog, type ConfirmDialogHandle } from './ConfirmDialog'

beforeAll(() => {
  // jsdom ยังไม่มีเมธอดของ <dialog>
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
})

it('does not submit the surrounding form when cancelling', () => {
  const outerSubmit = jest.fn((event) => event.preventDefault())
  const ref = createRef<ConfirmDialogHandle>()
  render(
    <form onSubmit={outerSubmit}>
      <ConfirmDialog
        ref={ref}
        title="ลบ"
        description="ยืนยัน"
        onConfirm={jest.fn()}
      />
    </form>,
  )

  act(() => ref.current?.showModal())
  fireEvent.click(screen.getByRole('button', { name: 'ยกเลิก' }))

  expect(outerSubmit).not.toHaveBeenCalled()
})
