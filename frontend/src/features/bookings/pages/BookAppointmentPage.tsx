import { ArrowLeft, CalendarCheck2, Clock, MapPin } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { Select, Textarea } from '../../../components/ui/FormFields'
import { Alert, Card, Spinner } from '../../../components/ui/Primitives'
import { useToast } from '../../../components/ui/useToast'
import { extractApiError } from '../../../lib/axios'
import { formatDuration, formatMoney, toYyyyMmDd } from '../../../lib/date'
import type { AvailableSlot } from '../../../types/models'
import { useAuth } from '../../auth/hooks/useAuth'
import { usePublicBusiness } from '../../businesses/api/businessesApi'
import { useAvailability, useCreateAppointment } from '../api/bookingsApi'
import { SlotPicker } from '../components/SlotPicker'

export function BookAppointmentPage() {
  const { slug = '' } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { notify } = useToast()

  const { data: business, isLoading: loadingBiz } = usePublicBusiness(slug)
  const services = business?.services ?? []

  const initialServiceId = Number(searchParams.get('serviceId')) || services[0]?.id || 0
  const [selectedServiceId, setSelectedServiceId] = useState<number>(initialServiceId)
  const activeServiceId =
    services.find((s) => s.id === selectedServiceId)?.id ?? services[0]?.id ?? null
  const activeService = services.find((s) => s.id === activeServiceId) ?? null

  const [currentDate] = useState(() => new Date())
  const businessTodayYmd = business
    ? toYyyyMmDd(currentDate, business.timezone)
    : toYyyyMmDd(currentDate)

  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const date = selectedDate ?? businessTodayYmd
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null)
  const [clientNotes, setClientNotes] = useState('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const { data: availability, isLoading: loadingSlots } = useAvailability(
    slug,
    activeServiceId,
    date,
  )
  const createAppointment = useCreateAppointment()

  if (loadingBiz) return <Spinner label="Loading booking options..." />
  if (!business) return <Alert tone="rose" message="Business not found." />

  const handleBook = async () => {
    if (!user) {
      navigate('/login')
      return
    }
    if (!activeService || !selectedSlot) return

    setErrorMsg(null)
    try {
      const created = await createAppointment.mutateAsync({
        business_id: business.id,
        service_id: activeService.id,
        starts_at: selectedSlot.starts_at,
        client_notes: clientNotes || undefined,
      })
      notify({
        tone: 'success',
        title: 'Reservation submitted',
        description: `Reference ${created.reference_code} is ${created.status}.`,
      })
      navigate(`/bookings/${created.id}`)
    } catch (err) {
      setErrorMsg(extractApiError(err).message)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        to={`/businesses/${business.slug}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to {business.name}
      </Link>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="space-y-6 p-6 lg:col-span-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Schedule Appointment</h1>
            <p className="mt-1 text-sm text-zinc-500">
              Select a service, choose a date, and reserve an open time slot at {business.name}.
            </p>
          </div>

          {errorMsg && <Alert tone="rose" message={errorMsg} />}

          {services.length === 0 ? (
            <Alert tone="amber" message="This business has no active services available to book." />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Service"
                  value={activeServiceId ?? ''}
                  onChange={(e) => {
                    setSelectedServiceId(Number(e.target.value))
                    setSelectedSlot(null)
                  }}
                >
                  {services.map((svc) => (
                    <option key={svc.id} value={svc.id}>
                      {svc.name} ({svc.duration_minutes}m — {formatMoney(svc.price_cents, svc.currency)})
                    </option>
                  ))}
                </Select>

                <div className="space-y-1.5">
                  <label htmlFor="booking-date" className="block text-xs font-semibold tracking-wide text-zinc-700">
                    Date
                  </label>
                  <input
                    id="booking-date"
                    type="date"
                    min={businessTodayYmd}
                    value={date}
                    onChange={(e) => {
                      setSelectedDate(e.target.value)
                      setSelectedSlot(null)
                    }}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                  />
                </div>
              </div>

              <div className="space-y-2 border-t border-zinc-100 pt-4">
                <h2 className="text-sm font-semibold text-zinc-900">Available Time Slots</h2>
                <SlotPicker
                  slots={availability?.slots ?? []}
                  isLoading={loadingSlots}
                  selectedStart={selectedSlot?.starts_at ?? null}
                  onSelect={setSelectedSlot}
                  timezone={business.timezone}
                />
              </div>

              <Textarea
                label="Notes for the provider (optional)"
                rows={3}
                value={clientNotes}
                onChange={(e) => setClientNotes(e.target.value)}
                placeholder="Any preferences, accessibility needs, or special requests..."
              />
            </>
          )}
        </Card>

        <div className="lg:col-span-4">
          <Card className="sticky top-24 space-y-5 p-6">
            <div>
              <p className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                Booking Summary
              </p>
              <h2 className="mt-1 text-lg font-bold text-zinc-950">{business.name}</h2>
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-zinc-500">
                <MapPin className="h-3.5 w-3.5" />
                {business.address}, {business.city}
              </p>
            </div>

            {activeService && (
              <div className="space-y-2.5 border-y border-zinc-100 py-4 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-zinc-500">Service</span>
                  <span className="text-right font-semibold text-zinc-900">{activeService.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500">Duration</span>
                  <span className="inline-flex items-center gap-1 font-medium text-zinc-800">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDuration(activeService.duration_minutes)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500">Date</span>
                  <span className="font-mono text-xs font-semibold text-zinc-800">{date}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500">Time</span>
                  <span className="font-mono text-xs font-semibold text-teal-700">
                    {selectedSlot
                      ? `${selectedSlot.local_start} – ${selectedSlot.local_end}`
                      : 'Select a slot'}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
                  <span className="font-semibold text-zinc-900">Total</span>
                  <span className="text-xl font-extrabold text-zinc-950">
                    {formatMoney(activeService.price_cents, activeService.currency)}
                  </span>
                </div>
              </div>
            )}

            {user ? (
              user.role === 'admin' ? (
                <Alert tone="amber" message="Administrator accounts cannot create client bookings." />
              ) : (
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={handleBook}
                  disabled={!selectedSlot || !activeService}
                  isLoading={createAppointment.isPending}
                >
                  <CalendarCheck2 className="h-4 w-4" />
                  Confirm Reservation
                </Button>
              )
            ) : (
              <Link
                to="/login"
                className="inline-flex w-full items-center justify-center rounded-lg bg-zinc-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
              >
                Sign in to reserve
              </Link>
            )}

            <p className="text-[11px] leading-relaxed text-zinc-500">
              {business.auto_confirm_bookings
                ? 'This business confirms reservations automatically.'
                : 'Your booking starts as Pending until confirmed by the business owner.'}
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}
