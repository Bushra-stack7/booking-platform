import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { Input, Select, Textarea } from '../../../components/ui/FormFields'
import { Alert, Badge, Card, PageHeader, Spinner } from '../../../components/ui/Primitives'
import { useToast } from '../../../components/ui/useToast'
import { extractApiError } from '../../../lib/axios'
import { COMMON_TIMEZONES } from '../../../lib/date'
import { useCreateBusiness, usePublicCategories, useUpdateBusiness } from '../api/businessesApi'
import { useActiveOwnerBusiness } from '../hooks/useActiveOwnerBusiness'
import { businessSchema, type BusinessFormInput } from '../schemas/businessSchemas'

export function OwnerBusinessProfilePage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { notify } = useToast()
  const isCreateMode = searchParams.get('new') === '1'

  const { activeBusiness, isLoading, setSelectedBusinessId } = useActiveOwnerBusiness()
  const { data: categories = [] } = usePublicCategories()
  const createBusiness = useCreateBusiness()
  const editingBusiness = isCreateMode ? undefined : activeBusiness
  const updateBusiness = useUpdateBusiness(editingBusiness?.id ?? 0)
  const [feedback, setFeedback] = useState<{ tone: 'emerald' | 'rose'; message: string } | null>(null)

  const defaultCategory = categories[0]

  const formValues = useMemo<BusinessFormInput>(
    () =>
      editingBusiness
        ? {
            name: editingBusiness.name,
            description: editingBusiness.description ?? '',
            category_id: editingBusiness.category_id ?? defaultCategory?.id ?? null,
            category: editingBusiness.category,
            phone: editingBusiness.phone,
            email: editingBusiness.email,
            address: editingBusiness.address,
            city: editingBusiness.city,
            timezone: editingBusiness.timezone,
            auto_confirm_bookings: editingBusiness.auto_confirm_bookings,
            slot_interval_minutes: editingBusiness.slot_interval_minutes,
            booking_lead_time_minutes: editingBusiness.booking_lead_time_minutes,
            max_advance_booking_days: editingBusiness.max_advance_booking_days,
          }
        : {
            name: '',
            description: '',
            category_id: defaultCategory?.id ?? null,
            category: defaultCategory?.name ?? 'Hair Salons',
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
    [editingBusiness, defaultCategory?.id, defaultCategory?.name],
  )

  const {
    register,
    setValue,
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
      if (editingBusiness) {
        await updateBusiness.mutateAsync(values)
        setFeedback({ tone: 'emerald', message: 'Business profile saved.' })
        notify({ tone: 'success', title: 'Business profile updated' })
      } else {
        const created = await createBusiness.mutateAsync(values)
        setSelectedBusinessId(created.id)
        notify({
          tone: 'success',
          title: 'Business created',
          description: 'Awaiting administrator approval before public listing.',
        })
        navigate('/owner/business', { replace: true })
      }
    } catch (err) {
      setFeedback({ tone: 'rose', message: extractApiError(err).message })
    }
  }

  const timezones = COMMON_TIMEZONES.includes(formValues.timezone as (typeof COMMON_TIMEZONES)[number])
    ? COMMON_TIMEZONES
    : ([formValues.timezone, ...COMMON_TIMEZONES] as const)

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={editingBusiness ? 'Business Profile & Rules' : 'Create Business Profile'}
        subtitle="Configure public details, business timezone, and appointment scheduling rules."
        actions={
          editingBusiness ? (
            <Badge
              tone={
                editingBusiness.status === 'approved'
                  ? 'emerald'
                  : editingBusiness.status === 'pending'
                    ? 'amber'
                    : 'rose'
              }
            >
              Status: {editingBusiness.status}
            </Badge>
          ) : undefined
        }
      />

      <Card className="p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {feedback && <Alert tone={feedback.tone} message={feedback.message} />}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Business Name" error={errors.name?.message} {...register('name')} />

            <Select
              label="Category"
              error={errors.category?.message || errors.category_id?.message}
              value={editingBusiness?.category_id ?? formValues.category_id ?? ''}
              onChange={(e) => {
                const id = Number(e.target.value)
                const matched = categories.find((c) => c.id === id)
                setValue('category_id', id || null, { shouldValidate: true })
                if (matched) {
                  setValue('category', matched.name, { shouldValidate: true })
                }
              }}
            >
              {categories.length === 0 ? (
                <option value="">{formValues.category}</option>
              ) : (
                categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))
              )}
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
            <Input
              label="Contact Email"
              type="email"
              error={errors.email?.message}
              {...register('email')}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Street Address" error={errors.address?.message} {...register('address')} />
            <Input label="City" error={errors.city?.message} {...register('city')} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Business Timezone" error={errors.timezone?.message} {...register('timezone')}>
              {timezones.map((tz) => (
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

          <label className="flex items-center gap-2.5 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-sm text-zinc-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-zinc-300 text-teal-700 focus:ring-teal-700"
              {...register('auto_confirm_bookings')}
            />
            Automatically confirm new bookings without manual review
          </label>

          <div className="flex justify-end gap-2">
            {isCreateMode && activeBusiness && (
              <Button type="button" variant="outline" onClick={() => navigate('/owner/business')}>
                Cancel
              </Button>
            )}
            <Button type="submit" variant="secondary" isLoading={isSubmitting}>
              {editingBusiness ? 'Save Changes' : 'Create Business'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
