'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

import {
  createUser,
  updateUserPicture,
  type CreateUserInput,
} from '@/lib/api/users'
import { ApiError } from '@/lib/apiClient'

export function useCreateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      dto,
      image,
    }: {
      dto: CreateUserInput
      image?: File
    }) => {
      const user = await createUser(dto)
      // สร้างสำเร็จไปแล้ว ถ้ารูปพังต้องไม่บอกว่าเพิ่มผู้ใช้ไม่สำเร็จ
      if (image) {
        await updateUserPicture(user.id, image).catch(() => {
          toast.error('อัปโหลดรูปโปรไฟล์ไม่สำเร็จ')
        })
      }
      return user
    },
    onSuccess: () => {
      toast.success('เพิ่มผู้ใช้สำเร็จ')
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : 'เพิ่มผู้ใช้ไม่สำเร็จ')
    },
  })
}
