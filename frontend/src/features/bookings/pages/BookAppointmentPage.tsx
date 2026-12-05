import { ArrowLeft, CalendarCheck2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { Select, Textarea } from '../../../components/ui/FormFields'
import { Alert, Card, Spinner } from '../../../components/ui/Primitives'
import { extractApiError } from '../../../lib/axios'
import { formatMoney, toYyyyMmDd } from '../../../lib/date'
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

  const { data: business, isLoading: loadingBiz } = usePublicBusiness(slug)
  const services = business?.services ?? []

  const initialServiceId = Number(searchParams.get('serviceId')) || services[0]?.id || 0
  const [selectedServiceId, setSelectedServiceId] = useState<number>(initialServiceId)
  const activeServiceId =
    services.find((s) => s.id === selectedServiceId)?.id ?? services[0]?.id ?? null
  const activeService = services.find((s) => s.id === activeServiceId) ?? null

  const [todayYmd] = useState<string>(() => toYyyyMmDd(new Date()))
  const [date, setDate] = useState<string>(todayYmd)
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
      await createAppointment.mutateAsync({
        business_id: business.id,
        service_id: activeService.id,
        starts_at: selectedSlot.starts_at,
        client_notes: clientNotes || undefined,
      })
      navigate('/bookings')
    } catch (err) {
      setErrorMsg(extractApiError(err).message)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        to={`/businesses/${business.slug}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to {business.name}
      </Link>

      <Card className="space-y-6 p-6 sm:p-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Book an Appointment</h1>
          <p className="text-sm text-slate-500">at {business.name}</p>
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
                <label htmlFor="booking-date" className="block text-sm font-medium text-slate-700">
                  Date
                </label>
                <input
                  id="booking-date"
                  type="date"
                  min={todayYmd}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value)
                    setSelectedSlot(null)
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-slate-800">Select Time Slot</h2>
              <SlotPicker
                slots={availability?.slots ?? []}
                isLoading={loadingSlots}
                selectedStart={selectedSlot?.starts_at ?? null}
                onSelect={setSelectedSlot}
                timezone={business.timezone}
              />
            </div>

            <Textarea
              label="Notes for the business (optional)"
              rows={3}
              value={clientNotes}
              onChange={(e) => setClientNotes(e.target.value)}
              placeholder="Any preferences or special requests..."
            />

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4">
              {activeService && (
                <div className="text-sm text-slate-600">
                  Total:{' '}
                  <span className="text-base font-bold text-slate-900">
                    {formatMoney(activeService.price_cents, activeService.currency)}
                  </span>{' '}
                  · {activeService.duration_minutes} mins
                </div>
              )}

              {user ? (
                user.role === 'admin' ? (
                  <Alert tone="amber" message="Admin accounts cannot create client bookings." />
                ) : (
                  <Button
                    onClick={handleBook}
                    disabled={!selectedSlot}
                    isLoading={createAppointment.isPending}
                  >
                    <CalendarCheck2 className="h-4 w-4" />
                    Confirm Reservation
                  </Button>
                )
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  Sign in to reserve
                </Link>
              )}
            </div>
          </>
        )}
      </Card>
    </div>
  )
}
