import { ArrowLeft, Calendar, CheckCircle2, Clock, Mail, MapPin, Phone } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Alert, Badge, Card, EmptyState, Spinner } from '../../../components/ui/Primitives'
import { DAY_NAMES, formatDuration, formatMoney } from '../../../lib/date'
import { usePublicBusiness } from '../api/businessesApi'

export function BusinessDetailPage() {
  const { slug = '' } = useParams()
  const { data: business, isLoading, isError } = usePublicBusiness(slug)

  if (isLoading) return <Spinner label="Loading business profile..." />
  if (isError || !business) {
    return <Alert tone="rose" message="This business could not be found or is currently unavailable." />
  }

  const services = business.services ?? []
  const workingHours = business.working_hours ?? []

  return (
    <div className="space-y-8">
      <div>
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to directory
        </Link>
      </div>

      <Card className="p-6 sm:p-8">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="space-y-3 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="teal">{business.category}</Badge>
              {business.auto_confirm_bookings && (
                <Badge tone="emerald">
                  <CheckCircle2 className="mr-1 h-3 w-3" />
                  Instant confirmation
                </Badge>
              )}
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950">{business.name}</h1>
            <p className="max-w-2xl text-sm leading-relaxed text-zinc-600">
              {business.description || 'Schedule an appointment online with live calendar availability.'}
            </p>
          </div>

          <div className="space-y-2.5 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 text-xs text-zinc-600 lg:col-span-4">
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <span>
                {business.address}, {business.city}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-teal-700" />
              <span>{business.phone}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-teal-700" />
              <span>{business.email}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-teal-700" />
              <span>Timezone: {business.timezone}</span>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-zinc-950">Services ({services.length})</h2>
            <span className="text-xs text-zinc-500">
              Slot interval: {business.slot_interval_minutes} min
            </span>
          </div>

          {services.length === 0 ? (
            <EmptyState
              title="No active services yet"
              description="This business has not published bookable services yet."
            />
          ) : (
            <div className="space-y-3">
              {services.map((svc) => (
                <Card key={svc.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <Link
                      to={`/businesses/${business.slug}/services/${svc.id}`}
                      className="text-base font-semibold text-zinc-950 hover:text-teal-700"
                    >
                      {svc.name}
                    </Link>
                    {svc.description && <p className="text-sm text-zinc-600">{svc.description}</p>}
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-medium text-zinc-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {formatDuration(svc.duration_minutes)}
                      </span>
                      <Link
                        to={`/businesses/${business.slug}/services/${svc.id}`}
                        className="text-teal-700 hover:underline"
                      >
                        Service details
                      </Link>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    <span className="text-lg font-bold text-zinc-950">
                      {formatMoney(svc.price_cents, svc.currency)}
                    </span>
                    <Link
                      to={`/businesses/${business.slug}/book?serviceId=${svc.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-800"
                    >
                      <Calendar className="h-4 w-4" />
                      Book
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4 lg:col-span-4">
          <h2 className="text-xl font-bold text-zinc-950">Working Hours</h2>
          <Card className="divide-y divide-zinc-100 p-4">
            {DAY_NAMES.map((dayName, dayIdx) => {
              const entries = workingHours.filter((wh) => wh.day_of_week === dayIdx)
              const isClosed = entries.length === 0 || entries.every((e) => e.is_closed)
              return (
                <div key={dayName} className="flex items-start justify-between py-2.5 text-sm">
                  <span className="font-medium text-zinc-700">{dayName}</span>
                  {isClosed ? (
                    <span className="text-xs font-medium text-zinc-400">Closed</span>
                  ) : (
                    <div className="text-right font-mono text-xs text-zinc-700">
                      {entries.map((e, i) => (
                        <div key={i}>
                          {e.start_time} – {e.end_time}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </Card>

          <Card className="space-y-2 p-4 text-xs text-zinc-600">
            <p className="font-semibold text-zinc-900">Booking Policy</p>
            <p>Minimum notice: {business.booking_lead_time_minutes} minutes before start.</p>
            <p>Advance window: up to {business.max_advance_booking_days} days ahead.</p>
          </Card>
        </div>
      </div>
    </div>
  )
}
