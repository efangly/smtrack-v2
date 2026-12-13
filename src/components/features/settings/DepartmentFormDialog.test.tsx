import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createRef } from 'react'

import {
  DepartmentFormDialog,
  type DepartmentFormDialogHandle,
} from './DepartmentFormDialog'

beforeAll(() => {
  // jsdom ยังไม่มีเมธอดของ <dialog>
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
})

it('does not submit the surrounding form when saving a department', async () => {
  const outerSubmit = jest.fn((event) => event.preventDefault())
  const onSubmit = jest.fn()
  const ref = createRef<DepartmentFormDialogHandle>()
  render(
    <form onSubmit={outerSubmit}>
      <DepartmentFormDialog ref={ref} word="วอร์ด" onSubmit={onSubmit} />
    </form>,
  )

  act(() => ref.current?.open())
  fireEvent.input(screen.getByLabelText('ชื่อวอร์ด'), {
    target: { value: ' ICU ' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'บันทึก' }))

  await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(null, 'ICU'))
  expect(outerSubmit).not.toHaveBeenCalled()
})
