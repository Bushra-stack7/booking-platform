import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/axios'
import type { ItemResponse, PaginatedResponse } from '../../../types/api'
import type {
  AdminDashboardStats,
  Appointment,
  Business,
  BusinessStatus,
  Category,
  User,
} from '../../../types/models'

export const adminKeys = {
  dashboard: ['admin', 'dashboard'] as const,
  categories: ['admin', 'categories'] as const,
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

export function useAdminCategories() {
  return useQuery({
    queryKey: adminKeys.categories,
    queryFn: async () => {
      const res = await api.get<{ data: Category[] }>('/api/v1/admin/categories')
      return res.data.data
    },
  })
}

export interface CategoryPayload {
  name: string
  description?: string
  icon?: string
  is_active: boolean
  sort_order: number
}

export function useCreateAdminCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: CategoryPayload) => {
      const res = await api.post<ItemResponse<Category>>('/api/v1/admin/categories', payload)
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.categories })
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      queryClient.invalidateQueries({ queryKey: adminKeys.dashboard })
    },
  })
}

export function useUpdateAdminCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ categoryId, payload }: { categoryId: number; payload: Partial<CategoryPayload> }) => {
      const res = await api.put<ItemResponse<Category>>(
        `/api/v1/admin/categories/${categoryId}`,
        payload,
      )
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.categories })
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'businesses'] })
      queryClient.invalidateQueries({ queryKey: ['businesses', 'public'] })
    },
  })
}

export function useDeleteAdminCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (categoryId: number) => {
      await api.delete(`/api/v1/admin/categories/${categoryId}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.categories })
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      queryClient.invalidateQueries({ queryKey: adminKeys.dashboard })
    },
  })
}

export function useAdminAppointments(params: {
  status?: string
  from?: string
  to?: string
  search?: string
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

export function useCancelAdminAppointment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ appointmentId, reason }: { appointmentId: number; reason?: string }) => {
      const res = await api.post<ItemResponse<Appointment>>(
        `/api/v1/admin/appointments/${appointmentId}/cancel`,
        reason ? { reason } : {},
      )
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] })
      queryClient.invalidateQueries({ queryKey: ['availability'] })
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
    mutationFn: async ({
      businessId,
      status,
      moderation_reason,
    }: {
      businessId: number
      status: BusinessStatus
      moderation_reason?: string
    }) => {
      const res = await api.patch<ItemResponse<Business>>(
        `/api/v1/admin/businesses/${businessId}/status`,
        { status, moderation_reason },
      )
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] })
      queryClient.invalidateQueries({ queryKey: ['businesses', 'public'] })
      queryClient.invalidateQueries({ queryKey: ['categories'] })
    },
  })
}

export function useAdminUsers(params: {
  role?: string
  is_active?: string
  search?: string
  page?: number
}) {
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
