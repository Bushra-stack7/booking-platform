import { Building2, CalendarCheck2, DollarSign, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Spinner } from '../../../components/ui/Primitives'
import { formatMoney } from '../../../lib/date'
import { StatCard } from '../../dashboard/components/StatCard'
import { useAdminDashboard } from '../api/adminApi'

export function AdminDashboardPage() {
  const { data: stats, isLoading } = useAdminDashboard()

  if (isLoading || !stats) return <Spinner label="Loading platform metrics..." />

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Platform Administration</h1>
        <p className="text-sm text-slate-500">Global health, business approvals, and booking volume</p>
      </div>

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
          label="Total Bookings"
          value={stats.total_appointments}
          subtext="All statuses platform-wide"
          icon={<CalendarCheck2 className="h-5 w-5" />}
        />
        <StatCard
          label="Completed GMV"
          value={formatMoney(stats.completed_revenue_cents)}
          subtext={`${stats.suspended_businesses} suspended businesses`}
          icon={<DollarSign className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          to="/admin/businesses"
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-indigo-300"
        >
          <h2 className="font-semibold text-slate-900">Business Moderation</h2>
          <p className="mt-1 text-sm text-slate-500">
            Review pending business registrations, approve listings, or suspend accounts.
          </p>
        </Link>
        <Link
          to="/admin/users"
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-indigo-300"
        >
          <h2 className="font-semibold text-slate-900">User Management</h2>
          <p className="mt-1 text-sm text-slate-500">
            Search platform users and activate or deactivate access.
          </p>
        </Link>
        <Link
          to="/admin/appointments"
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-indigo-300"
        >
          <h2 className="font-semibold text-slate-900">Appointment Oversight</h2>
          <p className="mt-1 text-sm text-slate-500">
            Review reservation activity and filter appointments across the platform.
          </p>
        </Link>
      </div>
    </div>
  )
}
