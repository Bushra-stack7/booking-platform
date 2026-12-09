import { z } from 'zod'

export const businessSchema = z.object({
  name: z.string().min(2, 'Business name is required.').max(150),
  description: z.string().max(2000).optional().or(z.literal('')),
  category_id: z.coerce.number().int().positive('Please select a category.').optional().nullable(),
  category: z.string().min(2, 'Category is required.').max(80),
  phone: z.string().min(5, 'Phone is required.').max(30),
  email: z.string().email('Valid email is required.'),
  address: z.string().min(3, 'Address is required.').max(255),
  city: z.string().min(2, 'City is required.').max(100),
  timezone: z.string().min(1, 'Timezone is required.'),
  auto_confirm_bookings: z.boolean(),
  slot_interval_minutes: z.coerce.number().int().min(5).max(60),
  booking_lead_time_minutes: z.coerce.number().int().min(0).max(10080),
  max_advance_booking_days: z.coerce.number().int().min(1).max(365),
})

export const serviceSchema = z.object({
  name: z.string().min(2, 'Service name is required.').max(150),
  description: z.string().max(2000).optional().or(z.literal('')),
  duration_minutes: z.coerce
    .number()
    .int()
    .min(5, 'Minimum duration is 5 minutes.')
    .max(480, 'Maximum duration is 480 minutes.')
    .refine((v) => v % 5 === 0, 'Duration must be a multiple of 5 minutes.'),
  price_dollars: z.coerce.number().min(0, 'Price cannot be negative.'),
  currency: z.string().length(3, '3-letter currency code required.'),
  is_active: z.boolean(),
})

export type BusinessFormInput = z.infer<typeof businessSchema>
export type ServiceFormInput = z.infer<typeof serviceSchema>
