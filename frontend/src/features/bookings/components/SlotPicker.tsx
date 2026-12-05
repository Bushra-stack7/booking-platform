import { Clock } from 'lucide-react'
import { Spinner } from '../../../components/ui/Primitives'
import type { AvailableSlot } from '../../../types/models'

export function SlotPicker({
  slots,
  isLoading,
  selectedStart,
  onSelect,
  timezone,
}: {
  slots: AvailableSlot[]
  isLoading: boolean
  selectedStart: string | null
  onSelect: (slot: AvailableSlot) => void
  timezone: string
}) {
  if (isLoading) {
    return <Spinner label="Checking open slots..." />
  }

  if (slots.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
        No open time slots available on this date. Please try another day.
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-500">
        Times shown in business timezone (<span className="font-medium">{timezone}</span>)
      </p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {slots.map((slot) => {
          const active = selectedStart === slot.starts_at
          return (
            <button
              key={slot.starts_at}
              type="button"
              onClick={() => onSelect(slot)}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                active
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {slot.local_start}
            </button>
          )
        })}
      </div>
    </div>
  )
}
