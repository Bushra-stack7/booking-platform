import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Alert, Card, Spinner } from '../../components/ui/Primitives'
import { useAuth } from '../../features/auth/hooks/useAuth'

export function ProtectedRoute() {
  const { user, isLoading, sessionError, retrySession } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <Spinner label="Checking your session..." />
  }

  if (sessionError) {
    return (
      <Card className="mx-auto max-w-lg space-y-4 p-6">
        <Alert tone="rose" message={`Unable to verify your session: ${sessionError}`} />
        <Button onClick={() => void retrySession()}>Retry</Button>
      </Card>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <Outlet />
}
