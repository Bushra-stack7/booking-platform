import { useContext } from 'react'
import {
  OwnerBusinessContext,
  type OwnerBusinessContextValue,
} from './ownerBusinessContext'

export function useActiveOwnerBusiness(): OwnerBusinessContextValue {
  const ctx = useContext(OwnerBusinessContext)
  if (!ctx) {
    throw new Error('useActiveOwnerBusiness must be used within OwnerBusinessProvider')
  }
  return ctx
}
