import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/axios'
import type { WorkingHour } from '../../../types/models'

export const workingHourKeys = {
  byBusiness: (businessId: number) => ['owner', 'businesses', businessId, 'working-hours'] as const,
}

export function useOwnerWorkingHours(businessId: number | undefined) {
  return useQuery({
    queryKey: workingHourKeys.byBusiness(businessId ?? 0),
    queryFn: async () => {
      const res = await api.get<{ data: WorkingHour[] }>(
        `/api/v1/owner/businesses/${businessId}/working-hours`,
      )
      return res.data.data
    },
    enabled: Boolean(businessId),
  })
}

export function useUpsertWorkingHours(businessId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (hours: WorkingHour[]) => {
      const res = await api.put<{ data: WorkingHour[] }>(
        `/api/v1/owner/businesses/${businessId}/working-hours`,
        { hours },
      )
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: workingHourKeys.byBusiness(businessId) })
    },
  })
}
