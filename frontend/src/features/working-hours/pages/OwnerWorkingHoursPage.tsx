import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Alert, Card, Spinner } from '../../../components/ui/Primitives'
import { extractApiError } from '../../../lib/axios'
import { DAY_NAMES } from '../../../lib/date'
import type { WorkingHour } from '../../../types/models'
import { useActiveOwnerBusiness } from '../../businesses/hooks/useActiveOwnerBusiness'
import { useOwnerWorkingHours, useUpsertWorkingHours } from '../api/workingHoursApi'

function buildDefaultWeek(): WorkingHour[] {
  return DAY_NAMES.map((_, day) => ({
    day_of_week: day,
    start_time: '09:00',
    end_time: '17:00',
    is_closed: day === 0 || day === 6,
  }))
}

export function OwnerWorkingHoursPage() {
  const { activeBusiness, isLoading: loadingBiz } = useActiveOwnerBusiness()
  const { data: savedHours, isLoading: loadingHours } = useOwnerWorkingHours(activeBusiness?.id)
  const upsertHours = useUpsertWorkingHours(activeBusiness?.id ?? 0)

  const [draftShifts, setDraftShifts] = useState<WorkingHour[] | null>(null)
  const [feedback, setFeedback] = useState<{ tone: 'emerald' | 'rose'; message: string } | null>(null)

  const shifts =
    draftShifts ?? (savedHours && savedHours.length > 0 ? savedHours : buildDefaultWeek())

  if (loadingBiz || loadingHours) return <Spinner label="Loading schedule..." />
  if (!activeBusiness) {
    return (
      <Alert
        tone="amber"
        message="Please create your business profile first before configuring working hours."
      />
    )
  }

  const updateShift = (index: number, patch: Partial<WorkingHour>) => {
    setDraftShifts(shifts.map((item, i) => (i === index ? { ...item, ...patch } : item)))
  }

  const toggleDayClosed = (day: number, closed: boolean) => {
    const others = shifts.filter((s) => s.day_of_week !== day)
    setDraftShifts(
      [
        ...others,
        {
          day_of_week: day,
          start_time: '09:00',
          end_time: '17:00',
          is_closed: closed,
        },
      ].sort((a, b) => a.day_of_week - b.day_of_week || a.start_time.localeCompare(b.start_time)),
    )
  }

  const addSplitShift = (day: number) => {
    setDraftShifts([
      ...shifts.filter((s) => !(s.day_of_week === day && s.is_closed)),
      {
        day_of_week: day,
        start_time: '13:00',
        end_time: '17:00',
        is_closed: false,
      },
    ])
  }

  const removeShift = (index: number, day: number) => {
    const next = shifts.filter((_, i) => i !== index)
    if (!next.some((s) => s.day_of_week === day)) {
      next.push({ day_of_week: day, start_time: '00:00', end_time: '00:00', is_closed: true })
    }
    setDraftShifts(next)
  }

  const handleSave = async () => {
    setFeedback(null)
    try {
      const updated = await upsertHours.mutateAsync(shifts)
      setDraftShifts(updated)
      setFeedback({ tone: 'emerald', message: 'Working hours saved.' })
    } catch (err) {
      setFeedback({ tone: 'rose', message: extractApiError(err).message })
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Weekly Working Hours</h1>
          <p className="text-sm text-slate-500">
            Timezone: <span className="font-medium text-slate-700">{activeBusiness.timezone}</span>.
            Add split shifts for lunch breaks.
          </p>
        </div>
        <Button onClick={handleSave} isLoading={upsertHours.isPending}>
          Save Schedule
        </Button>
      </div>

      {feedback && <Alert tone={feedback.tone} message={feedback.message} />}

      <Card className="divide-y divide-slate-200">
        {DAY_NAMES.map((dayName, day) => {
          const dayEntries = shifts
            .map((item, idx) => ({ item, idx }))
            .filter(({ item }) => item.day_of_week === day)

          const isClosed = dayEntries.length === 0 || dayEntries.every(({ item }) => item.is_closed)

          return (
            <div key={dayName} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-center gap-3 sm:w-44">
                <input
                  type="checkbox"
                  checked={!isClosed}
                  onChange={(e) => toggleDayClosed(day, !e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-sm font-semibold text-slate-800">{dayName}</span>
              </div>

              {isClosed ? (
                <span className="text-sm text-slate-400">Closed</span>
              ) : (
                <div className="flex-1 space-y-2">
                  {dayEntries.map(({ item, idx }) => (
                    <div key={idx} className="flex flex-wrap items-center gap-2">
                      <input
                        type="time"
                        value={item.start_time}
                        onChange={(e) => updateShift(idx, { start_time: e.target.value })}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                      />
                      <span className="text-slate-400">to</span>
                      <input
                        type="time"
                        value={item.end_time}
                        onChange={(e) => updateShift(idx, { end_time: e.target.value })}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => removeShift(idx, day)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Remove shift"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => addSplitShift(day)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add shift
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </Card>
    </div>
  )
}
