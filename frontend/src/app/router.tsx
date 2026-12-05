import { createBrowserRouter, Navigate } from 'react-router-dom'
import { ProtectedRoute } from '../components/guards/ProtectedRoute'
import { RoleGuard } from '../components/guards/RoleGuard'
import { AppShell } from '../components/layout/AppShell'
import { AdminAppointmentsPage } from '../features/admin/pages/AdminAppointmentsPage'
import { AdminBusinessesPage } from '../features/admin/pages/AdminBusinessesPage'
import { AdminDashboardPage } from '../features/admin/pages/AdminDashboardPage'
import { AdminUsersPage } from '../features/admin/pages/AdminUsersPage'
import { LoginPage } from '../features/auth/pages/LoginPage'
import { ProfilePage } from '../features/auth/pages/ProfilePage'
import { RegisterPage } from '../features/auth/pages/RegisterPage'
import { BookAppointmentPage } from '../features/bookings/pages/BookAppointmentPage'
import { ClientBookingsPage } from '../features/bookings/pages/ClientBookingsPage'
import { ClientDashboardPage } from '../features/dashboard/pages/ClientDashboardPage'
import { BusinessDetailPage } from '../features/businesses/pages/BusinessDetailPage'
import { ExploreBusinessesPage } from '../features/businesses/pages/ExploreBusinessesPage'
import { OwnerBusinessProfilePage } from '../features/businesses/pages/OwnerBusinessProfilePage'
import { OwnerCalendarPage } from '../features/calendar/pages/OwnerCalendarPage'
import { OwnerDashboardPage } from '../features/dashboard/pages/OwnerDashboardPage'
import { OwnerServicesPage } from '../features/services/pages/OwnerServicesPage'
import { OwnerWorkingHoursPage } from '../features/working-hours/pages/OwnerWorkingHoursPage'

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: '/', element: <Navigate to="/explore" replace /> },
      { path: '/explore', element: <ExploreBusinessesPage /> },
      { path: '/businesses/:slug', element: <BusinessDetailPage /> },
      { path: '/businesses/:slug/book', element: <BookAppointmentPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },

      {
        element: <ProtectedRoute />,
        children: [
          { path: '/profile', element: <ProfilePage /> },
          {
            element: <RoleGuard allowed={['client']} />,
            children: [{ path: '/client', element: <ClientDashboardPage /> }],
          },
          {
            element: <RoleGuard allowed={['client', 'business_owner']} />,
            children: [{ path: '/bookings', element: <ClientBookingsPage /> }],
          },
          {
            element: <RoleGuard allowed={['business_owner']} />,
            children: [
              { path: '/owner', element: <OwnerDashboardPage /> },
              { path: '/owner/business', element: <OwnerBusinessProfilePage /> },
              { path: '/owner/services', element: <OwnerServicesPage /> },
              { path: '/owner/working-hours', element: <OwnerWorkingHoursPage /> },
              { path: '/owner/calendar', element: <OwnerCalendarPage /> },
            ],
          },
          {
            element: <RoleGuard allowed={['admin']} />,
            children: [
              { path: '/admin', element: <AdminDashboardPage /> },
              { path: '/admin/businesses', element: <AdminBusinessesPage /> },
              { path: '/admin/appointments', element: <AdminAppointmentsPage /> },
              { path: '/admin/users', element: <AdminUsersPage /> },
            ],
          },
        ],
      },
    ],
  },
])
