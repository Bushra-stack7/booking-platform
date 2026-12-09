import { CalendarCheck2, CheckCircle2, DollarSign, TrendingUp } from 'lucide-react'
import { Alert, Card, PageHeader, Spinner } from '../../../components/ui/Primitives'
import { formatMoney } from '../../../lib/date'
import { useActiveOwnerBusiness } from '../../businesses/hooks/useActiveOwnerBusiness'
import { useOwnerDashboardStats } from '../api/dashboardApi'
import { StatCard } from '../components/StatCard'

export function OwnerStatisticsPage() {
  const { activeBusiness, isLoading: loadingBiz } = useActiveOwnerBusiness()
  const { data: stats, isLoading } = useOwnerDashboardStats(activeBusiness?.id)

  if (loadingBiz || isLoading) return <Spinner label="Loading statistics..." />
  if (!activeBusiness) {
    return <Alert tone="amber" message="Create your business profile first to view statistics." />
  }
  if (!stats) {
    return <Alert tone="rose" message="Unable to load business statistics." />
  }

  const total = Math.max(1, stats.total_appointments)
  const completionRate = Math.round((stats.completed_appointments / total) * 100)
  const cancellationRate = Math.round((stats.cancelled_appointments / total) * 100)

  const breakdown = [
    { label: 'Completed', count: stats.completed_appointments, color: 'bg-emerald-600' },
    { label: 'Confirmed', count: stats.confirmed_appointments, color: 'bg-teal-700' },
    { label: 'Pending', count: stats.pending_appointments, color: 'bg-amber-500' },
    { label: 'Cancelled', count: stats.cancelled_appointments, color: 'bg-rose-500' },
    { label: 'No Show', count: stats.no_show_appointments, color: 'bg-zinc-400' },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Business Statistics"
        subtitle={`Performance, booking status mix, and revenue for ${activeBusiness.name}.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="All-Time Revenue"
          value={formatMoney(stats.total_revenue_cents)}
          subtext="From completed appointments"
          icon={<DollarSign className="h-5 w-5" />}
        />
        <StatCard
          label="Monthly Revenue"
          value={formatMoney(stats.monthly_revenue_cents)}
          subtext={`${stats.monthly_appointments} bookings this month`}
          icon={<TrendingUp className="h-5 w-5" />}
        />
        <StatCard
          label="Completion Rate"
          value={stats.total_appointments > 0 ? `${completionRate}%` : '—'}
          subtext={`${stats.completed_appointments} of ${stats.total_appointments} completed`}
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <StatCard
          label="Cancellation Rate"
          value={stats.total_appointments > 0 ? `${cancellationRate}%` : '—'}
          subtext={`${stats.no_show_appointments} no-shows recorded`}
          icon={<CalendarCheck2 className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="space-y-4 p-6 lg:col-span-6">
          <h2 className="text-base font-bold text-zinc-950">Appointment Status Distribution</h2>
          <div className="space-y-3">
            {breakdown.map((item) => {
              const pct = stats.total_appointments > 0 ? Math.round((item.count / total) * 100) : 0
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-zinc-700">{item.label}</span>
                    <span className="font-mono text-zinc-500">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
                    <div className={`h-full rounded-full ${item.color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        <Card className="space-y-4 p-6 lg:col-span-6">
          <h2 className="text-base font-bold text-zinc-950">Service Performance</h2>
          {stats.top_services.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">No service bookings recorded yet.</p>
          ) : (
            <div className="divide-y divide-zinc-100">
              {stats.top_services.map((svc) => (
                <div key={svc.service_id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-semibold text-zinc-900">{svc.name}</p>
                    <p className="text-xs text-zinc-500">{svc.bookings_count} total bookings</p>
                  </div>
                  <span className="font-mono text-sm font-bold text-zinc-950">
                    {formatMoney(svc.revenue_cents)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
