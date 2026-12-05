import { useState } from 'react'
import { useOwnerBusinesses } from '../../businesses/api/businessesApi'
import type { Business } from '../../../types/models'

export function useActiveOwnerBusiness(): {
  businesses: Business[]
  activeBusiness: Business | undefined
  selectedBusinessId: number | null
  setSelectedBusinessId: (id: number) => void
  isLoading: boolean
} {
  const { data: businesses = [], isLoading } = useOwnerBusinesses()
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const activeBusiness =
    businesses.find((b) => b.id === selectedId) ?? businesses[0] ?? undefined

  return {
    businesses,
    activeBusiness,
    selectedBusinessId: activeBusiness?.id ?? null,
    setSelectedBusinessId: setSelectedId,
    isLoading,
  }
}
