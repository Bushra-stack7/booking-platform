import { ArrowLeft, Calendar, CheckCircle2, Clock, MapPin, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert, Badge, Card, Spinner } from '../../../components/ui/Primitives'
import { formatDuration, formatMoney, toYyyyMmDd } from '../../../lib/date'
import { useAvailability } from '../../bookings/api/bookingsApi'
import { usePublicBusiness } from '../api/businessesApi'

export function ServiceDetailPage() {
  const { slug = '', serviceId = '' } = useParams()
  const numericServiceId = Number(serviceId)
  const { data: business, isLoading, isError } = usePublicBusiness(slug)

  const service = business?.services?.find((s) => s.id === numericServiceId) ?? null
  const [currentDate] = useState(() => new Date())
  const todayInBusinessTz = business ? toYyyyMmDd(currentDate, business.timezone) : ''

  const { data: todayAvailability, isLoading: loadingSlots } = useAvailability(
    slug,
    service?.id ?? null,
    todayInBusinessTz,
  )

  if (isLoading) return <Spinner label="Loading service details..." />
  if (isError || !business || !service) {
    return <Alert tone="rose" message="This service could not be found or is no longer active." />
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        to={`/businesses/${business.slug}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to {business.name}
      </Link>

      <Card className="p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="teal">{business.category}</Badge>
              <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                <MapPin className="h-3.5 w-3.5" />
                {business.name} · {business.city}
              </span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950">{service.name}</h1>
            <p className="max-w-2xl text-sm leading-relaxed text-zinc-600">
              {service.description || 'Professional appointment-based service scheduled in real time.'}
            </p>
          </div>

          <div className="shrink-0 rounded-xl border border-zinc-200 bg-zinc-50 p-5 text-right sm:min-w-48">
            <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Price</p>
            <p className="mt-1 text-3xl font-extrabold text-zinc-950">
              {formatMoney(service.price_cents, service.currency)}
            </p>
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-zinc-600">
              <Clock className="h-3.5 w-3.5" />
              {formatDuration(service.duration_minutes)}
            </p>
            <div className="mt-4">
              <Link
                to={`/businesses/${business.slug}/book?serviceId=${service.id}`}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
              >
                <Calendar className="h-4 w-4" />
                Select Date &amp; Time
              </Link>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="space-y-3 p-5">
          <h2 className="text-sm font-bold text-zinc-950">Scheduling &amp; Confirmation</h2>
          <ul className="space-y-2.5 text-xs text-zinc-600">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <span>
                {business.auto_confirm_bookings
                  ? 'Instant confirmation: your appointment is confirmed immediately upon booking.'
                  : 'Provider review: the business owner reviews and confirms your booking request.'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <span>
                Minimum advance notice: {business.booking_lead_time_minutes} minutes · Book up to{' '}
                {business.max_advance_booking_days} days ahead.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <span>All times are scheduled in {business.timezone}.</span>
            </li>
          </ul>
        </Card>

        <Card className="space-y-3 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-950">Today&apos;s Open Slots</h2>
            <span className="font-mono text-xs text-zinc-500">{todayInBusinessTz}</span>
          </div>
          {loadingSlots ? (
            <Spinner label="Checking today..." />
          ) : (todayAvailability?.slots ?? []).length === 0 ? (
            <p className="text-xs text-zinc-500">
              No remaining slots today. Click &ldquo;Select Date &amp; Time&rdquo; to pick an upcoming day.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {(todayAvailability?.slots ?? []).slice(0, 8).map((slot) => (
                <Link
                  key={slot.starts_at}
                  to={`/businesses/${business.slug}/book?serviceId=${service.id}`}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 font-mono text-xs font-medium text-zinc-800 hover:border-teal-700 hover:bg-teal-50 hover:text-teal-800"
                >
                  {slot.local_start}
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
