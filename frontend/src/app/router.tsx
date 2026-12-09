import { createBrowserRouter } from 'react-router-dom'
import { ProtectedRoute } from '../components/guards/ProtectedRoute'
import { RoleGuard } from '../components/guards/RoleGuard'
import { AppShell } from '../components/layout/AppShell'
import { AdminAppointmentsPage } from '../features/admin/pages/AdminAppointmentsPage'
import { AdminBusinessesPage } from '../features/admin/pages/AdminBusinessesPage'
import { AdminCategoriesPage } from '../features/admin/pages/AdminCategoriesPage'
import { AdminDashboardPage } from '../features/admin/pages/AdminDashboardPage'
import { AdminUsersPage } from '../features/admin/pages/AdminUsersPage'
import { ForgotPasswordPage } from '../features/auth/pages/ForgotPasswordPage'
import { LoginPage } from '../features/auth/pages/LoginPage'
import { ProfilePage } from '../features/auth/pages/ProfilePage'
import { RegisterPage } from '../features/auth/pages/RegisterPage'
import { ResetPasswordPage } from '../features/auth/pages/ResetPasswordPage'
import { AppointmentDetailPage } from '../features/bookings/pages/AppointmentDetailPage'
import { BookAppointmentPage } from '../features/bookings/pages/BookAppointmentPage'
import { ClientBookingsPage } from '../features/bookings/pages/ClientBookingsPage'
import { BusinessDetailPage } from '../features/businesses/pages/BusinessDetailPage'
import { ExploreBusinessesPage } from '../features/businesses/pages/ExploreBusinessesPage'
import { LandingPage } from '../features/businesses/pages/LandingPage'
import { OwnerBusinessProfilePage } from '../features/businesses/pages/OwnerBusinessProfilePage'
import { ServiceDetailPage } from '../features/businesses/pages/ServiceDetailPage'
import { OwnerBookingsPage } from '../features/calendar/pages/OwnerBookingsPage'
import { OwnerCalendarPage } from '../features/calendar/pages/OwnerCalendarPage'
import { ClientDashboardPage } from '../features/dashboard/pages/ClientDashboardPage'
import { OwnerDashboardPage } from '../features/dashboard/pages/OwnerDashboardPage'
import { OwnerStatisticsPage } from '../features/dashboard/pages/OwnerStatisticsPage'
import { OwnerServicesPage } from '../features/services/pages/OwnerServicesPage'
import { OwnerWorkingHoursPage } from '../features/working-hours/pages/OwnerWorkingHoursPage'

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: '/', element: <LandingPage /> },
      { path: '/explore', element: <ExploreBusinessesPage /> },
      { path: '/businesses/:slug', element: <BusinessDetailPage /> },
      { path: '/businesses/:slug/services/:serviceId', element: <ServiceDetailPage /> },
      { path: '/businesses/:slug/book', element: <BookAppointmentPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
      { path: '/reset-password', element: <ResetPasswordPage /> },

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
            children: [
              { path: '/bookings', element: <ClientBookingsPage /> },
              { path: '/bookings/:id', element: <AppointmentDetailPage /> },
            ],
          },
          {
            element: <RoleGuard allowed={['business_owner']} />,
            children: [
              { path: '/owner', element: <OwnerDashboardPage /> },
              { path: '/owner/business', element: <OwnerBusinessProfilePage /> },
              { path: '/owner/services', element: <OwnerServicesPage /> },
              { path: '/owner/working-hours', element: <OwnerWorkingHoursPage /> },
              { path: '/owner/calendar', element: <OwnerCalendarPage /> },
              { path: '/owner/bookings', element: <OwnerBookingsPage /> },
              { path: '/owner/statistics', element: <OwnerStatisticsPage /> },
            ],
          },
          {
            element: <RoleGuard allowed={['admin']} />,
            children: [
              { path: '/admin', element: <AdminDashboardPage /> },
              { path: '/admin/businesses', element: <AdminBusinessesPage /> },
              { path: '/admin/appointments', element: <AdminAppointmentsPage /> },
              { path: '/admin/categories', element: <AdminCategoriesPage /> },
              { path: '/admin/users', element: <AdminUsersPage /> },
            ],
          },
        ],
      },
    ],
  },
])
