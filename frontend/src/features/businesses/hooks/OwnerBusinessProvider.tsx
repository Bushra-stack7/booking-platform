import { useState, type ReactNode } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import { useOwnerBusinesses } from '../api/businessesApi'
import { OwnerBusinessContext } from './ownerBusinessContext'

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
