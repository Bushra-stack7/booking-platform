import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/FormFields'
import { Alert, Badge, Card, PageHeader } from '../../../components/ui/Primitives'
import { useToast } from '../../../components/ui/useToast'
import { extractApiError } from '../../../lib/axios'
import { useAuth } from '../hooks/useAuth'
import {
  changePasswordSchema,
  updateProfileSchema,
  type ChangePasswordInput,
  type UpdateProfileInput,
} from '../schemas/authSchemas'

export function ProfilePage() {
  const { user, updateProfile } = useAuth()
  const { notify } = useToast()
  const [profileStatus, setProfileStatus] = useState<{ tone: 'emerald' | 'rose'; message: string } | null>(
    null,
  )
  const [pwStatus, setPwStatus] = useState<{ tone: 'emerald' | 'rose'; message: string } | null>(null)

  const formValues = useMemo(
    () => ({
      name: user?.name ?? '',
      phone: user?.phone ?? '',
    }),
    [user?.name, user?.phone],
  )

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors, isSubmitting: savingProfile },
  } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    values: formValues,
  })

  const {
    register: registerPw,
    handleSubmit: handlePwSubmit,
    reset: resetPw,
    formState: { errors: pwErrors, isSubmitting: savingPw },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      current_password: '',
      password: '',
      password_confirmation: '',
    },
  })

  const onSaveProfile = async (values: UpdateProfileInput) => {
    setProfileStatus(null)
    try {
      await updateProfile(values)
      setProfileStatus({ tone: 'emerald', message: 'Profile information updated.' })
      notify({ tone: 'success', title: 'Profile updated' })
    } catch (err) {
      setProfileStatus({ tone: 'rose', message: extractApiError(err).message })
    }
  }

  const onChangePassword = async (values: ChangePasswordInput) => {
    setPwStatus(null)
    try {
      await updateProfile(values)
      resetPw()
      setPwStatus({ tone: 'emerald', message: 'Password updated and other API tokens revoked.' })
      notify({ tone: 'success', title: 'Password updated' })
    } catch (err) {
      const parsed = extractApiError(err)
      const firstErr = parsed.errors ? Object.values(parsed.errors)[0]?.[0] : undefined
      setPwStatus({ tone: 'rose', message: firstErr ?? parsed.message })
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Profile & Security"
        subtitle="Manage your personal contact details and account password."
        actions={user ? <Badge tone="teal">{user.role.replace('_', ' ')}</Badge> : undefined}
      />

      <Card className="p-6">
        <h2 className="mb-4 text-base font-bold text-zinc-950">Personal Information</h2>
        <form onSubmit={handleProfileSubmit(onSaveProfile)} className="space-y-4">
          {profileStatus && <Alert tone={profileStatus.tone} message={profileStatus.message} />}
          <Input
            label="Email"
            value={user?.email ?? ''}
            disabled
            className="bg-zinc-50 text-zinc-500"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Full name" error={profileErrors.name?.message} {...registerProfile('name')} />
            <Input label="Phone" error={profileErrors.phone?.message} {...registerProfile('phone')} />
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="secondary" isLoading={savingProfile}>
              Save changes
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="mb-1 text-base font-bold text-zinc-950">Change Password</h2>
        <p className="mb-4 text-xs text-zinc-500">
          Updating your password requires your current password and revokes older API tokens.
        </p>
        <form onSubmit={handlePwSubmit(onChangePassword)} className="space-y-4">
          {pwStatus && <Alert tone={pwStatus.tone} message={pwStatus.message} />}
          <Input
            label="Current password"
            type="password"
            error={pwErrors.current_password?.message}
            {...registerPw('current_password')}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="New password"
              type="password"
              error={pwErrors.password?.message}
              {...registerPw('password')}
            />
            <Input
              label="Confirm new password"
              type="password"
              error={pwErrors.password_confirmation?.message}
              {...registerPw('password_confirmation')}
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="outline" isLoading={savingPw}>
              Update password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
