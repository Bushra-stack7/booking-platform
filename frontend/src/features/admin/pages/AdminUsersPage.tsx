import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Select } from '../../../components/ui/FormFields'
import { Alert, Badge, Card, Spinner } from '../../../components/ui/Primitives'
import { PageNavigation } from '../../../components/ui/PageNavigation'
import { extractApiError } from '../../../lib/axios'
import { useAuth } from '../../auth/hooks/useAuth'
import { useAdminUsers, useUpdateAdminUserStatus } from '../api/adminApi'

export function AdminUsersPage() {
  const { user: currentUser } = useAuth()
  const [roleFilter, setRoleFilter] = useState('')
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
    search: search || undefined,
    page,
  })
  const users = data?.data ?? []
  const updateStatus = useUpdateAdminUserStatus()

  const toggleActive = async (userId: number, currentActive: boolean) => {
    setErrorMsg(null)
    try {
      await updateStatus.mutateAsync({ userId, is_active: !currentActive })
    } catch (err) {
      setErrorMsg(extractApiError(err).message)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Users</h1>
          <p className="text-sm text-slate-500">Activate or deactivate client and owner accounts</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search name or email..."
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <Select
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
        </div>
      </div>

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
      ) : (
        <Card className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{u.name}</div>
                    <div className="text-xs text-slate-500">{u.email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone="indigo">{u.role.replace('_', ' ')}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={u.is_active ? 'emerald' : 'rose'}>
                      {u.is_active ? 'Active' : 'Deactivated'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.id !== currentUser?.id && (
                      <Button
                        size="sm"
                        variant={u.is_active ? 'outline' : 'primary'}
                        onClick={() => toggleActive(u.id, u.is_active)}
                        isLoading={updateStatus.isPending}
                      >
                        {u.is_active ? 'Deactivate' : 'Activate'}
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
