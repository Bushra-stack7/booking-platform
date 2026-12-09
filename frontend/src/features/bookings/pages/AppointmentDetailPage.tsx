import { ArrowLeft, CalendarClock, Clock, MapPin, Phone, XCircle } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { Alert, Card, Spinner } from '../../../components/ui/Primitives'
import { useToast } from '../../../components/ui/useToast'
import { extractApiError } from '../../../lib/axios'
import { formatDate, formatDuration, formatMoney, formatTime } from '../../../lib/date'
import { useCancelClientAppointment, useClientAppointment } from '../api/bookingsApi'
import { BookingStatusBadge, RescheduleStatusBadge } from '../components/BookingStatusBadge'
import { CancelBookingModal } from '../components/CancelBookingModal'
import { RescheduleModal } from '../components/RescheduleModal'
import { StatusHistoryTimeline } from '../components/StatusHistoryTimeline'

export function AppointmentDetailPage() {
  const { id = '' } = useParams()
  const appointmentId = Number(id)
  const { notify } = useToast()

  const { data: appointment, isLoading, isError, error } = useClientAppointment(appointmentId || undefined)
  const cancelMutation = useCancelClientAppointment()

  const [cancelOpen, setCancelOpen] = useState(false)
  const [rescheduleOpen, setRescheduleOpen] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [nowMs] = useState(() => Date.now())

  if (isLoading) return <Spinner label="Loading appointment details..." />
  if (isError || !appointment) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link to="/bookings" className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to bookings
        </Link>
        <Alert tone="rose" message={error ? extractApiError(error).message : 'Appointment not found.'} />
      </div>
    )
  }

  const tz = appointment.business?.timezone
  const canModify =
    (appointment.status === 'pending' || appointment.status === 'confirmed') &&
    new Date(appointment.starts_at).getTime() > nowMs

  const handleConfirmCancel = async (reason: string) => {
    setActionError(null)
    try {
      await cancelMutation.mutateAsync({ appointmentId: appointment.id, reason })
      setCancelOpen(false)
      notify({ tone: 'success', title: 'Appointment cancelled' })
    } catch (err) {
      setActionError(extractApiError(err).message)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/bookings"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Reservations
        </Link>

        {canModify && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setRescheduleOpen(true)}>
              <CalendarClock className="h-4 w-4" />
              Request Reschedule
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCancelOpen(true)}
              className="text-rose-600 hover:border-rose-200 hover:bg-rose-50"
            >
              <XCircle className="h-4 w-4" />
              Cancel Appointment
            </Button>
          </div>
        )}
      </div>

      {actionError && <Alert tone="rose" message={actionError} />}

      {appointment.reschedule_status === 'pending' && appointment.reschedule_requested_starts_at && (
        <Alert
          tone="amber"
          title="Reschedule request awaiting approval"
          message={`Requested new slot: ${formatDate(appointment.reschedule_requested_starts_at, tz)} at ${formatTime(appointment.reschedule_requested_starts_at, tz)}.${appointment.reschedule_reason ? ` Reason: ${appointment.reschedule_reason}` : ''}`}
        />
      )}

      {appointment.reschedule_status === 'rejected' && (
        <Alert
          tone="rose"
          title="Reschedule request declined"
          message={
            appointment.reschedule_response_note
              ? `Provider note: ${appointment.reschedule_response_note}`
              : 'Your original appointment time remains active.'
          }
        />
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="space-y-6 p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-zinc-500">
                  {appointment.reference_code}
                </span>
                <BookingStatusBadge status={appointment.status} />
                <RescheduleStatusBadge status={appointment.reschedule_status} />
              </div>
              <h1 className="mt-2 text-2xl font-bold text-zinc-950">{appointment.service_name}</h1>
            </div>
            <p className="text-2xl font-extrabold text-zinc-950">
              {formatMoney(appointment.price_cents, appointment.currency)}
            </p>
          </div>

          <div className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold tracking-wide text-zinc-400 uppercase">Date</p>
              <p className="mt-1 font-semibold text-zinc-900">
                {formatDate(appointment.starts_at, tz)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-wide text-zinc-400 uppercase">Time</p>
              <p className="mt-1 font-semibold text-zinc-900">
                {formatTime(appointment.starts_at, tz)} – {formatTime(appointment.ends_at, tz)}
              </p>
              {tz && <p className="text-xs text-zinc-500">{tz}</p>}
            </div>
            <div>
              <p className="text-xs font-semibold tracking-wide text-zinc-400 uppercase">Duration</p>
              <p className="mt-1 inline-flex items-center gap-1 font-medium text-zinc-800">
                <Clock className="h-3.5 w-3.5 text-zinc-400" />
                {formatDuration(appointment.duration_minutes)}
              </p>
            </div>
          </div>

          {appointment.client_notes && (
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs text-zinc-700">
              <p className="font-semibold text-zinc-900">Your notes</p>
              <p className="mt-1 leading-relaxed">{appointment.client_notes}</p>
            </div>
          )}

          {appointment.cancellation_reason && (
            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-xs text-rose-900">
              <p className="font-semibold">Cancellation reason</p>
              <p className="mt-1">{appointment.cancellation_reason}</p>
            </div>
          )}

          {appointment.status_histories && (
            <div className="border-t border-zinc-100 pt-4">
              <StatusHistoryTimeline histories={appointment.status_histories} />
            </div>
          )}
        </Card>

        <div className="space-y-4 lg:col-span-5">
          {appointment.business && (
            <Card className="space-y-3 p-5">
              <p className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                Provider Details
              </p>
              <h2 className="text-lg font-bold text-zinc-950">{appointment.business.name}</h2>
              <div className="space-y-2 text-xs text-zinc-600">
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                  <span>
                    {appointment.business.address}, {appointment.business.city}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-teal-700" />
                  <span>{appointment.business.phone}</span>
                </p>
              </div>
              <div className="pt-2">
                <Link
                  to={`/businesses/${appointment.business.slug}`}
                  className="inline-flex w-full items-center justify-center rounded-lg border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
                >
                  View Business Profile
                </Link>
              </div>
            </Card>
          )}
        </div>
      </div>

      <CancelBookingModal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleConfirmCancel}
        isSubmitting={cancelMutation.isPending}
        referenceCode={appointment.reference_code}
      />

      <RescheduleModal
        appointment={appointment}
        open={rescheduleOpen}
        onClose={() => setRescheduleOpen(false)}
        onSuccess={() =>
          notify({
            tone: 'success',
            title: 'Reschedule request submitted',
            description: 'The provider will review your requested date and time.',
          })
        }
      />
    </div>
  )
}
