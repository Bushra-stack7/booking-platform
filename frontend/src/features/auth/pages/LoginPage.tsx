import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarCheck2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/FormFields'
import { Alert, Card } from '../../../components/ui/Primitives'
import { extractApiError } from '../../../lib/axios'
import { useAuth } from '../hooks/useAuth'
import { loginSchema, type LoginInput } from '../schemas/authSchemas'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: true },
  })

  const onSubmit = async (values: LoginInput) => {
    setServerError(null)
    try {
      const user = await login(values)
      const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname
      if (from) {
        navigate(from, { replace: true })
        return
      }
      if (user.role === 'admin') navigate('/admin', { replace: true })
      else if (user.role === 'business_owner') navigate('/owner', { replace: true })
      else navigate('/client', { replace: true })
    } catch (err) {
      setServerError(extractApiError(err).message)
    }
  }

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md">
          <CalendarCheck2 className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Sign in to Reservly</h1>
        <p className="mt-1 text-sm text-slate-500">Manage your appointments and reservations</p>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {serverError && <Alert tone="rose" message={serverError} />}

          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password')}
          />

          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              {...register('remember')}
            />
            Keep me signed in
          </label>

          <Button type="submit" className="w-full" isLoading={isSubmitting}>
            Sign in
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-medium text-indigo-600 hover:text-indigo-700">
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  )
}
