import axios, { AxiosError } from 'axios'
import type { ApiErrorPayload } from '../types/api'

const baseURL = import.meta.env.VITE_API_URL || ''

export const api = axios.create({
  baseURL,
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

let csrfPromise: Promise<void> | null = null

export async function ensureCsrfCookie(): Promise<void> {
  if (!csrfPromise) {
    csrfPromise = api
      .get('/sanctum/csrf-cookie')
      .then(() => undefined)
      .finally(() => {
        csrfPromise = null
      })
  }
  return csrfPromise
}

export function extractApiError(error: unknown): ApiErrorPayload {
  if (error instanceof AxiosError) {
    const data = error.response?.data as Partial<ApiErrorPayload> | undefined
    return {
      message: data?.message ?? error.message ?? 'An unexpected error occurred.',
      errors: data?.errors,
    }
  }

  if (error instanceof Error) {
    return { message: error.message }
  }

  return { message: 'An unexpected error occurred.' }
}
