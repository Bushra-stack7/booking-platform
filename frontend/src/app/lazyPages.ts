import { lazy } from 'react'

export const AdminAppointmentsPage = lazy(() =>
  import('../features/admin/pages/AdminAppointmentsPage').then((module) => ({
    default: module.AdminAppointmentsPage,
  })),
)
export const AdminBusinessesPage = lazy(() =>
  import('../features/admin/pages/AdminBusinessesPage').then((module) => ({
    default: module.AdminBusinessesPage,
  })),
)
export const AdminCategoriesPage = lazy(() =>
  import('../features/admin/pages/AdminCategoriesPage').then((module) => ({
    default: module.AdminCategoriesPage,
  })),
)
export const AdminDashboardPage = lazy(() =>
  import('../features/admin/pages/AdminDashboardPage').then((module) => ({
    default: module.AdminDashboardPage,
  })),
)
export const AdminUsersPage = lazy(() =>
  import('../features/admin/pages/AdminUsersPage').then((module) => ({
    default: module.AdminUsersPage,
  })),
)
export const AppointmentDetailPage = lazy(() =>
  import('../features/bookings/pages/AppointmentDetailPage').then((module) => ({
    default: module.AppointmentDetailPage,
  })),
)
export const BookAppointmentPage = lazy(() =>
  import('../features/bookings/pages/BookAppointmentPage').then((module) => ({
    default: module.BookAppointmentPage,
  })),
)
export const BusinessDetailPage = lazy(() =>
  import('../features/businesses/pages/BusinessDetailPage').then((module) => ({
    default: module.BusinessDetailPage,
  })),
)
export const ClientBookingsPage = lazy(() =>
  import('../features/bookings/pages/ClientBookingsPage').then((module) => ({
    default: module.ClientBookingsPage,
  })),
)
export const ClientDashboardPage = lazy(() =>
  import('../features/dashboard/pages/ClientDashboardPage').then((module) => ({
    default: module.ClientDashboardPage,
  })),
)
export const ExploreBusinessesPage = lazy(() =>
  import('../features/businesses/pages/ExploreBusinessesPage').then((module) => ({
    default: module.ExploreBusinessesPage,
  })),
)
export const ForgotPasswordPage = lazy(() =>
  import('../features/auth/pages/ForgotPasswordPage').then((module) => ({
    default: module.ForgotPasswordPage,
  })),
)
export const LandingPage = lazy(() =>
  import('../features/businesses/pages/LandingPage').then((module) => ({
    default: module.LandingPage,
  })),
)
export const LoginPage = lazy(() =>
  import('../features/auth/pages/LoginPage').then((module) => ({
    default: module.LoginPage,
  })),
)
export const OwnerBookingsPage = lazy(() =>
  import('../features/calendar/pages/OwnerBookingsPage').then((module) => ({
    default: module.OwnerBookingsPage,
  })),
)
export const OwnerBusinessProfilePage = lazy(() =>
  import('../features/businesses/pages/OwnerBusinessProfilePage').then((module) => ({
    default: module.OwnerBusinessProfilePage,
  })),
)
export const OwnerCalendarPage = lazy(() =>
  import('../features/calendar/pages/OwnerCalendarPage').then((module) => ({
    default: module.OwnerCalendarPage,
  })),
)
export const OwnerDashboardPage = lazy(() =>
  import('../features/dashboard/pages/OwnerDashboardPage').then((module) => ({
    default: module.OwnerDashboardPage,
  })),
)
export const OwnerServicesPage = lazy(() =>
  import('../features/services/pages/OwnerServicesPage').then((module) => ({
    default: module.OwnerServicesPage,
  })),
)
export const OwnerStatisticsPage = lazy(() =>
  import('../features/dashboard/pages/OwnerStatisticsPage').then((module) => ({
    default: module.OwnerStatisticsPage,
  })),
)
export const OwnerWorkingHoursPage = lazy(() =>
  import('../features/working-hours/pages/OwnerWorkingHoursPage').then((module) => ({
    default: module.OwnerWorkingHoursPage,
  })),
)
export const ProfilePage = lazy(() =>
  import('../features/auth/pages/ProfilePage').then((module) => ({
    default: module.ProfilePage,
  })),
)
export const RegisterPage = lazy(() =>
  import('../features/auth/pages/RegisterPage').then((module) => ({
    default: module.RegisterPage,
  })),
)
export const ResetPasswordPage = lazy(() =>
  import('../features/auth/pages/ResetPasswordPage').then((module) => ({
    default: module.ResetPasswordPage,
  })),
)
export const ServiceDetailPage = lazy(() =>
  import('../features/businesses/pages/ServiceDetailPage').then((module) => ({
    default: module.ServiceDetailPage,
  })),
)
