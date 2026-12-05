import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/axios'
import type { ItemResponse, PaginatedResponse } from '../../../types/api'
import type { Appointment, AvailableSlot } from '../../../types/models'

export const bookingKeys = {
  availability: (slug: string, serviceId: number, date: string) =>
    ['availability', slug, serviceId, date] as const,
  clientList: (params: Record<string, string | number | undefined>) =>
    ['appointments', 'client', params] as const,
  detail: (id: number) => ['appointments', 'detail', id] as const,
}

export function useAvailability(slug: string, serviceId: number | null, date: string) {
  return useQuery({
    queryKey: bookingKeys.availability(slug, serviceId ?? 0, date),
    queryFn: async () => {
      const res = await api.get<{
        data: {
          date: string
          timezone: string
          duration_minutes: number
          slots: AvailableSlot[]
        }
      }>(`/api/v1/businesses/${slug}/availability`, {
        params: { service_id: serviceId, date },
      })
      return res.data.data
    },
    enabled: Boolean(slug && serviceId && date),
  })
}

export function useClientAppointments(params: { timeframe?: string; status?: string; page?: number }) {
  return useQuery({
    queryKey: bookingKeys.clientList(params),
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<Appointment>>('/api/v1/appointments', {
        params,
      })
      return res.data
    },
  })
}

export function useCreateAppointment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: {
      business_id: number
      service_id: number
      starts_at: string
      client_notes?: string
    }) => {
      const res = await api.post<ItemResponse<Appointment>>('/api/v1/appointments', payload)
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] })
      queryClient.invalidateQueries({ queryKey: ['availability'] })
    },
  })
}

export function useCancelClientAppointment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ appointmentId, reason }: { appointmentId: number; reason?: string }) => {
      const res = await api.post<ItemResponse<Appointment>>(
        `/api/v1/appointments/${appointmentId}/cancel`,
        { reason },
      )
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] })
      queryClient.invalidateQueries({ queryKey: ['availability'] })
    },
  })
}
