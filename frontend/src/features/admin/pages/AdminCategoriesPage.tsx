import { FolderKanban, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Dialog } from '../../../components/ui/Dialog'
import { Input, Textarea } from '../../../components/ui/FormFields'
import { Alert, Badge, Card, EmptyState, PageHeader, Spinner } from '../../../components/ui/Primitives'
import { useToast } from '../../../components/ui/useToast'
import { extractApiError } from '../../../lib/axios'
import type { Category } from '../../../types/models'
import {
  useAdminCategories,
  useCreateAdminCategory,
  useDeleteAdminCategory,
  useUpdateAdminCategory,
} from '../api/adminApi'

export function AdminCategoriesPage() {
  const { notify } = useToast()
  const { data: categories = [], isLoading, isError, error } = useAdminCategories()
  const createCategory = useCreateAdminCategory()
  const updateCategory = useUpdateAdminCategory()
  const deleteCategory = useDeleteAdminCategory()

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [sortOrder, setSortOrder] = useState(0)
  const [isActive, setIsActive] = useState(true)
  const [formError, setFormError] = useState<string | null>(null)
  const [listError, setListError] = useState<string | null>(null)

  const openCreate = () => {
    setEditing(null)
    setName('')
    setDescription('')
    setSortOrder(categories.length + 1)
    setIsActive(true)
    setFormError(null)
    setModalOpen(true)
  }

  const openEdit = (cat: Category) => {
    setEditing(cat)
    setName(cat.name)
    setDescription(cat.description ?? '')
    setSortOrder(cat.sort_order)
    setIsActive(cat.is_active)
    setFormError(null)
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const payload = {
      name,
      description: description || undefined,
      sort_order: Number(sortOrder) || 0,
      is_active: isActive,
    }
    try {
      if (editing) {
        await updateCategory.mutateAsync({ categoryId: editing.id, payload })
        notify({ tone: 'success', title: 'Category updated' })
      } else {
        await createCategory.mutateAsync(payload)
        notify({ tone: 'success', title: 'Category created' })
      }
      setModalOpen(false)
    } catch (err) {
      setFormError(extractApiError(err).message)
    }
  }

  const handleDelete = async (cat: Category) => {
    setListError(null)
    try {
      await deleteCategory.mutateAsync(cat.id)
      notify({ tone: 'success', title: `Deleted "${cat.name}"` })
    } catch (err) {
      setListError(extractApiError(err).message)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage Categories"
        subtitle="Organize the marketplace categories available to business owners and clients."
        actions={
          <Button variant="secondary" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Category
          </Button>
        }
      />

      {listError && <Alert tone="rose" message={listError} />}

      {isError ? (
        <Alert tone="rose" message={extractApiError(error).message} />
      ) : isLoading ? (
        <Spinner label="Loading categories..." />
      ) : categories.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title="No categories configured"
          description="Create categories such as Hair Salons, Beauty & Spa, and Personal Training."
          action={
            <Button variant="secondary" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Create Category
            </Button>
          }
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
            <thead className="bg-zinc-50 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Businesses</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-zinc-50/70">
                  <td className="px-4 py-3.5 font-mono text-xs text-zinc-500">{cat.sort_order}</td>
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-zinc-950">{cat.name}</div>
                    {cat.description && (
                      <div className="max-w-md truncate text-xs text-zinc-500">{cat.description}</div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-zinc-700">
                    {cat.businesses_count ?? 0}
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge tone={cat.is_active ? 'emerald' : 'slate'}>
                      {cat.is_active ? 'Active' : 'Hidden'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => openEdit(cat)}>
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(cat)}
                        className="text-rose-600 hover:bg-rose-50"
                        aria-label={`Delete ${cat.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Category' : 'New Category'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && <Alert tone="rose" message={formError} />}
          <Input
            label="Category Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Hair Salons"
          />
          <Textarea
            label="Description (optional)"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short summary shown on the landing page..."
          />
          <Input
            label="Sort Order"
            type="number"
            min={0}
            max={9999}
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value))}
          />
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-zinc-300 text-teal-700 focus:ring-teal-700"
            />
            Visible in public discovery and business registration
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="secondary"
              isLoading={createCategory.isPending || updateCategory.isPending}
            >
              {editing ? 'Update Category' : 'Create Category'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
