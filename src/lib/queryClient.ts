import { QueryClient, isServer } from '@tanstack/react-query'

import { ApiError, RestoringError } from '@/lib/apiClient'

const MAX_RESTORE_RETRIES = 6

export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof RestoringError) {
    return failureCount < MAX_RESTORE_RETRIES
  }
  // 4xx ยิงซ้ำก็ได้คำตอบเดิม
  if (error instanceof ApiError && error.statusCode < 500) return false
  return failureCount < 1
}

export function retryDelay(failureCount: number, error: unknown): number {
  if (error instanceof RestoringError) return error.retryAfterSeconds * 1000
  return Math.min(1000 * 2 ** failureCount, 30_000)
}

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 10_000,
        retry: shouldRetry,
        retryDelay,
      },
    },
  })
}

let browserQueryClient: QueryClient | undefined

export function getQueryClient() {
  if (isServer) {
    return makeQueryClient()
  }
  if (!browserQueryClient) {
    browserQueryClient = makeQueryClient()
  }
  return browserQueryClient
}
