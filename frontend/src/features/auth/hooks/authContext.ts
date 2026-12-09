import { createContext } from 'react'
import type { User } from '../../../types/models'
import type { LoginInput, RegisterInput, UpdateProfilePayload } from '../schemas/authSchemas'

export type { UpdateProfilePayload }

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
