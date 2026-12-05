import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/FormFields'
import { Alert, Badge, Card } from '../../../components/ui/Primitives'
import { extractApiError } from '../../../lib/axios'
import { useAuth } from '../hooks/useAuth'
import { updateProfileSchema, type UpdateProfileInput } from '../schemas/authSchemas'

export function ProfilePage() {
  const { user, updateProfile } = useAuth()
  const [status, setStatus] = useState<{ tone: 'emerald' | 'rose'; message: string } | null>(null)

  const formValues = useMemo(
    () => ({
      name: user?.name ?? '',
      phone: user?.phone ?? '',
    }),
    [user?.name, user?.phone],
  )

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    values: formValues,
  })

  const onSubmit = async (values: UpdateProfileInput) => {
    setStatus(null)
    try {
      await updateProfile(values)
      setStatus({ tone: 'emerald', message: 'Profile updated successfully.' })
    } catch (err) {
      setStatus({ tone: 'rose', message: extractApiError(err).message })
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Account Settings</h1>
          <p className="text-sm text-slate-500">Manage your personal contact information</p>
        </div>
        {user && <Badge tone="indigo">{user.role.replace('_', ' ')}</Badge>}
      </div>

      <Card className="p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {status && <Alert tone={status.tone} message={status.message} />}
          <Input label="Email" value={user?.email ?? ''} disabled className="bg-slate-50 text-slate-500" />
          <Input label="Full name" error={errors.name?.message} {...register('name')} />
          <Input label="Phone" error={errors.phone?.message} {...register('phone')} />
          <div className="flex justify-end">
            <Button type="submit" isLoading={isSubmitting}>
              Save changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
