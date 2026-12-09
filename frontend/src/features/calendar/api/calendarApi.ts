import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/axios'
import type { ItemResponse, PaginatedResponse } from '../../../types/api'
import type { Appointment, TimeOff } from '../../../types/models'

export const calendarKeys = {
  appointments: (businessId: number, params: Record<string, string | number | undefined>) =>
    ['owner', 'businesses', businessId, 'appointments', params] as const,
  timeOffs: (businessId: number, params: Record<string, string | undefined>) =>
    ['owner', 'businesses', businessId, 'time-offs', params] as const,
}

export function useOwnerAppointments(
  businessId: number | undefined,
  params: { from?: string; to?: string; status?: string; reschedule_status?: string; search?: string; page?: number; per_page?: number },
) {
  return useQuery({
    queryKey: calendarKeys.appointments(businessId ?? 0, params),
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<Appointment>>(
        `/api/v1/owner/businesses/${businessId}/appointments`,
        { params },
      )
      return res.data.data
    },
    enabled: Boolean(businessId),
  })
}

export function useOwnerBookingsPaginated(
  businessId: number | undefined,
  params: { from?: string; to?: string; status?: string; reschedule_status?: string; search?: string; page?: number; per_page?: number },
) {
  return useQuery({
    queryKey: calendarKeys.appointments(businessId ?? 0, params),
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<Appointment>>(
        `/api/v1/owner/businesses/${businessId}/appointments`,
        { params },
      )
      return res.data
    },
    enabled: Boolean(businessId),
  })
}

export function useOwnerTimeOffs(
  businessId: number | undefined,
  params: { from?: string; to?: string },
) {
  return useQuery({
    queryKey: calendarKeys.timeOffs(businessId ?? 0, params),
    queryFn: async () => {
      const res = await api.get<{ data: TimeOff[] }>(
        `/api/v1/owner/businesses/${businessId}/time-offs`,
        { params },
      )
      return res.data.data
    },
    enabled: Boolean(businessId),
  })
}

export function useTransitionOwnerAppointment(businessId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      appointmentId,
      action,
      reason,
    }: {
      appointmentId: number
      action: 'confirm' | 'complete' | 'no-show' | 'cancel'
      reason?: string
    }) => {
      const res = await api.post<ItemResponse<Appointment>>(
        `/api/v1/owner/businesses/${businessId}/appointments/${appointmentId}/${action}`,
        reason ? { reason } : {},
      )
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner', 'businesses', businessId] })
      queryClient.invalidateQueries({ queryKey: ['availability'] })
    },
  })
}

export function useApproveReschedule(businessId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ appointmentId, note }: { appointmentId: number; note?: string }) => {
      const res = await api.post<ItemResponse<Appointment>>(
        `/api/v1/owner/businesses/${businessId}/appointments/${appointmentId}/reschedule/approve`,
        note ? { note } : {},
      )
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner', 'businesses', businessId] })
      queryClient.invalidateQueries({ queryKey: ['availability'] })
    },
  })
}

export function useRejectReschedule(businessId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ appointmentId, note }: { appointmentId: number; note?: string }) => {
      const res = await api.post<ItemResponse<Appointment>>(
        `/api/v1/owner/businesses/${businessId}/appointments/${appointmentId}/reschedule/reject`,
        note ? { note } : {},
      )
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner', 'businesses', businessId] })
    },
  })
}

export function useUpdateOwnerAppointmentNotes(businessId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      appointmentId,
      internal_notes,
    }: {
      appointmentId: number
      internal_notes: string
    }) => {
      const res = await api.patch<ItemResponse<Appointment>>(
        `/api/v1/owner/businesses/${businessId}/appointments/${appointmentId}/notes`,
        { internal_notes },
      )
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner', 'businesses', businessId] })
    },
  })
}

export function useCreateTimeOff(businessId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: { starts_at: string; ends_at: string; reason?: string }) => {
      const res = await api.post<ItemResponse<TimeOff>>(
        `/api/v1/owner/businesses/${businessId}/time-offs`,
        payload,
      )
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner', 'businesses', businessId, 'time-offs'] })
      queryClient.invalidateQueries({ queryKey: ['availability'] })
    },
  })
}

export function useDeleteTimeOff(businessId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (timeOffId: number) => {
      await api.delete(`/api/v1/owner/businesses/${businessId}/time-offs/${timeOffId}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner', 'businesses', businessId, 'time-offs'] })
      queryClient.invalidateQueries({ queryKey: ['availability'] })
    },
  })
}
