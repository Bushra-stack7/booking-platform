import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { ApiMeta } from '../../types/api'
import { Button } from './Button'
import { Card } from './Primitives'

export function PageNavigation({
  meta,
  onPageChange,
}: {
  meta: ApiMeta
  onPageChange: (page: number) => void
}) {
  if (meta.last_page <= 1) return null

  return (
    <Card className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <p className="text-xs font-medium text-zinc-500">
        Showing <span className="text-zinc-900">{meta.from ?? 0}–{meta.to ?? 0}</span> of{' '}
        <span className="text-zinc-900">{meta.total}</span>
      </p>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={meta.current_page <= 1}
          onClick={() => onPageChange(meta.current_page - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Button>
        <span className="px-2 text-xs font-medium text-zinc-600">
          Page {meta.current_page} / {meta.last_page}
        </span>
        <Button
          size="sm"
          variant="outline"
          disabled={meta.current_page >= meta.last_page}
          onClick={() => onPageChange(meta.current_page + 1)}
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </Card>
  )
}
