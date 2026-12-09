import { QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ToastProvider } from '../components/ui/Toast'
import { AuthProvider } from '../features/auth/hooks/AuthProvider'
import { OwnerBusinessProvider } from '../features/businesses/hooks/useActiveOwnerBusiness'
import { queryClient } from '../lib/queryClient'

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <OwnerBusinessProvider>{children}</OwnerBusinessProvider>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  )
}
