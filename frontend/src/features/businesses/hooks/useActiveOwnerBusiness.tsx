import { createContext, useContext, useState, type ReactNode } from 'react'
import type { Business } from '../../../types/models'
import { useAuth } from '../../auth/hooks/useAuth'
import { useOwnerBusinesses } from '../api/businessesApi'

interface OwnerBusinessContextValue {
  businesses: Business[]
  activeBusiness: Business | undefined
  selectedBusinessId: number | null
  setSelectedBusinessId: (id: number) => void
  isLoading: boolean
}

const OwnerBusinessContext = createContext<OwnerBusinessContextValue | null>(null)

const STORAGE_KEY = 'reservly.activeOwnerBusinessId'

export function OwnerBusinessProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const isOwner = user?.role === 'business_owner'
  const { data: businesses = [], isLoading } = useOwnerBusinesses(isOwner)

  const [selectedId, setSelectedId] = useState<number | null>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      return saved ? Number(saved) : null
    } catch {
      return null
    }
  })

  const setSelectedBusinessId = (id: number) => {
    setSelectedId(id)
    try {
      window.localStorage.setItem(STORAGE_KEY, String(id))
    } catch {
      // ignore storage failures
    }
  }

  const activeBusiness =
    businesses.find((b) => b.id === selectedId) ?? businesses[0] ?? undefined

  return (
    <OwnerBusinessContext.Provider
      value={{
        businesses,
        activeBusiness,
        selectedBusinessId: activeBusiness?.id ?? null,
        setSelectedBusinessId,
        isLoading: isOwner ? isLoading : false,
      }}
    >
      {children}
    </OwnerBusinessContext.Provider>
  )
}

export function useActiveOwnerBusiness(): OwnerBusinessContextValue {
  const ctx = useContext(OwnerBusinessContext)
  if (!ctx) {
    throw new Error('useActiveOwnerBusiness must be used within OwnerBusinessProvider')
  }
  return ctx
}
