import { Search, XCircle } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Select } from '../../../components/ui/FormFields'
import { PageNavigation } from '../../../components/ui/PageNavigation'
import { Alert, Card, PageHeader, Spinner } from '../../../components/ui/Primitives'
import { useToast } from '../../../components/ui/useToast'
import { extractApiError } from '../../../lib/axios'
import { formatDate, formatMoney, formatTime } from '../../../lib/date'
import type { Appointment } from '../../../types/models'
import { BookingStatusBadge } from '../../bookings/components/BookingStatusBadge'
import { CancelBookingModal } from '../../bookings/components/CancelBookingModal'
import { useAdminAppointments, useCancelAdminAppointment } from '../api/adminApi'

export function AdminAppointmentsPage() {
  const { notify } = useToast()
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const [cancelling, setCancelling] = useState<Appointment | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const from = fromDate ? `${fromDate}T00:00:00Z` : undefined
  const to = toDate ? `${toDate}T23:59:59Z` : undefined

  const { data, isLoading, isError, error, refetch, isFetching } = useAdminAppointments({
    status: status || undefined,
    search: search || undefined,
    from,
    to,
    page,
  })
  const cancelMutation = useCancelAdminAppointment()

  const appointments = data?.data ?? []

  const handleConfirmCancel = async (reason: string) => {
    if (!cancelling) return
    setActionError(null)
    try {
      await cancelMutation.mutateAsync({ appointmentId: cancelling.id, reason })
      setCancelling(null)
      notify({ tone: 'success', title: 'Appointment cancelled by admin' })
    } catch (err) {
      setActionError(extractApiError(err).message)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Appointments"
        subtitle="Inspect reservations across all providers and intervene on active bookings when necessary."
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
            placeholder="Search reference, business, client..."
            className="w-full rounded-lg border border-zinc-200 bg-white py-2 pr-3 pl-9 text-sm text-zinc-900"
          />
        </div>
        <div className="w-full sm:w-44">
          <Select
            label="Status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setPage(1)
            }}
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no_show">No show</option>
          </Select>
        </div>
        <label className="space-y-1.5 text-xs font-semibold tracking-wide text-zinc-700">
          From
          <input
            type="date"
            value={fromDate}
            onChange={(event) => {
              setFromDate(event.target.value)
              setPage(1)
            }}
            className="block rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm font-normal"
          />
        </label>
        <label className="space-y-1.5 text-xs font-semibold tracking-wide text-zinc-700">
          Through
          <input
            type="date"
            value={toDate}
            onChange={(event) => {
              setToDate(event.target.value)
              setPage(1)
            }}
            className="block rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm font-normal"
          />
        </label>
      </Card>

      {actionError && <Alert tone="rose" message={actionError} />}

      {isError ? (
        <Card className="space-y-4 p-5">
          <Alert tone="rose" message={extractApiError(error).message} />
          <Button onClick={() => void refetch()} isLoading={isFetching}>
            Retry
          </Button>
        </Card>
      ) : isLoading ? (
        <Spinner label="Loading appointments..." />
      ) : (
        <>
          <Card className="overflow-x-auto">
            <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
              <thead className="bg-zinc-50 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Reservation</th>
                  <th className="px-4 py-3">Business</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Appointment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {appointments.map((appointment) => {
                  const timezone = appointment.business?.timezone
                  const canCancel =
                    appointment.status === 'pending' || appointment.status === 'confirmed'
                  return (
                    <tr key={appointment.id} className="hover:bg-zinc-50/70">
                      <td className="px-4 py-3.5">
                        <div className="font-mono text-xs font-semibold text-zinc-700">
                          {appointment.reference_code}
                        </div>
                        <div className="text-xs text-zinc-500">{appointment.service_name}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-zinc-900">
                          {appointment.business?.name ?? 'Business'}
                        </div>
                        <div className="text-xs text-zinc-500">{appointment.business?.city}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-zinc-900">
                          {appointment.client?.name ?? 'Client'}
                        </div>
                        <div className="text-xs text-zinc-500">{appointment.client?.email}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-600">
                        <div className="font-medium text-zinc-800">
                          {formatDate(appointment.starts_at, timezone)}
                        </div>
                        <div>
                          {formatTime(appointment.starts_at, timezone)} –{' '}
                          {formatTime(appointment.ends_at, timezone)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <BookingStatusBadge status={appointment.status} />
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-zinc-900">
                        {formatMoney(appointment.price_cents, appointment.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {canCancel && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setCancelling(appointment)}
                            className="text-rose-600 hover:border-rose-200 hover:bg-rose-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancel
                          </Button>
                        )}
                      </td>
                    </tr>
                  )
                })}
                {appointments.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-zinc-500">
                      No appointments match these filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Card>

          {data && <PageNavigation meta={data.meta} onPageChange={setPage} />}
        </>
      )}

      <CancelBookingModal
        open={Boolean(cancelling)}
        onClose={() => setCancelling(null)}
        onConfirm={handleConfirmCancel}
        isSubmitting={cancelMutation.isPending}
        referenceCode={cancelling?.reference_code ?? ''}
      />
    </div>
  )
}
