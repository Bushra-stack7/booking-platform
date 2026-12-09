import {
  CalendarClock,
  CalendarOff,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Trash2,
  UserX,
  XCircle,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Dialog } from '../../../components/ui/Dialog'
import { Input, Select, Textarea } from '../../../components/ui/FormFields'
import { Alert, Card, PageHeader, Spinner } from '../../../components/ui/Primitives'
import { useToast } from '../../../components/ui/useToast'
import { extractApiError } from '../../../lib/axios'
import {
  businessLocalToUtcIso,
  formatDate,
  formatDateTime,
  formatMoney,
  formatTime,
  toYyyyMmDd,
} from '../../../lib/date'
import type { Appointment } from '../../../types/models'
import { BookingStatusBadge, RescheduleStatusBadge } from '../../bookings/components/BookingStatusBadge'
import { StatusHistoryTimeline } from '../../bookings/components/StatusHistoryTimeline'
import { useActiveOwnerBusiness } from '../../businesses/hooks/useActiveOwnerBusiness'
import {
  useApproveReschedule,
  useCreateTimeOff,
  useDeleteTimeOff,
  useOwnerAppointments,
  useOwnerTimeOffs,
  useRejectReschedule,
  useTransitionOwnerAppointment,
  useUpdateOwnerAppointmentNotes,
} from '../api/calendarApi'

function startOfWeek(date: Date): Date {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - d.getDay())
  return d
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

export function OwnerCalendarPage() {
  const { notify } = useToast()
  const { activeBusiness, isLoading: loadingBiz } = useActiveOwnerBusiness()
  const businessId = activeBusiness?.id ?? 0

  const [weekStart, setWeekStart] = useState<Date>(() => startOfWeek(new Date()))
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
  const [notesDraft, setNotesDraft] = useState('')
  const [rescheduleNote, setRescheduleNote] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)

  const [timeOffModal, setTimeOffModal] = useState(false)
  const [timeOffStart, setTimeOffStart] = useState('')
  const [timeOffEnd, setTimeOffEnd] = useState('')
  const [timeOffReason, setTimeOffReason] = useState('')
  const [timeOffError, setTimeOffError] = useState<string | null>(null)

  const weekEnd = useMemo(() => addDays(weekStart, 7), [weekStart])
  const rangeParams = {
    from: weekStart.toISOString(),
    to: weekEnd.toISOString(),
    per_page: 100,
  }

  const { data: appointments = [], isLoading: loadingAppts } = useOwnerAppointments(
    activeBusiness?.id,
    { ...rangeParams, status: statusFilter || undefined },
  )
  const { data: timeOffs = [] } = useOwnerTimeOffs(activeBusiness?.id, {
    from: rangeParams.from,
    to: rangeParams.to,
  })

  const transitionMutation = useTransitionOwnerAppointment(businessId)
  const approveReschedule = useApproveReschedule(businessId)
  const rejectReschedule = useRejectReschedule(businessId)
  const notesMutation = useUpdateOwnerAppointmentNotes(businessId)
  const createTimeOff = useCreateTimeOff(businessId)
  const deleteTimeOff = useDeleteTimeOff(businessId)

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  )

  if (loadingBiz) return <Spinner label="Loading calendar..." />
  if (!activeBusiness) {
    return (
      <Alert tone="amber" message="Create your business profile first to manage your calendar." />
    )
  }

  const openDrawer = (appt: Appointment) => {
    setSelectedAppointment(appt)
    setNotesDraft(appt.internal_notes ?? '')
    setRescheduleNote('')
    setActionError(null)
  }

  const handleTransition = async (action: 'confirm' | 'complete' | 'no-show' | 'cancel') => {
    if (!selectedAppointment) return
    setActionError(null)
    try {
      const updated = await transitionMutation.mutateAsync({
        appointmentId: selectedAppointment.id,
        action,
      })
      setSelectedAppointment(updated)
      notify({ tone: 'success', title: `Appointment ${updated.status.replace('_', ' ')}` })
    } catch (err) {
      setActionError(extractApiError(err).message)
    }
  }

  const handleRescheduleDecision = async (decision: 'approve' | 'reject') => {
    if (!selectedAppointment) return
    setActionError(null)
    try {
      const mutation = decision === 'approve' ? approveReschedule : rejectReschedule
      const updated = await mutation.mutateAsync({
        appointmentId: selectedAppointment.id,
        note: rescheduleNote || undefined,
      })
      setSelectedAppointment(updated)
      setRescheduleNote('')
      notify({
        tone: 'success',
        title: decision === 'approve' ? 'Reschedule approved' : 'Reschedule declined',
      })
    } catch (err) {
      setActionError(extractApiError(err).message)
    }
  }

  const handleSaveNotes = async () => {
    if (!selectedAppointment) return
    setActionError(null)
    try {
      const updated = await notesMutation.mutateAsync({
        appointmentId: selectedAppointment.id,
        internal_notes: notesDraft,
      })
      setSelectedAppointment(updated)
      notify({ tone: 'success', title: 'Internal notes saved' })
    } catch (err) {
      setActionError(extractApiError(err).message)
    }
  }

  const handleCreateTimeOff = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!timeOffStart || !timeOffEnd) return
    setTimeOffError(null)
    try {
      await createTimeOff.mutateAsync({
        starts_at: businessLocalToUtcIso(timeOffStart, activeBusiness.timezone),
        ends_at: businessLocalToUtcIso(timeOffEnd, activeBusiness.timezone),
        reason: timeOffReason || undefined,
      })
      setTimeOffModal(false)
      setTimeOffStart('')
      setTimeOffEnd('')
      setTimeOffReason('')
      notify({ tone: 'success', title: 'Unavailable period added' })
    } catch (err) {
      setTimeOffError(extractApiError(err).message)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar & Unavailable Periods"
        subtitle={`${activeBusiness.name} · Times shown in ${activeBusiness.timezone}`}
        actions={
          <>
            <div className="flex items-center rounded-lg border border-zinc-200 bg-white">
              <button
                type="button"
                onClick={() => setWeekStart((d) => addDays(d, -7))}
                className="p-2 text-zinc-600 hover:bg-zinc-50"
                aria-label="Previous week"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setWeekStart(startOfWeek(new Date()))}
                className="px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                This Week
              </button>
              <button
                type="button"
                onClick={() => setWeekStart((d) => addDays(d, 7))}
                className="p-2 text-zinc-600 hover:bg-zinc-50"
                aria-label="Next week"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-40"
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="no_show">No Show</option>
            </Select>

            <Button variant="outline" onClick={() => setTimeOffModal(true)}>
              <CalendarOff className="h-4 w-4" />
              Block Time Off
            </Button>
          </>
        }
      />

      {timeOffs.length > 0 && (
        <Card className="p-4">
          <h2 className="mb-2 text-xs font-semibold tracking-wider text-zinc-400 uppercase">
            Blocked Unavailable Periods This Week
          </h2>
          <div className="flex flex-wrap gap-2">
            {timeOffs.map((to) => (
              <div
                key={to.id}
                className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-950"
              >
                <span>
                  {formatDateTime(to.starts_at, activeBusiness.timezone)} →{' '}
                  {formatDateTime(to.ends_at, activeBusiness.timezone)}
                  {to.reason ? ` (${to.reason})` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => deleteTimeOff.mutate(to.id)}
                  className="text-amber-700 hover:text-rose-700"
                  title="Remove time off"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {loadingAppts ? (
        <Spinner label="Loading schedule..." />
      ) : (
        <div className="grid gap-3 md:grid-cols-7">
          {weekDays.map((day) => {
            const ymd = toYyyyMmDd(day)
            const dayAppointments = appointments.filter(
              (appt) => toYyyyMmDd(new Date(appt.starts_at), activeBusiness.timezone) === ymd,
            )

            return (
              <Card key={ymd} className="flex min-h-[240px] flex-col p-3">
                <div className="mb-2 border-b border-zinc-100 pb-2">
                  <p className="text-[11px] font-semibold text-zinc-400 uppercase">
                    {day.toLocaleDateString('en-US', { weekday: 'short' })}
                  </p>
                  <p className="text-sm font-bold text-zinc-950">
                    {day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </p>
                </div>

                <div className="flex-1 space-y-2">
                  {dayAppointments.length === 0 ? (
                    <p className="py-8 text-center text-xs text-zinc-400">Open</p>
                  ) : (
                    dayAppointments.map((appt) => (
                      <button
                        key={appt.id}
                        type="button"
                        onClick={() => openDrawer(appt)}
                        className="w-full cursor-pointer rounded-lg border border-zinc-200 bg-zinc-50/70 p-2 text-left transition hover:border-teal-700 hover:bg-teal-50/50"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-[11px] font-bold text-zinc-950">
                            {formatTime(appt.starts_at, activeBusiness.timezone)}
                          </span>
                          <BookingStatusBadge status={appt.status} />
                        </div>
                        <p className="mt-1 truncate text-xs font-semibold text-zinc-900">
                          {appt.service_name}
                        </p>
                        <p className="truncate text-[11px] text-zinc-500">
                          {appt.client?.name ?? 'Client'}
                        </p>
                        {appt.reschedule_status === 'pending' && (
                          <p className="mt-1 text-[10px] font-semibold text-amber-700">
                            Reschedule requested
                          </p>
                        )}
                      </button>
                    ))
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Dialog
        open={Boolean(selectedAppointment)}
        onClose={() => setSelectedAppointment(null)}
        title={selectedAppointment ? `Booking ${selectedAppointment.reference_code}` : ''}
        description={
          selectedAppointment
            ? `${selectedAppointment.service_name} · ${formatDate(selectedAppointment.starts_at, activeBusiness.timezone)}`
            : undefined
        }
      >
        {selectedAppointment && (
          <div className="space-y-4">
            {actionError && <Alert tone="rose" message={actionError} />}

            <div className="flex items-center justify-between rounded-xl bg-zinc-50 p-3.5 text-sm">
              <div>
                <p className="font-semibold text-zinc-950">{selectedAppointment.client?.name}</p>
                <p className="text-xs text-zinc-500">
                  {selectedAppointment.client?.email}
                  {selectedAppointment.client?.phone ? ` · ${selectedAppointment.client.phone}` : ''}
                </p>
                <p className="mt-1 text-xs font-medium text-zinc-700">
                  {formatTime(selectedAppointment.starts_at, activeBusiness.timezone)} –{' '}
                  {formatTime(selectedAppointment.ends_at, activeBusiness.timezone)} ·{' '}
                  {formatMoney(selectedAppointment.price_cents, selectedAppointment.currency)}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <BookingStatusBadge status={selectedAppointment.status} />
                <RescheduleStatusBadge status={selectedAppointment.reschedule_status} />
              </div>
            </div>

            {selectedAppointment.reschedule_status === 'pending' &&
              selectedAppointment.reschedule_requested_starts_at && (
                <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <CalendarClock className="h-4 w-4 text-amber-700" />
                    Client requested reschedule
                  </div>
                  <p>
                    New slot:{' '}
                    <strong>
                      {formatDate(selectedAppointment.reschedule_requested_starts_at, activeBusiness.timezone)}{' '}
                      at{' '}
                      {formatTime(selectedAppointment.reschedule_requested_starts_at, activeBusiness.timezone)}
                    </strong>
                  </p>
                  {selectedAppointment.reschedule_reason && (
                    <p>Reason: {selectedAppointment.reschedule_reason}</p>
                  )}
                  <Input
                    label="Response note (optional)"
                    value={rescheduleNote}
                    onChange={(e) => setRescheduleNote(e.target.value)}
                    placeholder="Optional note to client..."
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleRescheduleDecision('approve')}
                      isLoading={approveReschedule.isPending}
                    >
                      Approve New Time
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleRescheduleDecision('reject')}
                      isLoading={rejectReschedule.isPending}
                    >
                      Decline
                    </Button>
                  </div>
                </div>
              )}

            {selectedAppointment.client_notes && (
              <div className="rounded-xl border border-zinc-200 p-3 text-xs text-zinc-700">
                <span className="font-semibold text-zinc-950">Client note:</span>{' '}
                {selectedAppointment.client_notes}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {selectedAppointment.status === 'pending' && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleTransition('confirm')}
                  isLoading={transitionMutation.isPending}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm
                </Button>
              )}
              {selectedAppointment.status === 'confirmed' && (
                <>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleTransition('complete')}
                    isLoading={transitionMutation.isPending}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Mark Completed
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleTransition('no-show')}
                    isLoading={transitionMutation.isPending}
                  >
                    <UserX className="h-4 w-4" />
                    No Show
                  </Button>
                </>
              )}
              {(selectedAppointment.status === 'pending' ||
                selectedAppointment.status === 'confirmed') && (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => handleTransition('cancel')}
                  isLoading={transitionMutation.isPending}
                >
                  <XCircle className="h-4 w-4" />
                  Cancel
                </Button>
              )}
            </div>

            <div className="space-y-2 border-t border-zinc-200 pt-3">
              <Textarea
                label="Internal staff notes (private)"
                rows={2}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
              />
              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleSaveNotes}
                  isLoading={notesMutation.isPending}
                >
                  Save notes
                </Button>
              </div>
            </div>

            {selectedAppointment.status_histories && (
              <div className="border-t border-zinc-200 pt-3">
                <StatusHistoryTimeline histories={selectedAppointment.status_histories} />
              </div>
            )}
          </div>
        )}
      </Dialog>

      <Dialog
        open={timeOffModal}
        onClose={() => setTimeOffModal(false)}
        title="Block Unavailable Period"
        description={`Times are interpreted in ${activeBusiness.timezone}.`}
      >
        <form onSubmit={handleCreateTimeOff} className="space-y-4">
          {timeOffError && <Alert tone="rose" message={timeOffError} />}
          <Input
            label="Starts at"
            type="datetime-local"
            required
            value={timeOffStart}
            onChange={(e) => setTimeOffStart(e.target.value)}
          />
          <Input
            label="Ends at"
            type="datetime-local"
            required
            value={timeOffEnd}
            onChange={(e) => setTimeOffEnd(e.target.value)}
          />
          <Input
            label="Reason (optional)"
            value={timeOffReason}
            onChange={(e) => setTimeOffReason(e.target.value)}
            placeholder="e.g. Holiday closure, Staff training"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setTimeOffModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="secondary" isLoading={createTimeOff.isPending}>
              Save Block
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
