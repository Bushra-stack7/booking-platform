import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from '../../types/models'
import { ProtectedRoute } from './ProtectedRoute'
import { RoleGuard } from './RoleGuard'

const { mockUseAuth } = vi.hoisted(() => ({ mockUseAuth: vi.fn() }))

vi.mock('../../features/auth/hooks/useAuth', () => ({
  useAuth: () => mockUseAuth(),
}))

const user = (role: User['role']): User => ({
  id: 1,
  name: 'Test User',
  email: 'test@example.com',
  phone: null,
  role,
  is_active: true,
  email_verified_at: '2026-01-01T00:00:00Z',
  created_at: '2026-01-01T00:00:00Z',
})

describe('route guards', () => {
  beforeEach(() => {
    mockUseAuth.mockReset()
  })

  it('shows session loading state while authentication is unresolved', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      isLoading: true,
      sessionError: null,
      retrySession: vi.fn(),
    })

    render(
      <MemoryRouter>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<div>Private page</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Checking your session...')).toBeInTheDocument()
  })

  it('redirects unauthenticated users to login', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      isLoading: false,
      sessionError: null,
      retrySession: vi.fn(),
    })

    render(
      <MemoryRouter initialEntries={[{ pathname: '/profile' }]}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<div>Private page</div>} />
          </Route>
          <Route path="/login" element={<div>Login page</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Login page')).toBeInTheDocument()
  })

  it('allows the expected role and renders nested content', () => {
    mockUseAuth.mockReturnValue({ user: user('admin'), isLoading: false })

    render(
      <MemoryRouter>
        <Routes>
          <Route element={<RoleGuard allowed={['admin']} />}>
            <Route path="/" element={<div>Admin content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Admin content')).toBeInTheDocument()
  })

  it('redirects a signed-in user without the required role', () => {
    mockUseAuth.mockReturnValue({ user: user('client'), isLoading: false })

    render(
      <MemoryRouter>
        <Routes>
          <Route element={<RoleGuard allowed={['admin']} />}>
            <Route path="/" element={<div>Admin content</div>} />
          </Route>
          <Route path="/client" element={<div>Client dashboard</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Client dashboard')).toBeInTheDocument()
  })
})
