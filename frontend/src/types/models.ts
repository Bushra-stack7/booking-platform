export type UserRole = 'client' | 'business_owner' | 'admin'
export type BusinessStatus = 'pending' | 'approved' | 'suspended'
export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show'

export interface User {
  id: number
  name: string
  email: string
  phone: string | null
  role: UserRole
  is_active: boolean
  email_verified_at: string | null
  created_at: string
}

export interface Service {
  id: number
  business_id: number
  name: string
  description: string | null
  duration_minutes: number
  price_cents: number
  currency: string
  is_active: boolean
  created_at: string
}

export interface WorkingHour {
  id?: number
  day_of_week: number
  start_time: string
  end_time: string
  is_closed: boolean
}

export interface TimeOff {
  id: number
  business_id: number
  starts_at: string
  ends_at: string
  reason: string | null
  created_at: string
}

export interface Business {
  id: number
  owner_id: number
  name: string
  slug: string
  description: string | null
  category: string
  phone: string
  email: string
  address: string
  city: string
  timezone: string
  status: BusinessStatus
  auto_confirm_bookings: boolean
  slot_interval_minutes: number
  booking_lead_time_minutes: number
  max_advance_booking_days: number
  created_at: string
  owner?: Pick<User, 'id' | 'name' | 'email'>
  services?: Service[]
  working_hours?: WorkingHour[]
}

export interface AppointmentStatusHistory {
  id: number
  from_status: string | null
  to_status: AppointmentStatus
  reason: string | null
  changed_by: Pick<User, 'id' | 'name' | 'role'> | null
  created_at: string
}

export interface Appointment {
  id: number
  reference_code: string
  business_id: number
  service_id: number
  client_id: number
  service_name: string
  duration_minutes: number
  price_cents: number
  currency: string
  starts_at: string
  ends_at: string
  status: AppointmentStatus
  client_notes: string | null
  internal_notes?: string | null
  cancellation_reason: string | null
  confirmed_at: string | null
  cancelled_at: string | null
  created_at: string
  business?: Pick<Business, 'id' | 'name' | 'slug' | 'city' | 'address' | 'phone' | 'timezone'>
  client?: Pick<User, 'id' | 'name' | 'email' | 'phone'>
  status_histories?: AppointmentStatusHistory[]
}

export interface AvailableSlot {
  starts_at: string
  ends_at: string
  local_start: string
  local_end: string
}

export interface OwnerDashboardStats {
  total_appointments: number
  upcoming_appointments: number
  pending_appointments: number
  completed_appointments: number
  cancelled_appointments: number
  no_show_appointments: number
  total_revenue_cents: number
  monthly_revenue_cents: number
  active_services_count: number
}

export interface AdminDashboardStats {
  total_users: number
  active_users: number
  total_businesses: number
  pending_businesses: number
  approved_businesses: number
  suspended_businesses: number
  total_appointments: number
  completed_revenue_cents: number
}
