import { CalendarCheck, CheckCircle2, Clock, DollarSign } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Alert, Badge, Card, Spinner } from '../../../components/ui/Primitives'
import { formatMoney } from '../../../lib/date'
import { useActiveOwnerBusiness } from '../../businesses/hooks/useActiveOwnerBusiness'
import { useOwnerDashboardStats } from '../api/dashboardApi'
import { StatCard } from '../components/StatCard'

export function OwnerDashboardPage() {
  const { activeBusiness, isLoading: loadingBiz } = useActiveOwnerBusiness()
  const { data: stats, isLoading: loadingStats } = useOwnerDashboardStats(activeBusiness?.id)

  if (loadingBiz) return <Spinner label="Loading business..." />

  if (!activeBusiness) {
    return (
      <Card className="space-y-4 p-8 text-center">
        <h1 className="text-xl font-bold text-slate-900">Welcome, Business Owner!</h1>
        <p className="text-sm text-slate-600">
          Set up your business profile, add your services, and configure your weekly working hours
          to start accepting appointments.
        </p>
        <Link
          to="/owner/business"
          className="inline-flex rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Create Business Profile
        </Link>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{activeBusiness.name}</h1>
          <p className="text-sm text-slate-500">Operational metrics & booking overview</p>
        </div>
        <Badge
          tone={
            activeBusiness.status === 'approved'
              ? 'emerald'
              : activeBusiness.status === 'pending'
                ? 'amber'
                : 'rose'
          }
        >
          {activeBusiness.status}
        </Badge>
      </div>

      {activeBusiness.status === 'pending' && (
        <Alert
          tone="amber"
          message="Your business is awaiting administrator approval. You can configure services and working hours now; clients can book once approved."
        />
      )}

      {loadingStats || !stats ? (
        <Spinner label="Loading statistics..." />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Upcoming Bookings"
              value={stats.upcoming_appointments}
              subtext={`${stats.pending_appointments} awaiting confirmation`}
              icon={<CalendarCheck className="h-5 w-5" />}
            />
            <StatCard
              label="Completed"
              value={stats.completed_appointments}
              subtext={`${stats.total_appointments} total all-time`}
              icon={<CheckCircle2 className="h-5 w-5" />}
            />
            <StatCard
              label="Monthly Revenue"
              value={formatMoney(stats.monthly_revenue_cents)}
              subtext={`${formatMoney(stats.total_revenue_cents)} total completed`}
              icon={<DollarSign className="h-5 w-5" />}
            />
            <StatCard
              label="Active Services"
              value={stats.active_services_count}
              subtext={`${stats.cancelled_appointments} cancelled · ${stats.no_show_appointments} no-show`}
              icon={<Clock className="h-5 w-5" />}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Link
              to="/owner/calendar"
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-indigo-300"
            >
              <h3 className="font-semibold text-slate-900">Manage Calendar</h3>
              <p className="mt-1 text-xs text-slate-500">
                Confirm bookings, mark completed, and block time off.
              </p>
            </Link>
            <Link
              to="/owner/services"
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-indigo-300"
            >
              <h3 className="font-semibold text-slate-900">Services Catalog</h3>
              <p className="mt-1 text-xs text-slate-500">
                Update pricing, durations, and active offerings.
              </p>
            </Link>
            <Link
              to="/owner/working-hours"
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-indigo-300"
            >
              <h3 className="font-semibold text-slate-900">Working Hours</h3>
              <p className="mt-1 text-xs text-slate-500">
                Adjust daily open/close times and split shifts.
              </p>
            </Link>
          </div>
        </>
      )}
    </div>
  )
}
