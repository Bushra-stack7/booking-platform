import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/FormFields'
import { Alert, Card } from '../../../components/ui/Primitives'
import { useToast } from '../../../components/ui/useToast'
import { extractApiError } from '../../../lib/axios'
import { resetPasswordRequest } from '../api/authApi'
import { resetPasswordSchema, type ResetPasswordInput } from '../schemas/authSchemas'

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { notify } = useToast()
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      token: searchParams.get('token') ?? '',
      email: searchParams.get('email') ?? '',
      password: '',
      password_confirmation: '',
    },
  })

  const onSubmit = async (values: ResetPasswordInput) => {
    setErrorMsg(null)
    try {
      const res = await resetPasswordRequest(values)
      notify({ tone: 'success', title: 'Password updated', description: res.message })
      navigate('/login', { replace: true })
    } catch (err) {
      setErrorMsg(extractApiError(err).message)
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center py-8">
      <Card className="space-y-5 p-6">
        <div>
          <h1 className="text-xl font-bold text-zinc-950">Choose a new password</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Set a strong password with at least 8 characters and a number.
          </p>
        </div>

        {errorMsg && <Alert tone="rose" message={errorMsg} />}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Email address"
            type="email"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Reset token"
            error={errors.token?.message}
            {...register('token')}
          />
          <Input
            label="New password"
            type="password"
            error={errors.password?.message}
            {...register('password')}
          />
          <Input
            label="Confirm new password"
            type="password"
            error={errors.password_confirmation?.message}
            {...register('password_confirmation')}
          />
          <Button type="submit" variant="secondary" className="w-full" isLoading={isSubmitting}>
            Reset password
          </Button>
        </form>

        <p className="text-center text-xs text-zinc-500">
          Remembered your password?{' '}
          <Link to="/login" className="font-semibold text-teal-700 hover:underline">
            Return to sign in
          </Link>
        </p>
      </Card>
    </div>
  )
}
