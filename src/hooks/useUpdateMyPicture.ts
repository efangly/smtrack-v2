'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

import { ApiError } from '@/lib/apiClient'
import { updateMyPicture } from '@/lib/api/me'

export function useUpdateMyPicture() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, image }: { id: string; image: File }) =>
      updateMyPicture(id, image),
    onSuccess: (_me, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['me', id] })
      toast.success('บันทึกรูปโปรไฟล์แล้ว')
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError ? error.message : 'บันทึกรูปไม่สำเร็จ',
      )
    },
  })
}
