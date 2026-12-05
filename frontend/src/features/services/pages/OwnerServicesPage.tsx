import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { Button } from '../../../components/ui/Button'
import { Dialog } from '../../../components/ui/Dialog'
import { Input, Textarea } from '../../../components/ui/FormFields'
import { Alert, Badge, Card, Spinner } from '../../../components/ui/Primitives'
import { extractApiError } from '../../../lib/axios'
import { formatMoney } from '../../../lib/date'
import type { Service } from '../../../types/models'
import { useActiveOwnerBusiness } from '../../businesses/hooks/useActiveOwnerBusiness'
import { serviceSchema, type ServiceFormInput } from '../../businesses/schemas/businessSchemas'
import {
  useCreateService,
  useDeleteService,
  useOwnerServices,
  useUpdateService,
} from '../api/servicesApi'

export function OwnerServicesPage() {
  const { activeBusiness, isLoading: loadingBiz } = useActiveOwnerBusiness()
  const businessId = activeBusiness?.id ?? 0
  const { data: services = [], isLoading: loadingServices } = useOwnerServices(activeBusiness?.id)
  const createService = useCreateService(businessId)
  const updateService = useUpdateService(businessId)
  const deleteService = useDeleteService(businessId)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Service | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ServiceFormInput>({
    resolver: zodResolver(serviceSchema) as Resolver<ServiceFormInput>,
  })

  if (loadingBiz) return <Spinner label="Loading business..." />
  if (!activeBusiness) {
    return (
      <Alert
        tone="amber"
        message="Please create your business profile first before adding services."
      />
    )
  }

  const openCreate = () => {
    setEditing(null)
    setFormError(null)
    reset({
      name: '',
      description: '',
      duration_minutes: 30,
      price_dollars: 50,
      currency: 'USD',
      is_active: true,
    })
    setModalOpen(true)
  }

  const openEdit = (svc: Service) => {
    setEditing(svc)
    setFormError(null)
    reset({
      name: svc.name,
      description: svc.description ?? '',
      duration_minutes: svc.duration_minutes,
      price_dollars: svc.price_cents / 100,
      currency: svc.currency,
      is_active: svc.is_active,
    })
    setModalOpen(true)
  }

  const onSubmit = async (values: ServiceFormInput) => {
    setFormError(null)
    const payload = {
      name: values.name,
      description: values.description || undefined,
      duration_minutes: values.duration_minutes,
      price_cents: Math.round(values.price_dollars * 100),
      currency: values.currency.toUpperCase(),
      is_active: values.is_active,
    }

    try {
      if (editing) {
        await updateService.mutateAsync({ serviceId: editing.id, payload })
      } else {
        await createService.mutateAsync(payload)
      }
      setModalOpen(false)
    } catch (err) {
      setFormError(extractApiError(err).message)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Services Catalog</h1>
          <p className="text-sm text-slate-500">
            Define service durations and prices for {activeBusiness.name}.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Service
        </Button>
      </div>

      {loadingServices ? (
        <Spinner label="Loading services..." />
      ) : services.length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-500">
          No services yet. Click &ldquo;Add Service&rdquo; to create your first bookable service.
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {services.map((svc) => (
            <Card key={svc.id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900">{svc.name}</h3>
                  <Badge tone={svc.is_active ? 'emerald' : 'slate'}>
                    {svc.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                {svc.description && <p className="mt-1 text-sm text-slate-600">{svc.description}</p>}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <div className="text-sm text-slate-600">
                  <span className="font-semibold text-slate-900">
                    {formatMoney(svc.price_cents, svc.currency)}
                  </span>{' '}
                  · {svc.duration_minutes} mins
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(svc)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteService.mutate(svc.id)}
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Service' : 'New Service'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {formError && <Alert tone="rose" message={formError} />}
          <Input label="Service Name" error={errors.name?.message} {...register('name')} />
          <Textarea label="Description" rows={2} error={errors.description?.message} {...register('description')} />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Duration (mins)"
              type="number"
              step={5}
              error={errors.duration_minutes?.message}
              {...register('duration_minutes')}
            />
            <Input
              label="Price"
              type="number"
              step="0.01"
              error={errors.price_dollars?.message}
              {...register('price_dollars')}
            />
            <Input label="Currency" maxLength={3} error={errors.currency?.message} {...register('currency')} />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              {...register('is_active')}
            />
            Service is active and bookable online
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              {editing ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
