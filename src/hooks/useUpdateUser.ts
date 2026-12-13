'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

import {
  updateUser,
  updateUserPicture,
  type UpdateUserInput,
} from '@/lib/api/users'
import { ApiError } from '@/lib/apiClient'

export function useUpdateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      dto,
      image,
    }: {
      id: string
      dto: UpdateUserInput
      image?: File
    }) => {
      if (Object.keys(dto).length > 0) await updateUser(id, dto)
      if (image) await updateUserPicture(id, image)
    },
    onSuccess: () => toast.success('บันทึกข้อมูลผู้ใช้สำเร็จ'),
    onError: (error) => {
      toast.error(
        error instanceof ApiError ? error.message : 'บันทึกข้อมูลผู้ใช้ไม่สำเร็จ',
      )
    },
    // ข้อมูลอาจบันทึกไปแล้วแม้รูปจะพัง จึง refetch ทั้งสองกรณี
    onSettled: (_data, _error, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['me', id] })
    },
  })
}
