import { z } from 'zod';
import {
  PROVIDER_IDS,
  RIDE_CATEGORIES,
  THEME_MODES,
} from '@ridewise/shared-types';

export const coordinatesSchema = z.object({
  latitude: z
    .number()
    .finite()
    .min(-90, 'Latitude must be >= -90')
    .max(90, 'Latitude must be <= 90'),
  longitude: z
    .number()
    .finite()
    .min(-180, 'Longitude must be >= -180')
    .max(180, 'Longitude must be <= 180'),
});

export const locationPointSchema = z.object({
  label: z.string().trim().min(1, 'Location label is required').max(120),
  address: z.string().trim().min(1, 'Address is required').max(300),
  coordinates: coordinatesSchema,
  placeId: z.string().trim().max(256).optional(),
  city: z.string().trim().max(80).optional(),
});

export const rideCategorySchema = z.enum(RIDE_CATEGORIES);
export const providerIdSchema = z.enum(PROVIDER_IDS);
export const themeModeSchema = z.enum(THEME_MODES);

export function areCoordinatesTooClose(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
  minDelta = 0.0002,
): boolean {
  return (
    Math.abs(a.latitude - b.latitude) < minDelta &&
    Math.abs(a.longitude - b.longitude) < minDelta
  );
}

export const rideComparisonRequestSchema = z
  .object({
    pickup: locationPointSchema,
    destination: locationPointSchema,
    categories: z
      .array(rideCategorySchema)
      .min(1, 'Select at least one ride category')
      .max(RIDE_CATEGORIES.length),
    includeDemoQuotes: z.boolean().optional().default(true),
  })
  .refine(
    (data) =>
      !areCoordinatesTooClose(
        data.pickup.coordinates,
        data.destination.coordinates,
      ),
    {
      message: 'Pickup and destination must be different locations.',
      path: ['destination'],
    },
  );

export const bookingRedirectRequestSchema = z.object({
  searchId: z.string().uuid('Invalid search ID'),
  quoteId: z.string().trim().min(1).max(128),
  provider: providerIdSchema,
  category: rideCategorySchema,
  pickup: locationPointSchema,
  destination: locationPointSchema,
  platform: z.enum(['web', 'pwa', 'android']),
});

export const savedLocationCreateSchema = z.object({
  label: z.string().trim().min(1, 'Label is required').max(60),
  tag: z.enum(['home', 'work', 'other']),
  location: locationPointSchema,
});

export const userProfileUpdateSchema = z.object({
  fullName: z.string().trim().min(1).max(100).nullable().optional(),
  phoneNumber: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,15}$/, 'Enter a valid phone number')
    .nullable()
    .optional(),
  defaultCity: z.string().trim().min(2).max(80).optional(),
});

export const userPreferencesUpdateSchema = z.object({
  theme: themeModeSchema.optional(),
  preferredCategories: z.array(rideCategorySchema).min(1).optional(),
  showDemoQuotes: z.boolean().optional(),
  defaultPickupLocationId: z.string().uuid().nullable().optional(),
});
