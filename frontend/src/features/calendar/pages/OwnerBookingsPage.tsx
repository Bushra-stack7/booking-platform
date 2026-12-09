import { CalendarClock, CheckCircle2, ClipboardList, Search, UserX, XCircle } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { Select } from '../../../components/ui/FormFields'
import { PageNavigation } from '../../../components/ui/PageNavigation'
import { Alert, Card, EmptyState, PageHeader, Spinner } from '../../../components/ui/Primitives'
import { useToast } from '../../../components/ui/useToast'
import { extractApiError } from '../../../lib/axios'
import { formatDate, formatMoney, formatTime } from '../../../lib/date'
import { BookingStatusBadge, RescheduleStatusBadge } from '../../bookings/components/BookingStatusBadge'
import { useActiveOwnerBusiness } from '../../businesses/hooks/useActiveOwnerBusiness'
import {
  useApproveReschedule,
  useOwnerBookingsPaginated,
  useRejectReschedule,
  useTransitionOwnerAppointment,
} from '../api/calendarApi'

export function OwnerBookingsPage() {
  const { notify } = useToast()
  const [searchParams] = useSearchParams()
  const { activeBusiness, isLoading: loadingBiz } = useActiveOwnerBusiness()
  const businessId = activeBusiness?.id ?? 0

  const [statusFilter, setStatusFilter] = useState('')
  const [rescheduleFilter, setRescheduleFilter] = useState(() => searchParams.get('reschedule') ?? '')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const { data, isLoading, isError, error } = useOwnerBookingsPaginated(activeBusiness?.id, {
    status: statusFilter || undefined,
    reschedule_status: rescheduleFilter || undefined,
    search: search || undefined,
    page,
    per_page: 20,
  })

  const transitionMutation = useTransitionOwnerAppointment(businessId)
  const approveReschedule = useApproveReschedule(businessId)
  const rejectReschedule = useRejectReschedule(businessId)

  if (loadingBiz) return <Spinner label="Loading business..." />
  if (!activeBusiness) {
    return (
      <Alert tone="amber" message="Create your business profile first to manage appointments." />
    )
  }

  const appointments = data?.data ?? []

  const runTransition = async (appointmentId: number, action: 'confirm' | 'complete' | 'no-show' | 'cancel') => {
    setErrorMsg(null)
    try {
      const updated = await transitionMutation.mutateAsync({ appointmentId, action })
      notify({ tone: 'success', title: `Booking ${updated.reference_code} updated to ${updated.status}` })
    } catch (err) {
      setErrorMsg(extractApiError(err).message)
    }
  }

  const runReschedule = async (appointmentId: number, decision: 'approve' | 'reject') => {
    setErrorMsg(null)
    try {
      if (decision === 'approve') {
        await approveReschedule.mutateAsync({ appointmentId })
        notify({ tone: 'success', title: 'Reschedule approved' })
      } else {
        await rejectReschedule.mutateAsync({ appointmentId })
        notify({ tone: 'info', title: 'Reschedule declined' })
      }
    } catch (err) {
      setErrorMsg(extractApiError(err).message)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Booking Management"
        subtitle={`Review, confirm, complete, or reschedule appointments for ${activeBusiness.name}.`}
      />

      <Card className="flex flex-wrap items-end gap-3 p-4">
        <div className="relative flex-1 min-w-52">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search client, service, or reference..."
            className="w-full rounded-lg border border-zinc-200 bg-white py-2 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-teal-700 focus:outline-none"
          />
        </div>

        <div className="w-40">
          <Select
            aria-label="Status filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no_show">No Show</option>
          </Select>
        </div>

        <div className="w-48">
          <Select
            aria-label="Reschedule filter"
            value={rescheduleFilter}
            onChange={(e) => {
              setRescheduleFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All reschedules</option>
            <option value="pending">Reschedule Pending</option>
            <option value="approved">Reschedule Approved</option>
            <option value="rejected">Reschedule Declined</option>
          </Select>
        </div>
      </Card>

      {errorMsg && <Alert tone="rose" message={errorMsg} />}

      {isError ? (
        <Alert tone="rose" message={extractApiError(error).message} />
      ) : isLoading ? (
        <Spinner label="Loading bookings..." />
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-5 w-5" />}
          title="No appointments match these filters"
          description="Try clearing your search or status filter."
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
            <thead className="bg-zinc-50 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
              <tr>
                <th className="px-4 py-3">Booking</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Scheduled</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {appointments.map((appt) => {
                const tz = activeBusiness.timezone
                return (
                  <tr key={appt.id} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-3.5">
                      <div className="font-mono text-xs font-semibold text-zinc-500">
                        {appt.reference_code}
                      </div>
                      <div className="font-semibold text-zinc-950">{appt.service_name}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-zinc-900">{appt.client?.name ?? 'Client'}</div>
                      <div className="text-xs text-zinc-500">{appt.client?.email}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-zinc-700">
                      <div className="font-medium">{formatDate(appt.starts_at, tz)}</div>
                      <div>
                        {formatTime(appt.starts_at, tz)} – {formatTime(appt.ends_at, tz)}
                      </div>
                      {appt.reschedule_status === 'pending' && appt.reschedule_requested_starts_at && (
                        <div className="mt-1 inline-flex items-center gap-1 font-semibold text-amber-700">
                          <CalendarClock className="h-3.5 w-3.5" />
                          Req: {formatDate(appt.reschedule_requested_starts_at, tz)}{' '}
                          {formatTime(appt.reschedule_requested_starts_at, tz)}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col items-start gap-1">
                        <BookingStatusBadge status={appt.status} />
                        <RescheduleStatusBadge status={appt.reschedule_status} />
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-zinc-900">
                      {formatMoney(appt.price_cents, appt.currency)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {appt.reschedule_status === 'pending' && (
                          <>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => runReschedule(appt.id, 'approve')}
                              isLoading={approveReschedule.isPending}
                            >
                              Approve Move
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => runReschedule(appt.id, 'reject')}
                              isLoading={rejectReschedule.isPending}
                            >
                              Decline Move
                            </Button>
                          </>
                        )}
                        {appt.status === 'pending' && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => runTransition(appt.id, 'confirm')}
                            isLoading={transitionMutation.isPending}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Confirm
                          </Button>
                        )}
                        {appt.status === 'confirmed' && (
                          <>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => runTransition(appt.id, 'complete')}
                              isLoading={transitionMutation.isPending}
                            >
                              Complete
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => runTransition(appt.id, 'no-show')}
                              isLoading={transitionMutation.isPending}
                            >
                              <UserX className="h-3.5 w-3.5" />
                              No Show
                            </Button>
                          </>
                        )}
                        {(appt.status === 'pending' || appt.status === 'confirmed') && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => runTransition(appt.id, 'cancel')}
                            className="text-rose-600 hover:bg-rose-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancel
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>
      )}

      {!isError && data && <PageNavigation meta={data.meta} onPageChange={setPage} />}
    </div>
  )
}
