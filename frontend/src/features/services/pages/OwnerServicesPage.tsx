import { zodResolver } from '@hookform/resolvers/zod'
import { BriefcaseBusiness, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { Button } from '../../../components/ui/Button'
import { Dialog } from '../../../components/ui/Dialog'
import { Input, Textarea } from '../../../components/ui/FormFields'
import { Alert, Badge, Card, EmptyState, PageHeader, Spinner } from '../../../components/ui/Primitives'
import { useToast } from '../../../components/ui/useToast'
import { extractApiError } from '../../../lib/axios'
import { formatDuration, formatMoney } from '../../../lib/date'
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
  const { notify } = useToast()
  const { activeBusiness, isLoading: loadingBiz } = useActiveOwnerBusiness()
  const businessId = activeBusiness?.id ?? 0
  const { data: services = [], isLoading: loadingServices } = useOwnerServices(activeBusiness?.id)
  const createService = useCreateService(businessId)
  const updateService = useUpdateService(businessId)
  const deleteService = useDeleteService(businessId)

  const [search, setSearch] = useState('')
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

  const handleDelete = async (svc: Service) => {
    try {
      await deleteService.mutateAsync(svc.id)
      notify({ tone: 'success', title: `Removed "${svc.name}"` })
    } catch (err) {
      notify({ tone: 'error', title: 'Delete failed', description: extractApiError(err).message })
    }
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
        notify({ tone: 'success', title: 'Service updated' })
      } else {
        await createService.mutateAsync(payload)
        notify({ tone: 'success', title: 'Service created' })
      }
      setModalOpen(false)
    } catch (err) {
      setFormError(extractApiError(err).message)
    }
  }

  const filtered = services.filter((s) =>
    s.name.toLowerCase().includes(search.trim().toLowerCase()),
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Services Catalog"
        subtitle={`Configure durations, pricing, and visibility for ${activeBusiness.name}.`}
        actions={
          <Button variant="secondary" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Service
          </Button>
        }
      />

      {services.length > 0 && (
        <div className="relative max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter services..."
            className="w-full rounded-lg border border-zinc-200 bg-white py-2 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-teal-700 focus:outline-none"
          />
        </div>
      )}

      {loadingServices ? (
        <Spinner label="Loading services..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<BriefcaseBusiness className="h-5 w-5" />}
          title={services.length === 0 ? 'No services created yet' : 'No matching services'}
          description="Add bookable services with duration (multiple of 5 minutes) and pricing."
          action={
            services.length === 0 ? (
              <Button variant="secondary" onClick={openCreate}>
                <Plus className="h-4 w-4" />
                Add First Service
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((svc) => (
            <Card key={svc.id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-zinc-950">{svc.name}</h3>
                  <Badge tone={svc.is_active ? 'emerald' : 'slate'}>
                    {svc.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                {svc.description && <p className="mt-1.5 text-sm text-zinc-600">{svc.description}</p>}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3">
                <div className="text-sm text-zinc-600">
                  <span className="font-bold text-zinc-950">
                    {formatMoney(svc.price_cents, svc.currency)}
                  </span>{' '}
                  · {formatDuration(svc.duration_minutes)}
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(svc)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(svc)}
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    aria-label={`Delete ${svc.name}`}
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

          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-zinc-300 text-teal-700 focus:ring-teal-700"
              {...register('is_active')}
            />
            Service is active and bookable online
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="secondary" isLoading={isSubmitting}>
              {editing ? 'Update Service' : 'Create Service'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
