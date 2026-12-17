import { createBrowserRouter } from 'react-router-dom'
import { ProtectedRoute } from '../components/guards/ProtectedRoute'
import { RoleGuard } from '../components/guards/RoleGuard'
import { AppShell } from '../components/layout/AppShell'
import {
  AdminAppointmentsPage,
  AdminBusinessesPage,
  AdminCategoriesPage,
  AdminDashboardPage,
  AdminUsersPage,
  AppointmentDetailPage,
  BookAppointmentPage,
  BusinessDetailPage,
  ClientBookingsPage,
  ClientDashboardPage,
  ExploreBusinessesPage,
  ForgotPasswordPage,
  LandingPage,
  LoginPage,
  OwnerBookingsPage,
  OwnerBusinessProfilePage,
  OwnerCalendarPage,
  OwnerDashboardPage,
  OwnerServicesPage,
  OwnerStatisticsPage,
  OwnerWorkingHoursPage,
  ProfilePage,
  RegisterPage,
  ResetPasswordPage,
  ServiceDetailPage,
} from './lazyPages'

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
