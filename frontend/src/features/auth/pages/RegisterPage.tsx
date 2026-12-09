import { zodResolver } from '@hookform/resolvers/zod'
import { Building2, UserRound } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/FormFields'
import { Alert, Card } from '../../../components/ui/Primitives'
import { extractApiError } from '../../../lib/axios'
import { useAuth } from '../hooks/useAuth'
import { registerSchema, type RegisterInput } from '../schemas/authSchemas'

export function RegisterPage() {
  const { register: registerUser } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      role: 'client',
      password: '',
      password_confirmation: '',
    },
  })

  const selectedRole = useWatch({ control, name: 'role' })

  const onSubmit = async (values: RegisterInput) => {
    setServerError(null)
    try {
      const user = await registerUser(values)
      navigate(user.role === 'business_owner' ? '/owner/business' : '/client', { replace: true })
    } catch (err) {
      const parsed = extractApiError(err)
      const firstFieldError = parsed.errors ? Object.values(parsed.errors)[0]?.[0] : undefined
      setServerError(firstFieldError ?? parsed.message)
    }
  }

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-lg flex-col justify-center py-8">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Create your account</h1>
        <p className="mt-1 text-sm text-zinc-500">Book local specialists or manage your own business</p>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {serverError && <Alert tone="rose" message={serverError} />}

          <div>
            <span className="mb-2 block text-xs font-semibold tracking-wide text-zinc-700">
              Account type
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setValue('role', 'client')}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-left text-sm transition ${
                  selectedRole === 'client'
                    ? 'border-teal-700 bg-teal-50/70 text-zinc-950 ring-1 ring-teal-700'
                    : 'border-zinc-200 hover:bg-zinc-50'
                }`}
              >
                <UserRound className="h-5 w-5 shrink-0 text-teal-700" />
                <div>
                  <div className="font-semibold">Client</div>
                  <div className="text-xs text-zinc-500">Book appointments</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setValue('role', 'business_owner')}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-left text-sm transition ${
                  selectedRole === 'business_owner'
                    ? 'border-teal-700 bg-teal-50/70 text-zinc-950 ring-1 ring-teal-700'
                    : 'border-zinc-200 hover:bg-zinc-50'
                }`}
              >
                <Building2 className="h-5 w-5 shrink-0 text-teal-700" />
                <div>
                  <div className="font-semibold">Business Owner</div>
                  <div className="text-xs text-zinc-500">Accept reservations</div>
                </div>
              </button>
            </div>
          </div>

          <Input
            label="Full name"
            placeholder="Alex Morgan"
            error={errors.name?.message}
            {...register('name')}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Email address"
              type="email"
              placeholder="alex@example.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Phone (optional)"
              placeholder="+1 555 234 5678"
              error={errors.phone?.message}
              {...register('phone')}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Password"
              type="password"
              placeholder="Min 8 chars + number"
              error={errors.password?.message}
              {...register('password')}
            />
            <Input
              label="Confirm password"
              type="password"
              placeholder="Repeat password"
              error={errors.password_confirmation?.message}
              {...register('password_confirmation')}
            />
          </div>

          <Button type="submit" variant="secondary" className="w-full" isLoading={isSubmitting}>
            Create account
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-zinc-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-teal-700 hover:text-teal-800">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  )
}
