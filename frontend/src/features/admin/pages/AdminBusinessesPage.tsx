import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Select } from '../../../components/ui/FormFields'
import { Alert, Badge, Card, Spinner } from '../../../components/ui/Primitives'
import { PageNavigation } from '../../../components/ui/PageNavigation'
import { extractApiError } from '../../../lib/axios'
import type { BusinessStatus } from '../../../types/models'
import { useAdminBusinesses, useUpdateAdminBusinessStatus } from '../api/adminApi'

export function AdminBusinessesPage() {
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const { data, isLoading, isError, error, refetch, isFetching } = useAdminBusinesses({
    status: statusFilter || undefined,
    search: search || undefined,
    page,
  })
  const updateStatus = useUpdateAdminBusinessStatus()

  const handleStatus = (businessId: number, status: BusinessStatus) => {
    updateStatus.mutate(
      { businessId, status },
      {
        onError: (mutationError) => setActionError(extractApiError(mutationError).message),
        onSuccess: () => setActionError(null),
      },
    )
  }
  const [actionError, setActionError] = useState<string | null>(null)
  const businesses = data?.data ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Businesses</h1>
          <p className="text-sm text-slate-500">Approve new providers or suspend non-compliant listings</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search name, city, email..."
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <Select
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
            <option value="suspended">Suspended</option>
          </Select>
        </div>
      </div>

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
      ) : (
        <Card className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Business</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {businesses.map((biz) => (
                <tr key={biz.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{biz.name}</div>
                    <div className="text-xs text-slate-500">{biz.category}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    <div>{biz.owner?.name}</div>
                    <div className="text-xs text-slate-400">{biz.owner?.email}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{biz.city}</td>
                  <td className="px-4 py-3">
                    <Badge
                      tone={
                        biz.status === 'approved'
                          ? 'emerald'
                          : biz.status === 'pending'
                            ? 'amber'
                            : 'rose'
                      }
                    >
                      {biz.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-2">
                      {biz.status !== 'approved' && (
                        <Button
                          size="sm"
                          onClick={() => handleStatus(biz.id, 'approved')}
                          isLoading={updateStatus.isPending}
                        >
                          Approve
                        </Button>
                      )}
                      {biz.status !== 'suspended' && (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleStatus(biz.id, 'suspended')}
                          isLoading={updateStatus.isPending}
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
    </div>
  )
}
