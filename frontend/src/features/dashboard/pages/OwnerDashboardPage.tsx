import { ArrowRight, BarChart3, CalendarCheck, CalendarClock, CheckCircle2, Clock, DollarSign } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Alert, Badge, Card, EmptyState, PageHeader, Spinner } from '../../../components/ui/Primitives'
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
      <EmptyState
        title="Welcome to your Business Workspace"
        description="Set up your business profile, publish services, and configure your weekly working hours to start accepting appointments."
        action={
          <Link
            to="/owner/business"
            className="inline-flex rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Create Business Profile
          </Link>
        }
      />
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={activeBusiness.name}
        subtitle={`${activeBusiness.category} · ${activeBusiness.city} · ${activeBusiness.timezone}`}
        actions={
          <Badge
            tone={
              activeBusiness.status === 'approved'
                ? 'emerald'
                : activeBusiness.status === 'pending'
                  ? 'amber'
                  : 'rose'
            }
          >
            Status: {activeBusiness.status}
          </Badge>
        }
      />

      {activeBusiness.status === 'pending' && (
        <Alert
          tone="amber"
          title="Pending administrator approval"
          message="You can configure services and working hours now. Clients will be able to discover and book once an administrator approves your listing."
        />
      )}

      {(activeBusiness.status === 'rejected' || activeBusiness.status === 'suspended') && (
        <Alert
          tone="rose"
          title={`Business ${activeBusiness.status}`}
          message={
            activeBusiness.moderation_reason ||
            'Your listing is currently hidden from public discovery. Contact support or update your profile.'
          }
        />
      )}

      {loadingStats || !stats ? (
        <Spinner label="Loading statistics..." />
      ) : (
        <>
          {stats.pending_reschedules > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-950">
              <div className="flex items-center gap-2.5">
                <CalendarClock className="h-4 w-4 text-amber-700" />
                <span>
                  You have <strong>{stats.pending_reschedules}</strong> pending reschedule request
                  {stats.pending_reschedules === 1 ? '' : 's'} awaiting review.
                </span>
              </div>
              <Link
                to="/owner/bookings?reschedule=pending"
                className="text-xs font-semibold text-amber-900 underline hover:text-amber-950"
              >
                Review requests →
              </Link>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Upcoming Bookings"
              value={stats.upcoming_appointments}
              subtext={`${stats.pending_appointments} pending confirmation`}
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
              subtext={`${formatMoney(stats.total_revenue_cents)} all-time completed`}
              icon={<DollarSign className="h-5 w-5" />}
            />
            <StatCard
              label="Active Services"
              value={stats.active_services_count}
              subtext={`${stats.cancelled_appointments} cancelled · ${stats.no_show_appointments} no-show`}
              icon={<Clock className="h-5 w-5" />}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="p-5 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-zinc-950">Top Services</h2>
                <Link
                  to="/owner/statistics"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
                >
                  Full analytics
                  <BarChart3 className="h-3.5 w-3.5" />
                </Link>
              </div>
              {stats.top_services.length === 0 ? (
                <p className="py-6 text-center text-xs text-zinc-500">
                  Booking metrics will appear here once appointments are scheduled.
                </p>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {stats.top_services.map((svc) => (
                    <div key={svc.service_id} className="flex items-center justify-between py-2.5 text-sm">
                      <div>
                        <p className="font-semibold text-zinc-900">{svc.name}</p>
                        <p className="text-xs text-zinc-500">{svc.bookings_count} bookings</p>
                      </div>
                      <span className="font-mono text-xs font-semibold text-zinc-900">
                        {formatMoney(svc.revenue_cents)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <div className="grid gap-3 lg:col-span-5">
              {[
                {
                  to: '/owner/calendar',
                  title: 'Weekly Calendar & Time Off',
                  desc: 'Manage daily schedule slots, confirm visits, and block unavailable periods.',
                },
                {
                  to: '/owner/bookings',
                  title: 'Booking Queue & Reschedules',
                  desc: 'Filter all appointments and approve or decline client reschedule requests.',
                },
                {
                  to: '/owner/services',
                  title: 'Services & Pricing',
                  desc: 'Create services, set durations in 5-minute increments, and manage prices.',
                },
                {
                  to: '/owner/working-hours',
                  title: 'Working Hours & Breaks',
                  desc: 'Configure daily opening hours and split shifts for breaks.',
                },
              ].map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-4 transition hover:border-teal-700/50"
                >
                  <div>
                    <h3 className="text-sm font-bold text-zinc-950">{link.title}</h3>
                    <p className="mt-0.5 text-xs text-zinc-500">{link.desc}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-zinc-400" />
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
