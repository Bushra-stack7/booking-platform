import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { AvailableSlot } from '../../../types/models'
import { SlotPicker } from './SlotPicker'

describe('SlotPicker component', () => {
  const mockSlots: AvailableSlot[] = [
    {
      starts_at: '2026-12-10T15:00:00Z',
      ends_at: '2026-12-10T16:00:00Z',
      local_start: '09:00',
      local_end: '10:00',
    },
    {
      starts_at: '2026-12-10T19:00:00Z',
      ends_at: '2026-12-10T20:00:00Z',
      local_start: '13:00',
      local_end: '14:00',
    },
  ]

  it('renders an empty message when no slots are available', () => {
    render(
      <SlotPicker
        slots={[]}
        isLoading={false}
        selectedStart={null}
        onSelect={vi.fn()}
        timezone="America/Chicago"
      />,
    )

    expect(screen.getByText(/No open time slots available on this date/i)).toBeInTheDocument()
  })

  it('renders slots divided into morning and afternoon buckets', () => {
    render(
      <SlotPicker
        slots={mockSlots}
        isLoading={false}
        selectedStart={null}
        onSelect={vi.fn()}
        timezone="America/Chicago"
      />,
    )

    expect(screen.getByText('Morning')).toBeInTheDocument()
    expect(screen.getByText('Afternoon')).toBeInTheDocument()
    expect(screen.getByText('09:00')).toBeInTheDocument()
    expect(screen.getByText('13:00')).toBeInTheDocument()
  })

  it('triggers onSelect when a slot is clicked', async () => {
    const handleSelect = vi.fn()
    const user = userEvent.setup()

    render(
      <SlotPicker
        slots={mockSlots}
        isLoading={false}
        selectedStart={null}
        onSelect={handleSelect}
        timezone="America/Chicago"
      />,
    )

    await user.click(screen.getByText('09:00'))
    expect(handleSelect).toHaveBeenCalledWith(mockSlots[0])
  })
})