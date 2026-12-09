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

const DEMO_ACCOUNTS = [
  { label: 'Client', email: 'client@reservly.test' },
  { label: 'Business Owner', email: 'owner@reservly.test' },
  { label: 'Administrator', email: 'admin@reservly.test' },
]

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    setValue,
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
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center py-8">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-950 text-white shadow-xs">
          <CalendarCheck2 className="h-5 w-5" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Sign in to Reservly</h1>
        <p className="mt-1 text-sm text-zinc-500">Access your appointments and workspace</p>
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

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="block text-xs font-semibold tracking-wide text-zinc-700">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-teal-700 hover:text-teal-800"
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 transition focus:outline-none focus:ring-2 ${
                errors.password
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100'
                  : 'border-zinc-200 focus:border-teal-700 focus:ring-teal-700/15'
              }`}
              {...register('password')}
            />
            {errors.password?.message && (
              <p className="text-xs font-medium text-rose-600">{errors.password.message}</p>
            )}
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-zinc-600">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-zinc-300 text-teal-700 focus:ring-teal-700"
              {...register('remember')}
            />
            Keep me signed in on this device
          </label>

          <Button type="submit" variant="secondary" className="w-full" isLoading={isSubmitting}>
            Sign in
          </Button>
        </form>

        <div className="mt-5 border-t border-zinc-100 pt-4">
          <p className="mb-2 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
            Quick-fill Seeded Demo Email
          </p>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_ACCOUNTS.map((acct) => (
              <button
                key={acct.email}
                type="button"
                onClick={() => setValue('email', acct.email, { shouldValidate: true })}
                className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:border-teal-700 hover:text-teal-800"
              >
                {acct.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-5 text-center text-sm text-zinc-600">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-teal-700 hover:text-teal-800">
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  )
}
