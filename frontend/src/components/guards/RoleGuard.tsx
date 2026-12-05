import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../features/auth/hooks/useAuth'
import type { UserRole } from '../../types/models'

export function RoleGuard({ allowed }: { allowed: UserRole[] }) {
  const { user } = useAuth()

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (!allowed.includes(user.role)) {
    const fallback =
      user.role === 'admin'
        ? '/admin'
        : user.role === 'business_owner'
          ? '/owner'
          : '/client'
    return <Navigate to={fallback} replace />
  }

  return <Outlet />
}
