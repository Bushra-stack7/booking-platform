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
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
          {subtext && <p className="mt-1 text-xs text-slate-500">{subtext}</p>}
        </div>
        {icon && <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">{icon}</div>}
      </div>
    </Card>
  )
}
