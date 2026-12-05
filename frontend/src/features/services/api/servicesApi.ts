import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/axios'
import type { ItemResponse } from '../../../types/api'
import type { Service } from '../../../types/models'

export interface ServicePayload {
  name: string
  description?: string
  duration_minutes: number
  price_cents: number
  currency: string
  is_active: boolean
}

export const serviceKeys = {
  byBusiness: (businessId: number) => ['owner', 'businesses', businessId, 'services'] as const,
}

export function useOwnerServices(businessId: number | undefined) {
  return useQuery({
    queryKey: serviceKeys.byBusiness(businessId ?? 0),
    queryFn: async () => {
      const res = await api.get<{ data: Service[] }>(
        `/api/v1/owner/businesses/${businessId}/services`,
      )
      return res.data.data
    },
    enabled: Boolean(businessId),
  })
}

export function useCreateService(businessId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: ServicePayload) => {
      const res = await api.post<ItemResponse<Service>>(
        `/api/v1/owner/businesses/${businessId}/services`,
        payload,
      )
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.byBusiness(businessId) })
    },
  })
}

export function useUpdateService(businessId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ serviceId, payload }: { serviceId: number; payload: Partial<ServicePayload> }) => {
      const res = await api.put<ItemResponse<Service>>(
        `/api/v1/owner/businesses/${businessId}/services/${serviceId}`,
        payload,
      )
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.byBusiness(businessId) })
    },
  })
}

export function useDeleteService(businessId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (serviceId: number) => {
      await api.delete(`/api/v1/owner/businesses/${businessId}/services/${serviceId}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.byBusiness(businessId) })
    },
  })
}
