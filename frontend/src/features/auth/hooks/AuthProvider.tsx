import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type ReactNode } from 'react'
import { extractApiError } from '../../../lib/axios'
import {
  authKeys,
  fetchMe,
  loginRequest,
  logoutRequest,
  registerRequest,
  updateProfileRequest,
} from '../api/authApi'
import { AuthContext } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()

  const {
    data: user = null,
    isLoading,
    error: sessionQueryError,
    refetch: refetchSession,
  } = useQuery({
    queryKey: authKeys.me,
    queryFn: fetchMe,
    staleTime: 5 * 60_000,
    retry: false,
  })

  const loginMutation = useMutation({
    mutationFn: loginRequest,
    onSuccess: (nextUser) => {
      queryClient.setQueryData(authKeys.me, nextUser)
    },
  })

  const registerMutation = useMutation({
    mutationFn: registerRequest,
    onSuccess: (nextUser) => {
      queryClient.setQueryData(authKeys.me, nextUser)
    },
  })

  const logoutMutation = useMutation({
    mutationFn: logoutRequest,
    onSuccess: () => {
      queryClient.clear()
      queryClient.setQueryData(authKeys.me, null)
    },
  })

  const updateProfileMutation = useMutation({
    mutationFn: updateProfileRequest,
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(authKeys.me, updatedUser)
    },
  })

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        sessionError: sessionQueryError ? extractApiError(sessionQueryError).message : null,
        retrySession: async () => {
          await refetchSession()
        },
        login: loginMutation.mutateAsync,
        register: registerMutation.mutateAsync,
        logout: logoutMutation.mutateAsync,
        updateProfile: updateProfileMutation.mutateAsync,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
