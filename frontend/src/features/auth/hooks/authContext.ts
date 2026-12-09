import { createContext } from 'react'
import type { User } from '../../../types/models'
import type { LoginInput, RegisterInput, UpdateProfileInput } from '../schemas/authSchemas'

export interface UpdateProfilePayload extends Partial<UpdateProfileInput> {
  current_password?: string
  password?: string
  password_confirmation?: string
}

export interface AuthContextValue {
  user: User | null
  isLoading: boolean
  sessionError: string | null
  retrySession: () => Promise<void>
  login: (data: LoginInput) => Promise<User>
  register: (data: RegisterInput) => Promise<User>
  logout: () => Promise<void>
  updateProfile: (data: UpdateProfilePayload) => Promise<User>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
