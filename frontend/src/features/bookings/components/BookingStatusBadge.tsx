import { Badge } from '../../../components/ui/Primitives'
import type { AppointmentStatus, RescheduleStatus } from '../../../types/models'

const STATUS_MAP: Record<
  AppointmentStatus,
  { label: string; tone: 'amber' | 'teal' | 'emerald' | 'rose' | 'slate' }
> = {
  pending: { label: 'Pending', tone: 'amber' },
  confirmed: { label: 'Confirmed', tone: 'teal' },
  completed: { label: 'Completed', tone: 'emerald' },
  cancelled: { label: 'Cancelled', tone: 'rose' },
  no_show: { label: 'No Show', tone: 'slate' },
}

const RESCHEDULE_MAP: Record<
  RescheduleStatus,
  { label: string; tone: 'amber' | 'emerald' | 'rose' }
> = {
  pending: { label: 'Reschedule Pending', tone: 'amber' },
  approved: { label: 'Rescheduled', tone: 'emerald' },
  rejected: { label: 'Reschedule Declined', tone: 'rose' },
}

export function BookingStatusBadge({ status }: { status: AppointmentStatus }) {
  const cfg = STATUS_MAP[status] ?? { label: status, tone: 'slate' }
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>
}

export function RescheduleStatusBadge({ status }: { status: RescheduleStatus | null }) {
  if (!status) return null
  const cfg = RESCHEDULE_MAP[status]
  if (!cfg) return null
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>
}
