import { createContext } from 'react'
import type { Business } from '../../../types/models'

export interface OwnerBusinessContextValue {
  businesses: Business[]
  activeBusiness: Business | undefined
  selectedBusinessId: number | null
  setSelectedBusinessId: (id: number) => void
  isLoading: boolean
}

export const OwnerBusinessContext = createContext<OwnerBusinessContextValue | null>(null)
