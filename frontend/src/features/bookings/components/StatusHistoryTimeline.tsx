import { formatDateTime } from '../../../lib/date'
import type { AppointmentStatusHistory } from '../../../types/models'
import { BookingStatusBadge } from './BookingStatusBadge'

export function StatusHistoryTimeline({ histories }: { histories: AppointmentStatusHistory[] }) {
  if (!histories || histories.length === 0) return null

  return (
    <div className="space-y-3">
      <h4 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">Activity &amp; Audit History</h4>
      <ol className="space-y-3 border-l-2 border-zinc-200 pl-4">
        {histories.map((entry) => (
          <li key={entry.id} className="relative text-xs">
            <span className="absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-white bg-teal-700" />
            <div className="flex flex-wrap items-center gap-2">
              <BookingStatusBadge status={entry.to_status} />
              <span className="text-zinc-500">{formatDateTime(entry.created_at)}</span>
              {entry.changed_by && (
                <span className="font-medium text-zinc-700">by {entry.changed_by.name}</span>
              )}
            </div>
            {entry.reason && <p className="mt-1 text-zinc-600">{entry.reason}</p>}
          </li>
        ))}
      </ol>
    </div>
  )
}
