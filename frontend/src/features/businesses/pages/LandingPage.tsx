import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { Badge, Card, Skeleton } from '../../../components/ui/Primitives'
import { formatMoney } from '../../../lib/date'
import type { Business, Category, Service } from '../../../types/models'
import { usePublicBusinesses, usePublicCategories } from '../api/businessesApi'

export function LandingPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [city, setCity] = useState('')

  const { data: categories = [], isLoading: loadingCats } = usePublicCategories()
  const { data: featured, isLoading: loadingBiz } = usePublicBusinesses({ page: 1 })
  const businesses = (featured?.data ?? []).slice(0, 3)

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (search.trim()) params.set('search', search.trim())
    if (city.trim()) params.set('city', city.trim())
    navigate(`/explore${params.toString() ? `?${params.toString()}` : ''}`)
  }

  return (
    <div className="space-y-16 pb-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-white px-6 py-12 shadow-2xs sm:px-10 lg:px-14 lg:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50/80 px-3 py-1 text-xs font-semibold text-teal-800">
              <Sparkles className="h-3.5 w-3.5" />
              Real-time availability · Zero double-bookings
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-5xl sm:leading-[1.1]">
              Appointment scheduling built for local specialists and their clients.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-zinc-600">
              Discover vetted hair salons, beauty studios, personal trainers, and wellness
              practices. Compare transparent pricing and lock in an open slot in seconds.
            </p>

            <form
              onSubmit={handleSearch}
              className="grid gap-2.5 rounded-xl border border-zinc-200 bg-zinc-50/70 p-2 sm:grid-cols-12"
            >
              <div className="relative sm:col-span-6">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Haircut, facial, personal training..."
                  className="w-full rounded-lg border border-transparent bg-white py-2.5 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-teal-700 focus:outline-none"
                />
              </div>
              <div className="relative sm:col-span-4">
                <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City (e.g. Austin)"
                  className="w-full rounded-lg border border-transparent bg-white py-2.5 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-teal-700 focus:outline-none"
                />
              </div>
              <Button type="submit" variant="secondary" className="sm:col-span-2">
                Search
              </Button>
            </form>

            <div className="flex flex-wrap items-center gap-6 pt-1 text-xs font-medium text-zinc-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-teal-700" />
                Timezone-accurate slots
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-teal-700" />
                Admin-verified providers
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-teal-700" />
                Instant rescheduling &amp; history
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-5">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-zinc-400 uppercase">
                    Live Booking Flow
                  </p>
                  <p className="text-sm font-bold text-zinc-950">How Reservly Works</p>
                </div>
                <CalendarCheck2 className="h-5 w-5 text-teal-700" />
              </div>
              <ol className="mt-4 space-y-4">
                {[
                  {
                    step: '01',
                    title: 'Choose a verified provider',
                    desc: 'Filter by service, category, or city with transparent pricing and duration.',
                  },
                  {
                    step: '02',
                    title: 'Pick an exact live slot',
                    desc: 'Calculated against working hours, split shifts, breaks, and time-offs.',
                  },
                  {
                    step: '03',
                    title: 'Manage anytime',
                    desc: 'Track confirmation status, request rescheduling, or cancel within policy.',
                  },
                ].map((item) => (
                  <li key={item.step} className="flex gap-3.5 rounded-lg bg-white p-3.5 border border-zinc-200/80">
                    <span className="font-mono text-xs font-bold text-teal-700">{item.step}</span>
                    <div>
                      <p className="text-sm font-semibold text-zinc-900">{item.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-zinc-500">{item.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-zinc-950">Browse by specialty</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Explore categories managed directly on the platform.
            </p>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800"
          >
            All businesses
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadingCats ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat: Category) => (
              <Link
                key={cat.id}
                to={`/explore?category=${encodeURIComponent(cat.name)}`}
                className="group flex items-start justify-between rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-teal-700/50 hover:shadow-sm"
              >
                <div className="space-y-1">
                  <h3 className="font-semibold text-zinc-950 group-hover:text-teal-800">
                    {cat.name}
                  </h3>
                  {cat.description && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-zinc-500">
                      {cat.description}
                    </p>
                  )}
                </div>
                <Badge tone="slate" className="shrink-0">
                  {cat.businesses_count ?? 0}
                </Badge>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Featured Businesses */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-zinc-950">Featured businesses</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Approved providers with active calendars ready for booking.
            </p>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800"
          >
            Explore directory
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadingBiz ? (
          <div className="grid gap-5 md:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-64 w-full" />
            ))}
          </div>
        ) : businesses.length === 0 ? (
          <Card className="p-8 text-center text-sm text-zinc-500">
            No approved businesses listed yet.
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {businesses.map((biz: Business) => (
              <Card key={biz.id} className="flex flex-col justify-between p-5 transition hover:border-zinc-300 hover:shadow-sm">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="teal">{biz.category}</Badge>
                    <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                      <MapPin className="h-3.5 w-3.5" />
                      {biz.city}
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-zinc-950">{biz.name}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-zinc-600">
                    {biz.description || 'Online appointment scheduling available.'}
                  </p>
                  {biz.services && biz.services.length > 0 && (
                    <div className="mt-4 space-y-1.5 border-t border-zinc-100 pt-3">
                      {biz.services.slice(0, 2).map((svc: Service) => (
                        <div key={svc.id} className="flex items-center justify-between text-xs">
                          <span className="truncate font-medium text-zinc-800">{svc.name}</span>
                          <span className="shrink-0 font-semibold text-zinc-950">
                            {formatMoney(svc.price_cents, svc.currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="mt-5">
                  <Link
                    to={`/businesses/${biz.slug}`}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-zinc-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-700"
                  >
                    View profile
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Business Owner CTA */}
      <section className="rounded-2xl border border-zinc-200 bg-zinc-950 px-6 py-10 text-white sm:px-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-xl space-y-2">
            <p className="text-xs font-semibold tracking-wider text-teal-400 uppercase">
              For Service Businesses
            </p>
            <h2 className="text-2xl font-bold tracking-tight">
              Run your salon, studio, or coaching practice on Reservly
            </h2>
            <p className="text-sm text-zinc-300">
              Configure split shifts, lunch breaks, time-offs, lead times, and manual or instant
              booking confirmations from one dedicated workspace.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              to="/register"
              className="rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-500"
            >
              Register as Business Owner
            </Link>
            <Link
              to="/explore"
              className="rounded-lg border border-zinc-700 px-5 py-2.5 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-900"
            >
              Browse Directory
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
