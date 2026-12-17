import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminDashboardPage } from './AdminDashboardPage'

const { mockUseAdminDashboard } = vi.hoisted(() => ({ mockUseAdminDashboard: vi.fn() }))

vi.mock('../api/adminApi', () => ({
  useAdminDashboard: () => mockUseAdminDashboard(),
}))

describe('AdminDashboardPage', () => {
  beforeEach(() => {
    mockUseAdminDashboard.mockReset()
  })

  it('shows the API error and lets an administrator retry loading metrics', () => {
    const refetch = vi.fn()
    mockUseAdminDashboard.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error('Dashboard is unavailable'),
      refetch,
      isFetching: false,
    })

    render(<AdminDashboardPage />)

    expect(screen.getByText('Dashboard is unavailable')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(refetch).toHaveBeenCalledOnce()
  })
})
