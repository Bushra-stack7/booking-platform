import { CalendarDays, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { Alert, Card, Spinner } from '../../../components/ui/Primitives'
import { extractApiError } from '../../../lib/axios'
import { formatDate, formatMoney, formatTime } from '../../../lib/date'
import { useAuth } from '../../auth/hooks/useAuth'
import { useClientAppointments } from '../../bookings/api/bookingsApi'
import { BookingStatusBadge } from '../../bookings/components/BookingStatusBadge'

export function ClientDashboardPage() {
  const { user } = useAuth()
  const { data, isLoading, isError, error, refetch, isFetching } = useClientAppointments({
    timeframe: 'upcoming',
    page: 1,
  })
  const appointments = data?.data ?? []

  if (isLoading) return <Spinner label="Loading your dashboard..." />

  if (isError) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome, {user?.name}</h1>
          <p className="text-sm text-slate-500">Your upcoming appointments and account overview</p>
        </div>
        <Alert tone="rose" message={extractApiError(error).message} />
        <Button onClick={() => void refetch()} isLoading={isFetching}>
          Retry
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Welcome, {user?.name}</h1>
        <p className="text-sm text-slate-500">Your upcoming appointments and account overview</p>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <p className="text-sm font-medium text-slate-500">Upcoming appointments</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">{data?.meta.total ?? 0}</p>
        </div>
        <Link
          to="/bookings"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <CalendarDays className="h-4 w-4" />
          View all bookings
        </Link>
      </Card>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">Next appointments</h2>
          <Link to="/explore" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
            Find a service
          </Link>
        </div>

        {appointments.length === 0 ? (
          <Card className="space-y-3 p-8 text-center">
            <p className="font-medium text-slate-800">You have no upcoming appointments.</p>
            <p className="text-sm text-slate-500">Explore local businesses to book your next visit.</p>
            <Link
              to="/explore"
              className="mx-auto inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Search className="h-4 w-4" />
              Explore businesses
            </Link>
          </Card>
        ) : (
          <div className="space-y-3">
            {appointments.slice(0, 3).map((appointment) => {
              const timezone = appointment.business?.timezone
              return (
                <Card
                  key={appointment.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-5"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-slate-500">
                        {appointment.reference_code}
                      </span>
                      <BookingStatusBadge status={appointment.status} />
                    </div>
                    <h3 className="font-semibold text-slate-900">{appointment.service_name}</h3>
                    <p className="text-sm text-slate-600">{appointment.business?.name}</p>
                    <p className="text-xs text-slate-500">
                      {formatDate(appointment.starts_at, timezone)} ·{' '}
                      {formatTime(appointment.starts_at, timezone)}
                    </p>
                  </div>
                  <p className="font-semibold text-slate-900">
                    {formatMoney(appointment.price_cents, appointment.currency)}
                  </p>
                </Card>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
