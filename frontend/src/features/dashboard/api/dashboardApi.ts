import { useQuery } from '@tanstack/react-query'
import { api } from '../../../lib/axios'
import type { ItemResponse } from '../../../types/api'
import type { OwnerDashboardStats } from '../../../types/models'

export function useOwnerDashboardStats(businessId: number | undefined) {
  return useQuery({
    queryKey: ['owner', 'businesses', businessId, 'dashboard'] as const,
    queryFn: async () => {
      const res = await api.get<ItemResponse<OwnerDashboardStats>>(
        `/api/v1/owner/businesses/${businessId}/dashboard`,
      )
      return res.data.data
    },
    enabled: Boolean(businessId),
  })
}
