import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Dialog } from '../../../components/ui/Dialog'
import { Textarea } from '../../../components/ui/FormFields'
import { Alert } from '../../../components/ui/Primitives'
import { extractApiError } from '../../../lib/axios'
import { formatDate, formatTime, toYyyyMmDd } from '../../../lib/date'
import type { Appointment, AvailableSlot } from '../../../types/models'
import { useAvailability, useRequestReschedule } from '../api/bookingsApi'
import { SlotPicker } from './SlotPicker'

export function RescheduleModal({
  appointment,
  open,
  onClose,
  onSuccess,
}: {
  appointment: Appointment | null
  open: boolean
  onClose: () => void
  onSuccess?: (updated: Appointment) => void
}) {
  const tz = appointment?.business?.timezone ?? 'UTC'
  const slug = appointment?.business?.slug ?? ''
  const [currentDate] = useState(() => new Date())
  const todayYmd = toYyyyMmDd(currentDate, tz)

  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const date = selectedDate ?? (appointment ? toYyyyMmDd(new Date(appointment.starts_at), tz) : todayYmd)
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null)
  const [reason, setReason] = useState('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const { data: availability, isLoading: loadingSlots } = useAvailability(
    slug,
    appointment?.service_id ?? null,
    date,
    appointment?.id,
  )
  const requestReschedule = useRequestReschedule()

  const handleClose = () => {
    setSelectedSlot(null)
    setReason('')
    setErrorMsg(null)
    setSelectedDate(null)
    onClose()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!appointment || !selectedSlot) return
    setErrorMsg(null)
    try {
      const updated = await requestReschedule.mutateAsync({
        appointmentId: appointment.id,
        requested_starts_at: selectedSlot.starts_at,
        reason: reason || undefined,
      })
      onSuccess?.(updated)
      handleClose()
    } catch (err) {
      setErrorMsg(extractApiError(err).message)
    }
  }

  return (
    <Dialog
      open={open && Boolean(appointment)}
      onClose={handleClose}
      title={appointment ? `Request Reschedule · ${appointment.reference_code}` : 'Request Reschedule'}
      description={
        appointment
          ? `Current time: ${formatDate(appointment.starts_at, tz)} at ${formatTime(appointment.starts_at, tz)}`
          : undefined
      }
    >
      {appointment && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && <Alert tone="rose" message={errorMsg} />}

          <div className="space-y-1.5">
            <label htmlFor="reschedule-date" className="block text-xs font-semibold tracking-wide text-zinc-700">
              New Date
            </label>
            <input
              id="reschedule-date"
              type="date"
              min={todayYmd}
              value={date}
              onChange={(e) => {
                setSelectedDate(e.target.value)
                setSelectedSlot(null)
              }}
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-wide text-zinc-700">Select New Slot</p>
            <SlotPicker
              slots={availability?.slots ?? []}
              isLoading={loadingSlots}
              selectedStart={selectedSlot?.starts_at ?? null}
              onSelect={setSelectedSlot}
              timezone={tz}
            />
          </div>

          <Textarea
            label="Reason for rescheduling (optional)"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Share why you need to move this appointment..."
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="secondary"
              disabled={!selectedSlot}
              isLoading={requestReschedule.isPending}
            >
              Submit Reschedule Request
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  )
}
