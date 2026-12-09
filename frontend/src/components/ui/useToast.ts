import { useContext } from 'react'
import { ToastContext } from './toastContext'
import type { ToastContextValue } from './toastContext'

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    return {
      notify: () => {},
    }
  }
  return ctx
}
