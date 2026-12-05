import { Calendar, ChevronDown, ChevronUp, MapPin, XCircle } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { Alert, Card, Spinner } from '../../../components/ui/Primitives'
import { PageNavigation } from '../../../components/ui/PageNavigation'
import { extractApiError } from '../../../lib/axios'
import { formatDate, formatMoney, formatTime } from '../../../lib/date'
import type { Appointment } from '../../../types/models'
import { useCancelClientAppointment, useClientAppointments } from '../api/bookingsApi'
import { BookingStatusBadge } from '../components/BookingStatusBadge'
import { CancelBookingModal } from '../components/CancelBookingModal'
import { StatusHistoryTimeline } from '../components/StatusHistoryTimeline'

export function ClientBookingsPage() {
  const [timeframe, setTimeframe] = useState<'upcoming' | 'past' | 'all'>('upcoming')
  const [page, setPage] = useState(1)
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [cancellingAppt, setCancellingAppt] = useState<Appointment | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [nowMs] = useState(() => Date.now())

  const { data, isLoading, isError, error, refetch, isFetching } = useClientAppointments({
    timeframe: timeframe === 'all' ? undefined : timeframe,
    page,
  })
  const cancelMutation = useCancelClientAppointment()

  const appointments = data?.data ?? []

  const handleConfirmCancel = async (reason: string) => {
    if (!cancellingAppt) return
    setErrorMsg(null)
    try {
      await cancelMutation.mutateAsync({ appointmentId: cancellingAppt.id, reason })
      setCancellingAppt(null)
    } catch (err) {
      setErrorMsg(extractApiError(err).message)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Reservations</h1>
          <p className="text-sm text-slate-500">Track your upcoming visits and past bookings</p>
        </div>

        <Link
          to="/explore"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Calendar className="h-4 w-4" />
          Book New Appointment
        </Link>
      </div>

      <div className="flex gap-2 border-b border-slate-200 pb-2">
        {(['upcoming', 'past', 'all'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              setTimeframe(tab)
              setPage(1)
            }}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium capitalize transition ${
              timeframe === tab
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab}
          </button>
        ))}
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
        <Card className="p-10 text-center">
          <p className="text-base font-medium text-slate-700">No bookings in this view.</p>
          <p className="mt-1 text-sm text-slate-500">
            Explore local businesses to schedule your next appointment.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {appointments.map((appt) => {
            const isExpanded = expandedId === appt.id
            const canCancel =
              (appt.status === 'pending' || appt.status === 'confirmed') &&
              new Date(appt.starts_at).getTime() > nowMs
            const tz = appt.business?.timezone

            return (
              <Card key={appt.id} className="p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        {appt.reference_code}
                      </span>
                      <BookingStatusBadge status={appt.status} />
                    </div>
                    <h2 className="text-lg font-semibold text-slate-900">{appt.service_name}</h2>
                    <p className="text-sm font-medium text-indigo-600">{appt.business?.name}</p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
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
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-base font-bold text-slate-900">
                      {formatMoney(appt.price_cents, appt.currency)}
                    </span>

                    {canCancel && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setCancellingAppt(appt)}
                        className="text-rose-600 hover:bg-rose-50"
                      >
                        <XCircle className="h-4 w-4" />
                        Cancel
                      </Button>
                    )}

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setExpandedId(isExpanded ? null : appt.id)}
                    >
                      History
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                    {appt.client_notes && (
                      <p className="text-xs text-slate-600">
                        <span className="font-semibold">Your note:</span> {appt.client_notes}
                      </p>
                    )}
                    {appt.status_histories && (
                      <StatusHistoryTimeline histories={appt.status_histories} />
                    )}
                  </div>
                )}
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
    </div>
  )
}
