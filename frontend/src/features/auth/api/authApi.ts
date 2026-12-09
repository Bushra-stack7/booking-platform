import { AxiosError } from 'axios'
import { api, ensureCsrfCookie } from '../../../lib/axios'
import type { ItemResponse } from '../../../types/api'
import type { User } from '../../../types/models'
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  UpdateProfileInput,
} from '../schemas/authSchemas'

export const authKeys = {
  me: ['auth', 'me'] as const,
}

export async function fetchMe(): Promise<User | null> {
  try {
    const res = await api.get<ItemResponse<User>>('/api/v1/auth/me')
    return res.data.data
  } catch (error) {
    if (error instanceof AxiosError && error.response?.status === 401) {
      return null
    }

    throw error
  }
}

export async function loginRequest(payload: LoginInput): Promise<User> {
  await ensureCsrfCookie()
  const res = await api.post<ItemResponse<User>>('/api/v1/auth/login', payload)
  return res.data.data
}

export async function registerRequest(payload: RegisterInput): Promise<User> {
  await ensureCsrfCookie()
  const res = await api.post<ItemResponse<User>>('/api/v1/auth/register', payload)
  return res.data.data
}

export async function logoutRequest(): Promise<void> {
  await api.post('/api/v1/auth/logout')
}

export async function updateProfileRequest(
  payload: UpdateProfileInput & { current_password?: string; password?: string; password_confirmation?: string },
): Promise<User> {
  const res = await api.patch<ItemResponse<User>>('/api/v1/auth/me', payload)
  return res.data.data
}

export async function forgotPasswordRequest(payload: ForgotPasswordInput): Promise<{ message: string }> {
  await ensureCsrfCookie()
  const res = await api.post<{ message: string }>('/api/v1/auth/forgot-password', payload)
  return res.data
}

export async function resetPasswordRequest(payload: ResetPasswordInput): Promise<{ message: string }> {
  await ensureCsrfCookie()
  const res = await api.post<{ message: string }>('/api/v1/auth/reset-password', payload)
  return res.data
}
