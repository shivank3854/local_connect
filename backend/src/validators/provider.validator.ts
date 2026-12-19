import { z } from 'zod';

const indianPhoneRegex = /^[6-9]\d{9}$/;

const providerProfileFields = {
  profession: z.string().trim().min(2, 'Profession is required').max(100),
  categoryId: z.string().trim().optional(),
  categorySlug: z.string().trim().optional(),
  experienceYears: z.coerce.number().min(0).max(60),
  skills: z.array(z.string().trim().min(1)).min(1, 'Add at least one skill'),
  description: z.string().trim().min(20, 'Description must be at least 20 characters').max(1500),
  city: z.string().trim().min(2).max(80).default('Bhopal'),
  serviceAreas: z.array(z.string().trim().min(2)).min(1, 'Add at least one service area/locality'),
  basePrice: z.coerce.number().min(50, 'Base price must be at least ₹50'),
  pricingUnit: z.enum(['per visit', 'per hour', 'per job', 'per session', 'per day']).default('per visit'),
  availability: z
    .object({
      days: z.array(z.string().trim()).min(1),
      slots: z.array(z.string().trim()).min(1),
    })
    .optional(),
  profileImage: z.string().trim().optional().default(''),
  portfolioImages: z.array(z.string().trim()).optional().default([]),
  verificationDocuments: z
    .array(
      z.object({
        docType: z.string().trim().min(2),
        docNumberMasked: z.string().trim().optional().default(''),
        url: z.string().trim().min(5),
      })
    )
    .optional()
    .default([]),
};

export const registerProviderSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100),
    email: z.string().trim().email().toLowerCase(),
    phone: z.string().trim().regex(indianPhoneRegex, 'Enter a valid 10-digit Indian mobile number'),
    password: z.string().min(8).max(128),
    confirmPassword: z.string(),
    ...providerProfileFields,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => Boolean(data.categoryId || data.categorySlug), {
    message: 'Service category is required',
    path: ['categorySlug'],
  });

export const updateProviderProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().regex(indianPhoneRegex).optional(),
  profession: z.string().trim().min(2).max(100).optional(),
  categoryId: z.string().trim().optional(),
  categorySlug: z.string().trim().optional(),
  experienceYears: z.coerce.number().min(0).max(60).optional(),
  skills: z.array(z.string().trim().min(1)).min(1).optional(),
  description: z.string().trim().min(20).max(1500).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  serviceAreas: z.array(z.string().trim().min(2)).min(1).optional(),
  basePrice: z.coerce.number().min(50).optional(),
  pricingUnit: z.enum(['per visit', 'per hour', 'per job', 'per session', 'per day']).optional(),
  profileImage: z.string().trim().optional(),
  portfolioImages: z.array(z.string().trim()).optional(),
  verificationDocuments: z
    .array(
      z.object({
        docType: z.string().trim().min(2),
        docNumberMasked: z.string().trim().optional().default(''),
        url: z.string().trim().min(5),
      })
    )
    .optional(),
});

export const updateAvailabilitySchema = z.object({
  isAvailable: z.boolean().optional(),
  availability: z
    .object({
      days: z.array(z.string().trim()).min(1),
      slots: z.array(z.string().trim()).min(1),
    })
    .optional(),
});

export const providerServiceSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(600).optional().default(''),
  price: z.coerce.number().min(50),
  pricingUnit: z.enum(['per visit', 'per hour', 'per job', 'per session', 'per day']).default('per job'),
  estimatedDurationMins: z.coerce.number().min(15).max(720).default(60),
  isActive: z.boolean().optional().default(true),
});
