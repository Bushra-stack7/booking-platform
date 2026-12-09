import { Search, Users } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Select } from '../../../components/ui/FormFields'
import { PageNavigation } from '../../../components/ui/PageNavigation'
import { Alert, Badge, Card, EmptyState, PageHeader, Spinner } from '../../../components/ui/Primitives'
import { useToast } from '../../../components/ui/useToast'
import { extractApiError } from '../../../lib/axios'
import { useAuth } from '../../auth/hooks/useAuth'
import { useAdminUsers, useUpdateAdminUserStatus } from '../api/adminApi'

export function AdminUsersPage() {
  const { user: currentUser } = useAuth()
  const { notify } = useToast()
  const [roleFilter, setRoleFilter] = useState('')
  const [activeFilter, setActiveFilter] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const {
    data,
    isLoading,
    isError: usersError,
    error: usersErrorDetails,
    refetch,
    isFetching,
  } = useAdminUsers({
    role: roleFilter || undefined,
    is_active: activeFilter || undefined,
    search: search || undefined,
    page,
  })
  const users = data?.data ?? []
  const updateStatus = useUpdateAdminUserStatus()

  const toggleActive = async (userId: number, currentActive: boolean) => {
    setErrorMsg(null)
    try {
      await updateStatus.mutateAsync({ userId, is_active: !currentActive })
      notify({
        tone: 'success',
        title: currentActive ? 'User account deactivated' : 'User account reactivated',
      })
    } catch (err) {
      setErrorMsg(extractApiError(err).message)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage Users"
        subtitle="Filter by role or status and suspend or reactivate accounts."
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
                placeholder="Search name or email..."
                className="rounded-lg border border-zinc-200 bg-white py-2 pr-3 pl-9 text-sm text-zinc-900"
              />
            </div>
            <Select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value)
                setPage(1)
              }}
              className="w-40"
            >
              <option value="">All roles</option>
              <option value="client">Client</option>
              <option value="business_owner">Business Owner</option>
              <option value="admin">Admin</option>
            </Select>
            <Select
              aria-label="Filter by active status"
              value={activeFilter}
              onChange={(e) => {
                setActiveFilter(e.target.value)
                setPage(1)
              }}
              className="w-36"
            >
              <option value="">All statuses</option>
              <option value="true">Active</option>
              <option value="false">Deactivated</option>
            </Select>
          </div>
        }
      />

      {errorMsg && <Alert tone="rose" message={errorMsg} />}

      {usersError ? (
        <Card className="space-y-4 p-6">
          <Alert tone="rose" message={extractApiError(usersErrorDetails).message} />
          <Button onClick={() => void refetch()} isLoading={isFetching}>
            Retry
          </Button>
        </Card>
      ) : isLoading ? (
        <Spinner label="Loading users..." />
      ) : users.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No matching users"
          description="Try adjusting your role, status, or search filter."
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
            <thead className="bg-zinc-50 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-zinc-50/70">
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-zinc-950">{u.name}</div>
                    <div className="text-xs text-zinc-500">{u.email}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge tone="teal">{u.role.replace('_', ' ')}</Badge>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge tone={u.is_active ? 'emerald' : 'rose'}>
                      {u.is_active ? 'Active' : 'Deactivated'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    {u.id !== currentUser?.id && (
                      <Button
                        size="sm"
                        variant={u.is_active ? 'outline' : 'secondary'}
                        onClick={() => toggleActive(u.id, u.is_active)}
                        isLoading={updateStatus.isPending}
                      >
                        {u.is_active ? 'Deactivate' : 'Reactivate'}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      {!usersError && data && <PageNavigation meta={data.meta} onPageChange={setPage} />}
    </div>
  )
}
