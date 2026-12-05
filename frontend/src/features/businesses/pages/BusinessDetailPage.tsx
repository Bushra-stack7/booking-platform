import { Calendar, Clock, Mail, MapPin, Phone } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Alert, Badge, Card, Spinner } from '../../../components/ui/Primitives'
import { DAY_NAMES, formatMoney } from '../../../lib/date'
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
      <Card className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <Badge tone="indigo">{business.category}</Badge>
            <h1 className="text-3xl font-bold text-slate-900">{business.name}</h1>
            <p className="max-w-2xl text-sm text-slate-600">
              {business.description || 'Schedule an appointment online with instant confirmation.'}
            </p>
          </div>
          <div className="space-y-1.5 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-indigo-600" />
              <span>
                {business.address}, {business.city}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-indigo-600" />
              <span>{business.phone}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-indigo-600" />
              <span>{business.email}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-indigo-600" />
              <span>Timezone: {business.timezone}</span>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <h2 className="text-xl font-semibold text-slate-900">Available Services</h2>
          {services.length === 0 ? (
            <Card className="p-6 text-sm text-slate-500">No active services listed yet.</Card>
          ) : (
            <div className="space-y-3">
              {services.map((svc) => (
                <Card key={svc.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <h3 className="font-semibold text-slate-900">{svc.name}</h3>
                    {svc.description && <p className="text-sm text-slate-600">{svc.description}</p>}
                    <p className="text-xs font-medium text-slate-500">
                      Duration: {svc.duration_minutes} minutes
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-lg font-bold text-slate-900">
                      {formatMoney(svc.price_cents, svc.currency)}
                    </span>
                    <Link
                      to={`/businesses/${business.slug}/book?serviceId=${svc.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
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

        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-slate-900">Working Hours</h2>
          <Card className="divide-y divide-slate-100 p-4">
            {DAY_NAMES.map((dayName, dayIdx) => {
              const entries = workingHours.filter((wh) => wh.day_of_week === dayIdx)
              const isClosed = entries.length === 0 || entries.every((e) => e.is_closed)
              return (
                <div key={dayName} className="flex items-start justify-between py-2.5 text-sm">
                  <span className="font-medium text-slate-700">{dayName}</span>
                  {isClosed ? (
                    <span className="text-slate-400">Closed</span>
                  ) : (
                    <div className="text-right text-slate-700">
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
        </div>
      </div>
    </div>
  )
}
