import { CalendarOff, CheckCircle2, ChevronLeft, ChevronRight, Trash2, UserX, XCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Dialog } from '../../../components/ui/Dialog'
import { Input, Select, Textarea } from '../../../components/ui/FormFields'
import { Alert, Card, Spinner } from '../../../components/ui/Primitives'
import { extractApiError } from '../../../lib/axios'
import { formatDate, formatDateTime, formatMoney, formatTime, toYyyyMmDd } from '../../../lib/date'
import type { Appointment } from '../../../types/models'
import { BookingStatusBadge } from '../../bookings/components/BookingStatusBadge'
import { StatusHistoryTimeline } from '../../bookings/components/StatusHistoryTimeline'
import { useActiveOwnerBusiness } from '../../businesses/hooks/useActiveOwnerBusiness'
import {
  useCreateTimeOff,
  useDeleteTimeOff,
  useOwnerAppointments,
  useOwnerTimeOffs,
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
  const { activeBusiness, isLoading: loadingBiz } = useActiveOwnerBusiness()
  const businessId = activeBusiness?.id ?? 0

  const [weekStart, setWeekStart] = useState<Date>(() => startOfWeek(new Date()))
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
  const [notesDraft, setNotesDraft] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)

  const [timeOffModal, setTimeOffModal] = useState(false)
  const [timeOffStart, setTimeOffStart] = useState('')
  const [timeOffEnd, setTimeOffEnd] = useState('')
  const [timeOffReason, setTimeOffReason] = useState('')

  const weekEnd = useMemo(() => addDays(weekStart, 7), [weekStart])
  const rangeParams = {
    from: weekStart.toISOString(),
    to: weekEnd.toISOString(),
  }

  const { data: appointments = [], isLoading: loadingAppts } = useOwnerAppointments(
    activeBusiness?.id,
    { ...rangeParams, status: statusFilter || undefined },
  )
  const { data: timeOffs = [] } = useOwnerTimeOffs(activeBusiness?.id, rangeParams)

  const transitionMutation = useTransitionOwnerAppointment(businessId)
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
    } catch (err) {
      setActionError(extractApiError(err).message)
    }
  }

  const handleCreateTimeOff = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!timeOffStart || !timeOffEnd) return
    try {
      await createTimeOff.mutateAsync({
        starts_at: new Date(timeOffStart).toISOString(),
        ends_at: new Date(timeOffEnd).toISOString(),
        reason: timeOffReason || undefined,
      })
      setTimeOffModal(false)
      setTimeOffStart('')
      setTimeOffEnd('')
      setTimeOffReason('')
    } catch (err) {
      setActionError(extractApiError(err).message)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Calendar & Reservations</h1>
          <p className="text-sm text-slate-500">
            {activeBusiness.name} · Timezone: {activeBusiness.timezone}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-slate-200 bg-white">
            <button
              type="button"
              onClick={() => setWeekStart((d) => addDays(d, -7))}
              className="p-2 text-slate-600 hover:bg-slate-50"
              aria-label="Previous week"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setWeekStart(startOfWeek(new Date()))}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              This Week
            </button>
            <button
              type="button"
              onClick={() => setWeekStart((d) => addDays(d, 7))}
              className="p-2 text-slate-600 hover:bg-slate-50"
              aria-label="Next week"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <Select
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
        </div>
      </div>

      {timeOffs.length > 0 && (
        <Card className="p-4">
          <h2 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Blocked Time-Offs This Week
          </h2>
          <div className="flex flex-wrap gap-2">
            {timeOffs.map((to) => (
              <div
                key={to.id}
                className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900"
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
        <div className="grid gap-4 md:grid-cols-7">
          {weekDays.map((day) => {
            const ymd = toYyyyMmDd(day)
            const dayAppointments = appointments.filter(
              (appt) => toYyyyMmDd(new Date(appt.starts_at), activeBusiness.timezone) === ymd,
            )

            return (
              <Card key={ymd} className="flex min-h-[220px] flex-col p-3">
                <div className="mb-2 border-b border-slate-100 pb-2">
                  <p className="text-xs font-semibold text-slate-500">
                    {day.toLocaleDateString('en-US', { weekday: 'short' })}
                  </p>
                  <p className="text-sm font-bold text-slate-900">
                    {day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </p>
                </div>

                <div className="flex-1 space-y-2">
                  {dayAppointments.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-400">No bookings</p>
                  ) : (
                    dayAppointments.map((appt) => (
                      <button
                        key={appt.id}
                        type="button"
                        onClick={() => openDrawer(appt)}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-left transition hover:border-indigo-300 hover:bg-indigo-50"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-slate-900">
                            {formatTime(appt.starts_at, activeBusiness.timezone)}
                          </span>
                          <BookingStatusBadge status={appt.status} />
                        </div>
                        <p className="mt-1 truncate text-xs font-medium text-slate-800">
                          {appt.service_name}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {appt.client?.name ?? 'Client'}
                        </p>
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

            <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3 text-sm">
              <div>
                <p className="font-semibold text-slate-900">{selectedAppointment.client?.name}</p>
                <p className="text-xs text-slate-500">
                  {selectedAppointment.client?.email}
                  {selectedAppointment.client?.phone ? ` · ${selectedAppointment.client.phone}` : ''}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {formatTime(selectedAppointment.starts_at, activeBusiness.timezone)} –{' '}
                  {formatTime(selectedAppointment.ends_at, activeBusiness.timezone)} ·{' '}
                  {formatMoney(selectedAppointment.price_cents, selectedAppointment.currency)}
                </p>
              </div>
              <BookingStatusBadge status={selectedAppointment.status} />
            </div>

            {selectedAppointment.client_notes && (
              <div className="rounded-lg border border-slate-200 p-3 text-xs text-slate-700">
                <span className="font-semibold text-slate-900">Client note:</span>{' '}
                {selectedAppointment.client_notes}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {selectedAppointment.status === 'pending' && (
                <Button
                  size="sm"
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

            <div className="space-y-2 border-t border-slate-200 pt-3">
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
              <div className="border-t border-slate-200 pt-3">
                <StatusHistoryTimeline histories={selectedAppointment.status_histories} />
              </div>
            )}
          </div>
        )}
      </Dialog>

      <Dialog
        open={timeOffModal}
        onClose={() => setTimeOffModal(false)}
        title="Block Time Off"
        description="Prevent clients from booking during holidays, breaks, or closures."
      >
        <form onSubmit={handleCreateTimeOff} className="space-y-4">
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
            <Button type="submit" isLoading={createTimeOff.isPending}>
              Save Block
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
