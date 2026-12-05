import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Select } from '../../../components/ui/FormFields'
import { Alert, Badge, Card, Spinner } from '../../../components/ui/Primitives'
import { extractApiError } from '../../../lib/axios'
import { formatDate, formatMoney, formatTime } from '../../../lib/date'
import { BookingStatusBadge } from '../../bookings/components/BookingStatusBadge'
import { useAdminAppointments } from '../api/adminApi'

export function AdminAppointmentsPage() {
  const [status, setStatus] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)

  const from = fromDate
    ? new Date(`${fromDate}T00:00:00`).toISOString()
    : undefined
  const to = toDate
    ? new Date(`${toDate}T23:59:59.999`).toISOString()
    : undefined
  const { data, isLoading, isError, error, refetch, isFetching } = useAdminAppointments({
    status: status || undefined,
    from,
    to,
    page,
  })

  const appointments = data?.data ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Platform Appointments</h1>
        <p className="text-sm text-slate-500">
          Review reservations across all businesses and clients.
        </p>
      </div>

      <Card className="flex flex-wrap items-end gap-3 p-4">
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
        <label className="space-y-1.5 text-sm font-medium text-slate-700">
          From
          <input
            type="date"
            value={fromDate}
            onChange={(event) => {
              setFromDate(event.target.value)
              setPage(1)
            }}
            className="block rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
        </label>
        <label className="space-y-1.5 text-sm font-medium text-slate-700">
          Through
          <input
            type="date"
            value={toDate}
            onChange={(event) => {
              setToDate(event.target.value)
              setPage(1)
            }}
            className="block rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
        </label>
      </Card>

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
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Reservation</th>
                  <th className="px-4 py-3">Business</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Appointment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments.map((appointment) => {
                  const timezone = appointment.business?.timezone
                  return (
                    <tr key={appointment.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs font-semibold text-slate-700">
                          {appointment.reference_code}
                        </div>
                        <div className="text-xs text-slate-500">{appointment.service_name}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800">
                          {appointment.business?.name ?? 'Business'}
                        </div>
                        <div className="text-xs text-slate-500">{appointment.business?.city}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800">
                          {appointment.client?.name ?? 'Client'}
                        </div>
                        <div className="text-xs text-slate-500">{appointment.client?.email}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <div>{formatDate(appointment.starts_at, timezone)}</div>
                        <div className="text-xs">
                          {formatTime(appointment.starts_at, timezone)} –{' '}
                          {formatTime(appointment.ends_at, timezone)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <BookingStatusBadge status={appointment.status} />
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-800">
                        {formatMoney(appointment.price_cents, appointment.currency)}
                      </td>
                    </tr>
                  )
                })}
                {appointments.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                      No appointments match these filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Card>

          {data && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">
                {data.meta.total} appointment{data.meta.total === 1 ? '' : 's'}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={data.meta.current_page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Badge tone="slate">
                  Page {data.meta.current_page} of {data.meta.last_page}
                </Badge>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={data.meta.current_page >= data.meta.last_page}
                  onClick={() =>
                    setPage((current) => Math.min(data.meta.last_page, current + 1))
                  }
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
