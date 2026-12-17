import { ArrowRight, Building2, CalendarCheck2, DollarSign, FolderKanban, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { Alert, Card, PageHeader, Spinner } from '../../../components/ui/Primitives'
import { extractApiError } from '../../../lib/axios'
import { formatMoney } from '../../../lib/date'
import { StatCard } from '../../dashboard/components/StatCard'
import { useAdminDashboard } from '../api/adminApi'

export function AdminDashboardPage() {
  const { data: stats, isLoading, isError, error, refetch, isFetching } = useAdminDashboard()

  if (isError && !stats) {
    return (
      <Card className="space-y-4 p-5">
        <Alert tone="rose" message={extractApiError(error).message} />
        <Button onClick={() => void refetch()} isLoading={isFetching}>
          Retry
        </Button>
      </Card>
    )
  }

  if (isLoading || !stats) return <Spinner label="Loading platform metrics..." />

  const totalAppts = Math.max(1, stats.total_appointments)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Administration"
        subtitle="System-wide moderation, user governance, category catalog, and booking metrics."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Users"
          value={stats.total_users}
          subtext={`${stats.active_users} active accounts`}
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          label="Businesses"
          value={stats.total_businesses}
          subtext={`${stats.pending_businesses} pending · ${stats.approved_businesses} approved`}
          icon={<Building2 className="h-5 w-5" />}
        />
        <StatCard
          label="Appointments"
          value={stats.total_appointments}
          subtext={`${stats.completed_appointments} completed · ${stats.cancelled_appointments} cancelled`}
          icon={<CalendarCheck2 className="h-5 w-5" />}
        />
        <StatCard
          label="Completed GMV"
          value={formatMoney(stats.completed_revenue_cents)}
          subtext={`${stats.active_categories} active categories`}
          icon={<DollarSign className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="space-y-4 p-6 lg:col-span-5">
          <h2 className="text-base font-bold text-zinc-950">Platform Appointment Breakdown</h2>
          <div className="space-y-3">
            {[
              { label: 'Pending', value: stats.pending_appointments, color: 'bg-amber-500' },
              { label: 'Confirmed', value: stats.confirmed_appointments, color: 'bg-teal-700' },
              { label: 'Completed', value: stats.completed_appointments, color: 'bg-emerald-600' },
              { label: 'Cancelled', value: stats.cancelled_appointments, color: 'bg-rose-500' },
            ].map((row) => {
              const pct = stats.total_appointments > 0 ? Math.round((row.value / totalAppts) * 100) : 0
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-zinc-700">{row.label}</span>
                    <span className="font-mono text-zinc-500">
                      {row.value} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
                    <div className={`h-full rounded-full ${row.color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
          {[
            {
              to: '/admin/businesses',
              icon: <Building2 className="h-5 w-5 text-teal-700" />,
              title: 'Business Moderation',
              desc: `${stats.pending_businesses} pending approval · ${stats.rejected_businesses} rejected · ${stats.suspended_businesses} suspended`,
            },
            {
              to: '/admin/users',
              icon: <Users className="h-5 w-5 text-teal-700" />,
              title: 'User Management',
              desc: 'Search platform accounts, filter by role, and suspend or reactivate access.',
            },
            {
              to: '/admin/appointments',
              icon: <CalendarCheck2 className="h-5 w-5 text-teal-700" />,
              title: 'Appointments Oversight',
              desc: 'Inspect reservations across all businesses and intervene when needed.',
            },
            {
              to: '/admin/categories',
              icon: <FolderKanban className="h-5 w-5 text-teal-700" />,
              title: 'Categories Catalog',
              desc: `${stats.total_categories} categories configured across the marketplace.`,
            },
          ].map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-teal-700/50 hover:shadow-xs"
            >
              <div>
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50">
                  {card.icon}
                </div>
                <h3 className="font-bold text-zinc-950">{card.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-500">{card.desc}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                Manage <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
