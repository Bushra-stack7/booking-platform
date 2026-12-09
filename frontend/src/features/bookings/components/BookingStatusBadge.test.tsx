import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BookingStatusBadge, RescheduleStatusBadge } from './BookingStatusBadge'

describe('BookingStatusBadge and RescheduleStatusBadge', () => {
  it('renders correctly for confirmed status', () => {
    render(<BookingStatusBadge status="confirmed" />)
    expect(screen.getByText('Confirmed')).toBeInTheDocument()
  })

  it('renders correctly for pending status', () => {
    render(<BookingStatusBadge status="pending" />)
    expect(screen.getByText('Pending')).toBeInTheDocument()
  })

  it('renders correctly for cancelled status', () => {
    render(<BookingStatusBadge status="cancelled" />)
    expect(screen.getByText('Cancelled')).toBeInTheDocument()
  })

  it('renders null when reschedule status is null', () => {
    const { container } = render(<RescheduleStatusBadge status={null} />)
    expect(container.firstChild).toBeNull()
  })

  it('renders reschedule status label when present', () => {
    render(<RescheduleStatusBadge status="pending" />)
    expect(screen.getByText('Reschedule Pending')).toBeInTheDocument()
  })
})