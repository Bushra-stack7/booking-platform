import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/axios'
import type { ItemResponse, PaginatedResponse } from '../../../types/api'
import type {
  AdminDashboardStats,
  Appointment,
  Business,
  BusinessStatus,
  User,
} from '../../../types/models'

export const adminKeys = {
  dashboard: ['admin', 'dashboard'] as const,
  businesses: (params: Record<string, string | number | undefined>) =>
    ['admin', 'businesses', params] as const,
  users: (params: Record<string, string | number | undefined>) =>
    ['admin', 'users', params] as const,
  appointments: (params: Record<string, string | number | undefined>) =>
    ['admin', 'appointments', params] as const,
}

export function useAdminDashboard() {
  return useQuery({
    queryKey: adminKeys.dashboard,
    queryFn: async () => {
      const res = await api.get<ItemResponse<AdminDashboardStats>>('/api/v1/admin/dashboard')
      return res.data.data
    },
  })
}

export function useAdminAppointments(params: {
  status?: string
  from?: string
  to?: string
  page?: number
}) {
  return useQuery({
    queryKey: adminKeys.appointments(params),
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<Appointment>>('/api/v1/admin/appointments', {
        params,
      })
      return res.data
    },
  })
}

export function useAdminBusinesses(params: { status?: string; search?: string; page?: number }) {
  return useQuery({
    queryKey: adminKeys.businesses(params),
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<Business>>('/api/v1/admin/businesses', { params })
      return res.data
    },
  })
}

export function useUpdateAdminBusinessStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ businessId, status }: { businessId: number; status: BusinessStatus }) => {
      const res = await api.patch<ItemResponse<Business>>(
        `/api/v1/admin/businesses/${businessId}/status`,
        { status },
      )
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] })
      queryClient.invalidateQueries({ queryKey: ['businesses', 'public'] })
    },
  })
}

export function useAdminUsers(params: { role?: string; search?: string; page?: number }) {
  return useQuery({
    queryKey: adminKeys.users(params),
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<User>>('/api/v1/admin/users', { params })
      return res.data
    },
  })
}

export function useUpdateAdminUserStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ userId, is_active }: { userId: number; is_active: boolean }) => {
      const res = await api.patch<ItemResponse<User>>(
        `/api/v1/admin/users/${userId}/status`,
        { is_active },
      )
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] })
    },
  })
}
