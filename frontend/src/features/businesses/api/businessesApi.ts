import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/axios'
import type { ItemResponse, PaginatedResponse } from '../../../types/api'
import type { Business, Category } from '../../../types/models'
import type { BusinessFormInput } from '../schemas/businessSchemas'

export const businessKeys = {
  categories: ['categories', 'public'] as const,
  publicList: (filters: Record<string, string | number | undefined>) =>
    ['businesses', 'public', filters] as const,
  publicDetail: (slug: string) => ['businesses', 'public', slug] as const,
  ownerList: ['owner', 'businesses'] as const,
  ownerDetail: (id: number) => ['owner', 'businesses', id] as const,
}

export function usePublicCategories() {
  return useQuery({
    queryKey: businessKeys.categories,
    queryFn: async () => {
      const res = await api.get<{ data: Category[] }>('/api/v1/categories')
      return res.data.data
    },
    staleTime: 5 * 60_000,
  })
}

export function usePublicBusinesses(filters: {
  search?: string
  category?: string
  city?: string
  sort?: string
  page?: number
}) {
  return useQuery({
    queryKey: businessKeys.publicList(filters),
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<Business>>('/api/v1/businesses', {
        params: filters,
      })
      return res.data
    },
  })
}

export function usePublicBusiness(slug: string) {
  return useQuery({
    queryKey: businessKeys.publicDetail(slug),
    queryFn: async () => {
      const res = await api.get<ItemResponse<Business>>(`/api/v1/businesses/${slug}`)
      return res.data.data
    },
    enabled: Boolean(slug),
  })
}

export function useOwnerBusinesses(enabled = true) {
  return useQuery({
    queryKey: businessKeys.ownerList,
    queryFn: async () => {
      const res = await api.get<{ data: Business[] }>('/api/v1/owner/businesses')
      return res.data.data
    },
    enabled,
  })
}

export function useCreateBusiness() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: BusinessFormInput) => {
      const res = await api.post<ItemResponse<Business>>('/api/v1/owner/businesses', payload)
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: businessKeys.ownerList })
    },
  })
}

export function useUpdateBusiness(businessId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: Partial<BusinessFormInput>) => {
      const res = await api.put<ItemResponse<Business>>(
        `/api/v1/owner/businesses/${businessId}`,
        payload,
      )
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: businessKeys.ownerList })
      queryClient.invalidateQueries({ queryKey: businessKeys.ownerDetail(businessId) })
    },
  })
}
