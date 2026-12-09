import { Copy, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Alert, Card, PageHeader, Spinner } from '../../../components/ui/Primitives'
import { useToast } from '../../../components/ui/useToast'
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
  const { notify } = useToast()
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
        start_time: '13:30',
        end_time: '17:30',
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

  const copyMondayToWeekdays = () => {
    const mondayEntries = shifts.filter((s) => s.day_of_week === 1)
    if (mondayEntries.length === 0) return
    const weekendOrMon = shifts.filter((s) => s.day_of_week === 0 || s.day_of_week === 1 || s.day_of_week === 6)
    const copied: WorkingHour[] = []
    for (const day of [2, 3, 4, 5]) {
      for (const entry of mondayEntries) {
        copied.push({
          day_of_week: day,
          start_time: entry.start_time,
          end_time: entry.end_time,
          is_closed: entry.is_closed,
        })
      }
    }
    setDraftShifts(
      [...weekendOrMon, ...copied].sort(
        (a, b) => a.day_of_week - b.day_of_week || a.start_time.localeCompare(b.start_time),
      ),
    )
    notify({ tone: 'info', title: 'Copied Monday schedule to Tue–Fri', description: 'Click Save Schedule to apply.' })
  }

  const handleSave = async () => {
    setFeedback(null)
    try {
      const updated = await upsertHours.mutateAsync(shifts)
      setDraftShifts(updated)
      setFeedback({ tone: 'emerald', message: 'Working hours saved.' })
      notify({ tone: 'success', title: 'Working hours saved' })
    } catch (err) {
      setFeedback({ tone: 'rose', message: extractApiError(err).message })
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Weekly Working Hours & Breaks"
        subtitle={`Timezone: ${activeBusiness.timezone}. Add multiple shifts per day to configure lunch or midday breaks.`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={copyMondayToWeekdays}>
              <Copy className="h-3.5 w-3.5" />
              Copy Mon to Tue–Fri
            </Button>
            <Button variant="secondary" onClick={handleSave} isLoading={upsertHours.isPending}>
              Save Schedule
            </Button>
          </>
        }
      />

      {feedback && <Alert tone={feedback.tone} message={feedback.message} />}

      <Card className="divide-y divide-zinc-200">
        {DAY_NAMES.map((dayName, day) => {
          const dayEntries = shifts
            .map((item, idx) => ({ item, idx }))
            .filter(({ item }) => item.day_of_week === day)

          const isClosed = dayEntries.length === 0 || dayEntries.every(({ item }) => item.is_closed)

          return (
            <div key={dayName} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
              <label className="flex cursor-pointer items-center gap-3 sm:w-44">
                <input
                  type="checkbox"
                  checked={!isClosed}
                  onChange={(e) => toggleDayClosed(day, !e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 text-teal-700 focus:ring-teal-700"
                />
                <span className="text-sm font-semibold text-zinc-900">{dayName}</span>
              </label>

              {isClosed ? (
                <span className="text-xs font-medium text-zinc-400">Closed all day</span>
              ) : (
                <div className="flex-1 space-y-2">
                  {dayEntries.map(({ item, idx }) => (
                    <div key={idx} className="flex flex-wrap items-center gap-2">
                      <input
                        type="time"
                        value={item.start_time}
                        onChange={(e) => updateShift(idx, { start_time: e.target.value })}
                        className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-900"
                      />
                      <span className="text-xs text-zinc-400">to</span>
                      <input
                        type="time"
                        value={item.end_time}
                        onChange={(e) => updateShift(idx, { end_time: e.target.value })}
                        className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-900"
                      />
                      <button
                        type="button"
                        onClick={() => removeShift(idx, day)}
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Remove shift"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => addSplitShift(day)}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add shift (break gap)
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
