import { Badge } from '../../../components/ui/Primitives'
import type { AppointmentStatus } from '../../../types/models'

const STATUS_MAP: Record<
  AppointmentStatus,
  { label: string; tone: 'amber' | 'indigo' | 'emerald' | 'rose' | 'slate' }
> = {
  pending: { label: 'Pending', tone: 'amber' },
  confirmed: { label: 'Confirmed', tone: 'indigo' },
  completed: { label: 'Completed', tone: 'emerald' },
  cancelled: { label: 'Cancelled', tone: 'rose' },
  no_show: { label: 'No Show', tone: 'slate' },
}

export function BookingStatusBadge({ status }: { status: AppointmentStatus }) {
  const cfg = STATUS_MAP[status] ?? { label: status, tone: 'slate' }
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>
}
