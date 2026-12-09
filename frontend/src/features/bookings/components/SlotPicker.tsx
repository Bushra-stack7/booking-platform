import { Clock } from 'lucide-react'
import { Skeleton } from '../../../components/ui/Primitives'
import type { AvailableSlot } from '../../../types/models'

function getTimeBucket(localStart: string): 'Morning' | 'Afternoon' | 'Evening' {
  const hour = Number(localStart.split(':')[0] ?? 0)
  if (hour < 12) return 'Morning'
  if (hour < 17) return 'Afternoon'
  return 'Evening'
}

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
    return (
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {Array.from({ length: 8 }, (_, idx) => (
          <Skeleton key={idx} className="h-9 w-full" />
        ))}
      </div>
    )
  }

  if (slots.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-6 text-center text-sm text-zinc-500">
        No open time slots available on this date. Try selecting another day.
      </div>
    )
  }

  const buckets: Array<{ label: 'Morning' | 'Afternoon' | 'Evening'; items: AvailableSlot[] }> = [
    { label: 'Morning', items: slots.filter((s) => getTimeBucket(s.local_start) === 'Morning') },
    { label: 'Afternoon', items: slots.filter((s) => getTimeBucket(s.local_start) === 'Afternoon') },
    { label: 'Evening', items: slots.filter((s) => getTimeBucket(s.local_start) === 'Evening') },
  ]

  return (
    <div className="space-y-4">
      <p className="text-xs text-zinc-500">
        Times shown in business timezone (<span className="font-semibold text-zinc-700">{timezone}</span>)
      </p>

      {buckets.map(
        (group) =>
          group.items.length > 0 && (
            <div key={group.label} className="space-y-2">
              <p className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                {group.label}
              </p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {group.items.map((slot) => {
                  const active = selectedStart === slot.starts_at
                  return (
                    <button
                      key={slot.starts_at}
                      type="button"
                      onClick={() => onSelect(slot)}
                      className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 font-mono text-xs font-semibold transition ${
                        active
                          ? 'border-teal-700 bg-teal-700 text-white shadow-xs'
                          : 'border-zinc-200 bg-white text-zinc-800 hover:border-teal-600 hover:bg-teal-50/70'
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      {slot.local_start}
                    </button>
                  )
                })}
              </div>
            </div>
          ),
      )}
    </div>
  )
}
