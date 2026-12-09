import { ArrowRight, CalendarCheck2, CalendarDays, Clock, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { Alert, Card, EmptyState, PageHeader, Spinner } from '../../../components/ui/Primitives'
import { extractApiError } from '../../../lib/axios'
import { formatDate, formatMoney, formatTime } from '../../../lib/date'
import { useAuth } from '../../auth/hooks/useAuth'
import { useClientAppointments } from '../../bookings/api/bookingsApi'
import { BookingStatusBadge, RescheduleStatusBadge } from '../../bookings/components/BookingStatusBadge'
import { StatCard } from '../components/StatCard'

export function ClientDashboardPage() {
  const { user } = useAuth()
  const {
    data: upcomingData,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useClientAppointments({
    timeframe: 'upcoming',
    page: 1,
  })
  const { data: pastData } = useClientAppointments({
    timeframe: 'past',
    page: 1,
  })

  const appointments = upcomingData?.data ?? []
  const nextAppt = appointments[0] ?? null

  if (isLoading) return <Spinner label="Loading your dashboard..." />

  if (isError) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <PageHeader title={`Welcome, ${user?.name}`} subtitle="Your personal reservation overview" />
        <Alert tone="rose" message={extractApiError(error).message} />
        <Button onClick={() => void refetch()} isLoading={isFetching}>
          Retry
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.name}`}
        subtitle="Manage your upcoming reservations, reschedule requests, and visit history."
        actions={
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            <Search className="h-4 w-4" />
            Book Appointment
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Upcoming Visits"
          value={upcomingData?.meta.total ?? 0}
          subtext="Pending & confirmed"
          icon={<CalendarCheck2 className="h-5 w-5" />}
        />
        <StatCard
          label="Past & Completed"
          value={pastData?.meta.total ?? 0}
          subtext="Historical reservations"
          icon={<Clock className="h-5 w-5" />}
        />
        <StatCard
          label="Next Visit"
          value={nextAppt ? formatDate(nextAppt.starts_at, nextAppt.business?.timezone) : 'None'}
          subtext={nextAppt ? nextAppt.business?.name ?? '' : 'Ready when you are'}
          icon={<CalendarDays className="h-5 w-5" />}
        />
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-zinc-950">Upcoming Appointments</h2>
          <Link to="/bookings" className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800">
            View all bookings
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {appointments.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="h-5 w-5" />}
            title="No upcoming appointments"
            description="Browse verified local providers and book a time slot in seconds."
            action={
              <Link
                to="/explore"
                className="inline-flex items-center gap-2 rounded-lg bg-zinc-950 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
              >
                Explore businesses
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {appointments.slice(0, 4).map((appointment) => {
              const timezone = appointment.business?.timezone
              return (
                <Card
                  key={appointment.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-5 transition hover:border-zinc-300"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-zinc-500">
                        {appointment.reference_code}
                      </span>
                      <BookingStatusBadge status={appointment.status} />
                      <RescheduleStatusBadge status={appointment.reschedule_status} />
                    </div>
                    <Link
                      to={`/bookings/${appointment.id}`}
                      className="block text-base font-bold text-zinc-950 hover:text-teal-700"
                    >
                      {appointment.service_name}
                    </Link>
                    <p className="text-sm font-medium text-zinc-600">{appointment.business?.name}</p>
                    <p className="text-xs text-zinc-500">
                      {formatDate(appointment.starts_at, timezone)} ·{' '}
                      {formatTime(appointment.starts_at, timezone)}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <p className="font-bold text-zinc-950">
                      {formatMoney(appointment.price_cents, appointment.currency)}
                    </p>
                    <Link
                      to={`/bookings/${appointment.id}`}
                      className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                    >
                      Details
                    </Link>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
