import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/FormFields'
import { Alert, Card } from '../../../components/ui/Primitives'
import { extractApiError } from '../../../lib/axios'
import { forgotPasswordRequest } from '../api/authApi'
import { forgotPasswordSchema, type ForgotPasswordInput } from '../schemas/authSchemas'

export function ForgotPasswordPage() {
  const [sentMessage, setSentMessage] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  const onSubmit = async (values: ForgotPasswordInput) => {
    setErrorMsg(null)
    setSentMessage(null)
    try {
      const res = await forgotPasswordRequest(values)
      setSentMessage(res.message)
    } catch (err) {
      setErrorMsg(extractApiError(err).message)
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center py-8">
      <Card className="space-y-5 p-6">
        <div>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to sign in
          </Link>
          <h1 className="mt-3 text-xl font-bold text-zinc-950">Reset your password</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Enter your account email and we will send a password reset link.
          </p>
        </div>

        {errorMsg && <Alert tone="rose" message={errorMsg} />}
        {sentMessage && (
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <p>{sentMessage}</p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Email address"
            type="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Button type="submit" variant="secondary" className="w-full" isLoading={isSubmitting}>
            Send reset link
          </Button>
        </form>
      </Card>
    </div>
  )
}
