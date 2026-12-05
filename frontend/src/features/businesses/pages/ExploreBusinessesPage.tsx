import { Clock, MapPin, Search, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Badge, Card, Spinner } from '../../../components/ui/Primitives'
import { PageNavigation } from '../../../components/ui/PageNavigation'
import { extractApiError } from '../../../lib/axios'
import { formatMoney } from '../../../lib/date'
import { usePublicBusinesses } from '../api/businessesApi'

const CATEGORIES = [
  'All',
  'Salon & Spa',
  'Dental & Medical',
  'Fitness & Coaching',
  'Consulting',
  'Auto Care',
]

export function ExploreBusinessesPage() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [city, setCity] = useState('')
  const [page, setPage] = useState(1)

  const { data, isLoading, isError, error, refetch, isFetching } = usePublicBusinesses({
    search: search || undefined,
    category: category !== 'All' ? category : undefined,
    city: city || undefined,
    page,
  })

  const businesses = data?.data ?? []

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 p-8 text-white shadow-lg">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-xs">
            <Sparkles className="h-3.5 w-3.5" />
            Instant real-time availability
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Book trusted local services in seconds
          </h1>
          <p className="text-sm text-indigo-100 sm:text-base">
            Browse verified businesses, compare service durations and prices, and reserve an open
            slot directly in their live calendar.
          </p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search businesses, services, or keywords..."
              className="w-full rounded-xl border border-white/20 bg-white px-9 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-300"
            />
          </div>
          <div className="relative">
            <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={city}
              onChange={(e) => {
                setCity(e.target.value)
                setPage(1)
              }}
              placeholder="Filter by city..."
              className="w-full rounded-xl border border-white/20 bg-white px-9 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-300"
            />
          </div>
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setCategory(cat)
              setPage(1)
            }}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              category === cat
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {isError ? (
        <Card className="space-y-4 p-6">
          <Alert tone="rose" message={extractApiError(error).message} />
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {isFetching ? 'Retrying…' : 'Retry'}
          </button>
        </Card>
      ) : isLoading ? (
        <Spinner label="Loading businesses..." />
      ) : businesses.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-base font-medium text-slate-700">No approved businesses found.</p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your filters or check back soon.
          </p>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {businesses.map((biz) => (
            <Card key={biz.id} className="flex flex-col justify-between p-6 transition hover:shadow-md">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Badge tone="indigo">{biz.category}</Badge>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5" />
                    {biz.city}
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-semibold text-slate-900">{biz.name}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                  {biz.description || 'Professional services available for online booking.'}
                </p>

                {biz.services && biz.services.length > 0 && (
                  <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3">
                    {biz.services.slice(0, 2).map((svc) => (
                      <div key={svc.id} className="flex items-center justify-between text-xs text-slate-600">
                        <span className="truncate font-medium text-slate-800">{svc.name}</span>
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <Clock className="h-3 w-3" />
                            {svc.duration_minutes}m
                          </span>
                          <span className="font-semibold text-slate-900">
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
                  className="inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-600"
                >
                  View services & book
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
      {!isError && data && (
        <PageNavigation
          meta={data.meta}
          onPageChange={setPage}
        />
      )}
    </div>
  )
}
