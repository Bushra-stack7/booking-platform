import { ArrowRight, Clock, MapPin, Search, SlidersHorizontal, Store } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { PageNavigation } from '../../../components/ui/PageNavigation'
import { Alert, Badge, Card, CardGridSkeleton, EmptyState, PageHeader } from '../../../components/ui/Primitives'
import { extractApiError } from '../../../lib/axios'
import { formatMoney } from '../../../lib/date'
import { usePublicBusinesses, usePublicCategories } from '../api/businessesApi'

export function ExploreBusinessesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState(() => searchParams.get('search') ?? '')
  const [category, setCategory] = useState(() => searchParams.get('category') ?? 'All')
  const [city, setCity] = useState(() => searchParams.get('city') ?? '')
  const [sort, setSort] = useState(() => searchParams.get('sort') ?? 'name')
  const [page, setPage] = useState(1)

  const { data: categories = [] } = usePublicCategories()
  const { data, isLoading, isError, error, refetch, isFetching } = usePublicBusinesses({
    search: search || undefined,
    category: category !== 'All' ? category : undefined,
    city: city || undefined,
    sort,
    page,
  })

  const syncParams = (next: { search?: string; category?: string; city?: string; sort?: string }) => {
    const params = new URLSearchParams()
    const s = next.search ?? search
    const c = next.category ?? category
    const ci = next.city ?? city
    const so = next.sort ?? sort
    if (s) params.set('search', s)
    if (c && c !== 'All') params.set('category', c)
    if (ci) params.set('city', ci)
    if (so && so !== 'name') params.set('sort', so)
    setSearchParams(params, { replace: true })
  }

  const clearFilters = () => {
    setSearch('')
    setCategory('All')
    setCity('')
    setSort('name')
    setPage(1)
    setSearchParams({}, { replace: true })
  }

  const businesses = data?.data ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        title="Discover Businesses"
        subtitle="Browse verified salons, studios, trainers, and appointment-based specialists."
      />

      <Card className="space-y-4 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
                syncParams({ search: e.target.value })
              }}
              placeholder="Search business name or service..."
              className="w-full rounded-lg border border-zinc-200 bg-white py-2 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            />
          </div>

          <div className="relative md:col-span-4">
            <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={city}
              onChange={(e) => {
                setCity(e.target.value)
                setPage(1)
                syncParams({ city: e.target.value })
              }}
              placeholder="Filter by city..."
              className="w-full rounded-lg border border-zinc-200 bg-white py-2 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            />
          </div>

          <div className="relative md:col-span-3">
            <SlidersHorizontal className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <select
              aria-label="Sort businesses"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value)
                setPage(1)
                syncParams({ sort: e.target.value })
              }}
              className="w-full rounded-lg border border-zinc-200 bg-white py-2 pr-3 pl-9 text-sm text-zinc-900 focus:border-teal-700 focus:outline-none"
            >
              <option value="name">Sort: Alphabetical (A–Z)</option>
              <option value="newest">Sort: Newly Listed</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-3">
          <button
            type="button"
            onClick={() => {
              setCategory('All')
              setPage(1)
              syncParams({ category: 'All' })
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              category === 'All'
                ? 'bg-zinc-950 text-white'
                : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.name)
                setPage(1)
                syncParams({ category: cat.name })
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                category === cat.name
                  ? 'bg-zinc-950 text-white'
                  : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </Card>

      {isError ? (
        <Card className="space-y-4 p-6">
          <Alert tone="rose" message={extractApiError(error).message} />
          <Button onClick={() => void refetch()} isLoading={isFetching}>
            Retry
          </Button>
        </Card>
      ) : isLoading ? (
        <CardGridSkeleton count={6} />
      ) : businesses.length === 0 ? (
        <EmptyState
          icon={<Store className="h-5 w-5" />}
          title="No matching businesses found"
          description="No approved providers match your current search or category filters."
          action={
            <Button variant="outline" onClick={clearFilters}>
              Reset all filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {businesses.map((biz) => (
            <Card key={biz.id} className="flex flex-col justify-between p-5 transition hover:border-zinc-300 hover:shadow-sm">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Badge tone="teal">{biz.category}</Badge>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500">
                    <MapPin className="h-3.5 w-3.5" />
                    {biz.city}
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-bold text-zinc-950">{biz.name}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-zinc-600">
                  {biz.description || 'Professional services available for online booking.'}
                </p>

                {biz.services && biz.services.length > 0 && (
                  <div className="mt-4 space-y-1.5 border-t border-zinc-100 pt-3">
                    {biz.services.slice(0, 3).map((svc) => (
                      <div key={svc.id} className="flex items-center justify-between gap-2 text-xs text-zinc-600">
                        <span className="truncate font-medium text-zinc-800">{svc.name}</span>
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-zinc-400">
                            <Clock className="h-3 w-3" />
                            {svc.duration_minutes}m
                          </span>
                          <span className="font-semibold text-zinc-950">
                            {formatMoney(svc.price_cents, svc.currency)}
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 pt-2">
                <Link
                  to={`/businesses/${biz.slug}`}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-zinc-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-700"
                >
                  View services &amp; book
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      {!isError && data && <PageNavigation meta={data.meta} onPageChange={setPage} />}
    </div>
  )
}
