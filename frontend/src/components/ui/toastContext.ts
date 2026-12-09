import { createContext } from 'react'

export type ToastTone = 'success' | 'error' | 'info'

export interface ToastContextValue {
  notify: (toast: { tone?: ToastTone; title: string; description?: string }) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)
