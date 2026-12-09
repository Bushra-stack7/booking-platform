import { Calendar, CalendarClock, Eye, MapPin, Search, XCircle } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { PageNavigation } from '../../../components/ui/PageNavigation'
import { Alert, Card, EmptyState, PageHeader, Spinner } from '../../../components/ui/Primitives'
import { useToast } from '../../../components/ui/useToast'
import { extractApiError } from '../../../lib/axios'
import { formatDate, formatMoney, formatTime } from '../../../lib/date'
import type { Appointment } from '../../../types/models'
import { useCancelClientAppointment, useClientAppointments } from '../api/bookingsApi'
import { BookingStatusBadge, RescheduleStatusBadge } from '../components/BookingStatusBadge'
import { CancelBookingModal } from '../components/CancelBookingModal'
import { RescheduleModal } from '../components/RescheduleModal'

export function ClientBookingsPage() {
  const { notify } = useToast()
  const [timeframe, setTimeframe] = useState<'upcoming' | 'past' | 'all'>('upcoming')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [cancellingAppt, setCancellingAppt] = useState<Appointment | null>(null)
  const [reschedulingAppt, setReschedulingAppt] = useState<Appointment | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [nowMs] = useState(() => Date.now())

  const { data, isLoading, isError, error, refetch, isFetching } = useClientAppointments({
    timeframe: timeframe === 'all' ? undefined : timeframe,
    search: search || undefined,
    page,
  })
  const cancelMutation = useCancelClientAppointment()

  const appointments = data?.data ?? []

  const handleConfirmCancel = async (reason: string) => {
    if (!cancellingAppt) return
    setErrorMsg(null)
    try {
      await cancelMutation.mutateAsync({ appointmentId: cancellingAppt.id, reason })
      notify({ tone: 'success', title: 'Appointment cancelled' })
      setCancellingAppt(null)
    } catch (err) {
      setErrorMsg(extractApiError(err).message)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="My Reservations"
        subtitle="Track upcoming visits, view booking receipts, cancel, or request rescheduling."
        actions={
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            <Calendar className="h-4 w-4" />
            Book New Appointment
          </Link>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-3">
        <div className="flex gap-1.5">
          {(['upcoming', 'past', 'all'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setTimeframe(tab)
                setPage(1)
              }}
              className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                timeframe === tab
                  ? 'bg-zinc-950 text-white'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search reference, service..."
            className="w-full rounded-lg border border-zinc-200 bg-white py-1.5 pr-3 pl-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-teal-700 focus:outline-none"
          />
        </div>
      </div>

      {errorMsg && <Alert tone="rose" message={errorMsg} />}

      {isError ? (
        <Card className="space-y-4 p-6">
          <Alert tone="rose" message={extractApiError(error).message} />
          <Button onClick={() => void refetch()} isLoading={isFetching}>
            Retry
          </Button>
        </Card>
      ) : isLoading ? (
        <Spinner label="Loading your bookings..." />
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-5 w-5" />}
          title="No bookings found"
          description="There are no appointments matching this view."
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
          {appointments.map((appt) => {
            const isFutureActive =
              (appt.status === 'pending' || appt.status === 'confirmed') &&
              new Date(appt.starts_at).getTime() > nowMs
            const tz = appt.business?.timezone

            return (
              <Card key={appt.id} className="p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-zinc-500">
                        {appt.reference_code}
                      </span>
                      <BookingStatusBadge status={appt.status} />
                      <RescheduleStatusBadge status={appt.reschedule_status} />
                    </div>
                    <Link
                      to={`/bookings/${appt.id}`}
                      className="block text-base font-bold text-zinc-950 hover:text-teal-700"
                    >
                      {appt.service_name}
                    </Link>
                    <p className="text-sm font-medium text-teal-700">{appt.business?.name}</p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                      <span>
                        {formatDate(appt.starts_at, tz)} · {formatTime(appt.starts_at, tz)} –{' '}
                        {formatTime(appt.ends_at, tz)}
                      </span>
                      {appt.business?.city && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {appt.business.address}, {appt.business.city}
                        </span>
                      )}
                    </div>

                    {appt.reschedule_status === 'pending' && appt.reschedule_requested_starts_at && (
                      <p className="text-xs font-medium text-amber-700">
                        Requested new time: {formatDate(appt.reschedule_requested_starts_at, tz)} at{' '}
                        {formatTime(appt.reschedule_requested_starts_at, tz)}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="mr-2 text-base font-bold text-zinc-950">
                      {formatMoney(appt.price_cents, appt.currency)}
                    </span>

                    {isFutureActive && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setReschedulingAppt(appt)}
                        >
                          <CalendarClock className="h-3.5 w-3.5" />
                          Reschedule
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setCancellingAppt(appt)}
                          className="text-rose-600 hover:border-rose-200 hover:bg-rose-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel
                        </Button>
                      </>
                    )}

                    <Link
                      to={`/bookings/${appt.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </Link>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {!isError && data && <PageNavigation meta={data.meta} onPageChange={setPage} />}

      <CancelBookingModal
        open={Boolean(cancellingAppt)}
        onClose={() => setCancellingAppt(null)}
        onConfirm={handleConfirmCancel}
        isSubmitting={cancelMutation.isPending}
        referenceCode={cancellingAppt?.reference_code ?? ''}
      />

      <RescheduleModal
        appointment={reschedulingAppt}
        open={Boolean(reschedulingAppt)}
        onClose={() => setReschedulingAppt(null)}
        onSuccess={() =>
          notify({
            tone: 'success',
            title: 'Reschedule request sent',
            description: 'The business owner will review your requested time slot.',
          })
        }
      />
    </div>
  )
}
