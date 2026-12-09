import type { ReactNode } from 'react'
import { Card } from '../../../components/ui/Primitives'

export function StatCard({
  label,
  value,
  subtext,
  icon,
}: {
  label: string
  value: string | number
  subtext?: string
  icon?: ReactNode
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">{label}</p>
          <p className="mt-2 truncate text-2xl font-extrabold tracking-tight text-zinc-950">{value}</p>
          {subtext && <p className="mt-1 truncate text-xs text-zinc-500">{subtext}</p>}
        </div>
        {icon && (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-teal-700">
            {icon}
          </div>
        )}
      </div>
    </Card>
  )
}
