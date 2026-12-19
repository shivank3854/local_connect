import { z } from 'zod';

export const createBookingSchema = z.object({
  providerId: z.string().min(12, 'Valid provider ID is required'),
  serviceId: z.string().optional(),
  scheduledDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  timeSlot: z.string().trim().min(3, 'Time slot is required'),
  addressId: z.string().optional(),
  address: z
    .object({
      label: z.string().trim().default('Home'),
      fullAddress: z.string().trim().min(5, 'Full address is required').max(300),
      landmark: z.string().trim().max(120).optional().default(''),
      locality: z.string().trim().min(2, 'Locality is required').max(100),
      city: z.string().trim().min(2, 'City is required').max(80).default('Bhopal'),
      pincode: z.string().trim().regex(/^\d{6}$/, 'Valid 6-digit pincode is required'),
    })
    .optional(),
  requirements: z.string().trim().max(1000).optional().default(''),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(['accepted', 'rejected', 'confirmed', 'in_progress', 'completed', 'cancelled']),
  note: z.string().trim().max(500).optional().default(''),
});

export const createReviewSchema = z.object({
  bookingId: z.string().min(12, 'Valid booking ID is required'),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5, 'Please write at least 5 characters of feedback').max(1200),
  images: z.array(z.string().trim()).max(4).optional().default([]),
});

export const replyReviewSchema = z.object({
  reply: z.string().trim().min(2, 'Reply cannot be empty').max(600),
});
