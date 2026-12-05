import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { Button } from '../../../components/ui/Button'
import { Input, Select, Textarea } from '../../../components/ui/FormFields'
import { Alert, Badge, Card, Spinner } from '../../../components/ui/Primitives'
import { extractApiError } from '../../../lib/axios'
import { useCreateBusiness, useUpdateBusiness } from '../api/businessesApi'
import { useActiveOwnerBusiness } from '../hooks/useActiveOwnerBusiness'
import { businessSchema, type BusinessFormInput } from '../schemas/businessSchemas'

const TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Asia/Tokyo',
]

export function OwnerBusinessProfilePage() {
  const { activeBusiness, isLoading } = useActiveOwnerBusiness()
  const createBusiness = useCreateBusiness()
  const updateBusiness = useUpdateBusiness(activeBusiness?.id ?? 0)
  const [feedback, setFeedback] = useState<{ tone: 'emerald' | 'rose'; message: string } | null>(null)

  const formValues = useMemo<BusinessFormInput>(
    () =>
      activeBusiness
        ? {
            name: activeBusiness.name,
            description: activeBusiness.description ?? '',
            category: activeBusiness.category,
            phone: activeBusiness.phone,
            email: activeBusiness.email,
            address: activeBusiness.address,
            city: activeBusiness.city,
            timezone: activeBusiness.timezone,
            auto_confirm_bookings: activeBusiness.auto_confirm_bookings,
            slot_interval_minutes: activeBusiness.slot_interval_minutes,
            booking_lead_time_minutes: activeBusiness.booking_lead_time_minutes,
            max_advance_booking_days: activeBusiness.max_advance_booking_days,
          }
        : {
            name: '',
            description: '',
            category: 'Salon & Spa',
            phone: '',
            email: '',
            address: '',
            city: '',
            timezone: 'America/New_York',
            auto_confirm_bookings: false,
            slot_interval_minutes: 15,
            booking_lead_time_minutes: 60,
            max_advance_booking_days: 60,
          },
    [activeBusiness],
  )

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BusinessFormInput>({
    resolver: zodResolver(businessSchema) as Resolver<BusinessFormInput>,
    values: formValues,
  })

  if (isLoading) return <Spinner label="Loading your business profile..." />

  const onSubmit = async (values: BusinessFormInput) => {
    setFeedback(null)
    try {
      if (activeBusiness) {
        await updateBusiness.mutateAsync(values)
        setFeedback({ tone: 'emerald', message: 'Business profile saved.' })
      } else {
        await createBusiness.mutateAsync(values)
        setFeedback({
          tone: 'emerald',
          message: 'Business created! It is pending administrator approval before appearing publicly.',
        })
      }
    } catch (err) {
      setFeedback({ tone: 'rose', message: extractApiError(err).message })
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {activeBusiness ? 'Business Profile & Booking Rules' : 'Create Your Business Profile'}
          </h1>
          <p className="text-sm text-slate-500">
            Configure your public listing details, timezone, and reservation constraints.
          </p>
        </div>
        {activeBusiness && (
          <Badge
            tone={
              activeBusiness.status === 'approved'
                ? 'emerald'
                : activeBusiness.status === 'pending'
                  ? 'amber'
                  : 'rose'
            }
          >
            Status: {activeBusiness.status}
          </Badge>
        )}
      </div>

      <Card className="p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {feedback && <Alert tone={feedback.tone} message={feedback.message} />}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Business Name" error={errors.name?.message} {...register('name')} />
            <Select label="Category" error={errors.category?.message} {...register('category')}>
              <option value="Salon & Spa">Salon & Spa</option>
              <option value="Dental & Medical">Dental & Medical</option>
              <option value="Fitness & Coaching">Fitness & Coaching</option>
              <option value="Consulting">Consulting</option>
              <option value="Auto Care">Auto Care</option>
            </Select>
          </div>

          <Textarea
            label="Description"
            rows={3}
            error={errors.description?.message}
            {...register('description')}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Contact Phone" error={errors.phone?.message} {...register('phone')} />
            <Input label="Contact Email" type="email" error={errors.email?.message} {...register('email')} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Street Address" error={errors.address?.message} {...register('address')} />
            <Input label="City" error={errors.city?.message} {...register('city')} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Business Timezone" error={errors.timezone?.message} {...register('timezone')}>
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </Select>
            <Select
              label="Slot Interval (minutes)"
              error={errors.slot_interval_minutes?.message}
              {...register('slot_interval_minutes')}
            >
              {[5, 10, 15, 20, 30, 60].map((val) => (
                <option key={val} value={val}>
                  Every {val} minutes
                </option>
              ))}
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Minimum Lead Time (minutes)"
              type="number"
              error={errors.booking_lead_time_minutes?.message}
              {...register('booking_lead_time_minutes')}
            />
            <Input
              label="Max Advance Booking (days)"
              type="number"
              error={errors.max_advance_booking_days?.message}
              {...register('max_advance_booking_days')}
            />
          </div>

          <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              {...register('auto_confirm_bookings')}
            />
            Automatically confirm new bookings without manual review
          </label>

          <div className="flex justify-end">
            <Button type="submit" isLoading={isSubmitting}>
              {activeBusiness ? 'Save Changes' : 'Create Business'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
