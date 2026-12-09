import { Building2, Eye, Search } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Dialog } from '../../../components/ui/Dialog'
import { Select, Textarea } from '../../../components/ui/FormFields'
import { PageNavigation } from '../../../components/ui/PageNavigation'
import { Alert, Badge, Card, EmptyState, PageHeader, Spinner } from '../../../components/ui/Primitives'
import { useToast } from '../../../components/ui/useToast'
import { extractApiError } from '../../../lib/axios'
import type { Business, BusinessStatus } from '../../../types/models'
import { useAdminBusinesses, useUpdateAdminBusinessStatus } from '../api/adminApi'

export function AdminBusinessesPage() {
  const { notify } = useToast()
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [actionError, setActionError] = useState<string | null>(null)
  const [inspecting, setInspecting] = useState<Business | null>(null)
  const [moderating, setModerating] = useState<{
    business: Business
    targetStatus: 'rejected' | 'suspended'
  } | null>(null)
  const [moderationReason, setModerationReason] = useState('')

  const { data, isLoading, isError, error, refetch, isFetching } = useAdminBusinesses({
    status: statusFilter || undefined,
    search: search || undefined,
    page,
  })
  const updateStatus = useUpdateAdminBusinessStatus()

  const handleStatus = (businessId: number, status: BusinessStatus, moderation_reason?: string) => {
    setActionError(null)
    updateStatus.mutate(
      { businessId, status, moderation_reason },
      {
        onError: (mutationError) => setActionError(extractApiError(mutationError).message),
        onSuccess: () => {
          setModerating(null)
          setModerationReason('')
          notify({ tone: 'success', title: `Business marked as ${status}` })
        },
      },
    )
  }

  const businesses = data?.data ?? []

  const statusTone = (status: BusinessStatus) => {
    if (status === 'approved') return 'emerald'
    if (status === 'pending') return 'amber'
    return 'rose'
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage Businesses"
        subtitle="Review pending applications, approve verified providers, reject or suspend listings."
        actions={
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                placeholder="Search name, city, email..."
                className="rounded-lg border border-zinc-200 bg-white py-2 pr-3 pl-9 text-sm text-zinc-900"
              />
            </div>
            <Select
              aria-label="Filter businesses by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
              className="w-40"
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="suspended">Suspended</option>
            </Select>
          </div>
        }
      />

      {actionError && <Alert tone="rose" message={actionError} />}

      {isError ? (
        <Card className="space-y-4 p-6">
          <Alert tone="rose" message={extractApiError(error).message} />
          <Button onClick={() => void refetch()} isLoading={isFetching}>
            Retry
          </Button>
        </Card>
      ) : isLoading ? (
        <Spinner label="Loading businesses..." />
      ) : businesses.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-5 w-5" />}
          title="No businesses found"
          description="No businesses match the current status or search filter."
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
            <thead className="bg-zinc-50 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
              <tr>
                <th className="px-4 py-3">Business</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Volume</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {businesses.map((biz) => (
                <tr key={biz.id} className="hover:bg-zinc-50/70">
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-zinc-950">{biz.name}</div>
                    <div className="text-xs text-zinc-500">{biz.category}</div>
                  </td>
                  <td className="px-4 py-3.5 text-zinc-600">
                    <div className="font-medium text-zinc-900">{biz.owner?.name}</div>
                    <div className="text-xs text-zinc-400">{biz.owner?.email}</div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-zinc-600">
                    <div>{biz.city}</div>
                    <div className="text-zinc-400">{biz.timezone}</div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-zinc-600">
                    {biz.services_count ?? 0} services · {biz.appointments_count ?? 0} appts
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge tone={statusTone(biz.status)}>{biz.status}</Badge>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-1.5">
                      <Button size="sm" variant="ghost" onClick={() => setInspecting(biz)}>
                        <Eye className="h-3.5 w-3.5" />
                        Inspect
                      </Button>
                      {biz.status !== 'approved' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleStatus(biz.id, 'approved')}
                          isLoading={updateStatus.isPending}
                        >
                          Approve
                        </Button>
                      )}
                      {biz.status === 'pending' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setModerating({ business: biz, targetStatus: 'rejected' })}
                          className="text-rose-600 hover:border-rose-200 hover:bg-rose-50"
                        >
                          Reject
                        </Button>
                      )}
                      {biz.status !== 'suspended' && biz.status !== 'rejected' && (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => setModerating({ business: biz, targetStatus: 'suspended' })}
                        >
                          Suspend
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      {!isError && data && <PageNavigation meta={data.meta} onPageChange={setPage} />}

      <Dialog
        open={Boolean(inspecting)}
        onClose={() => setInspecting(null)}
        title={inspecting?.name ?? 'Business Details'}
        description={inspecting ? `${inspecting.category} · ${inspecting.city}` : undefined}
      >
        {inspecting && (
          <div className="space-y-3 text-sm text-zinc-700">
            <p>{inspecting.description || 'No description provided.'}</p>
            <div className="space-y-1 rounded-xl bg-zinc-50 p-3.5 text-xs">
              <p>
                <strong>Address:</strong> {inspecting.address}, {inspecting.city}
              </p>
              <p>
                <strong>Email:</strong> {inspecting.email} · <strong>Phone:</strong> {inspecting.phone}
              </p>
              <p>
                <strong>Rules:</strong> {inspecting.slot_interval_minutes}m slots ·{' '}
                {inspecting.booking_lead_time_minutes}m lead · {inspecting.max_advance_booking_days}d advance
              </p>
              {inspecting.moderation_reason && (
                <p className="text-rose-700">
                  <strong>Moderation note:</strong> {inspecting.moderation_reason}
                </p>
              )}
            </div>
          </div>
        )}
      </Dialog>

      <Dialog
        open={Boolean(moderating)}
        onClose={() => {
          setModerating(null)
          setModerationReason('')
        }}
        title={
          moderating
            ? `${moderating.targetStatus === 'rejected' ? 'Reject' : 'Suspend'} ${moderating.business.name}`
            : ''
        }
        description="Provide a reason so the business owner knows what needs attention."
      >
        {moderating && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleStatus(
                moderating.business.id,
                moderating.targetStatus,
                moderationReason || undefined,
              )
            }}
            className="space-y-4"
          >
            <Textarea
              label="Moderation reason"
              rows={3}
              required
              value={moderationReason}
              onChange={(e) => setModerationReason(e.target.value)}
              placeholder="Explain why this listing is being rejected or suspended..."
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setModerating(null)
                  setModerationReason('')
                }}
              >
                Cancel
              </Button>
              <Button type="submit" variant="danger" isLoading={updateStatus.isPending}>
                Confirm {moderating.targetStatus === 'rejected' ? 'Rejection' : 'Suspension'}
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  )
}
