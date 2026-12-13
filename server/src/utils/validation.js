import { z } from 'zod'

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(60),
  lastName: z.string().trim().min(1, 'Last name is required').max(60),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z.string().trim().max(30).optional().default(''),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
})

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const profileUpdateSchema = z.object({
  firstName: z.string().trim().min(1).max(60).optional(),
  lastName: z.string().trim().min(1).max(60).optional(),
  phone: z.string().trim().max(30).optional(),
  passportNumber: z.string().trim().max(25).optional(),
  nationality: z.string().trim().max(60).optional(),
})

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
})

const airportSchema = z.object({
  code: z.string().trim().length(3, 'Airport IATA code must be 3 letters'),
  city: z.string().trim().min(1),
  country: z.string().trim().min(1),
  airportName: z.string().trim().min(1),
})

export const flightCreateSchema = z.object({
  flightNumber: z.string().trim().min(3).max(12),
  airline: z.string().trim().min(2).max(80),
  airlineCode: z.string().trim().min(2).max(4),
  aircraft: z.string().trim().min(2).max(80).optional().default('Boeing 787-9 Dreamliner'),
  origin: airportSchema,
  destination: airportSchema,
  departureTime: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM format'),
  arrivalTime: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM format'),
  durationMinutes: z.coerce.number().int().min(30).max(1800),
  stops: z.coerce.number().int().min(0).max(3).optional().default(0),
  stopoverCity: z.string().trim().max(60).optional().default(''),
  gate: z.string().trim().min(1).max(10).optional().default('A12'),
  terminal: z.string().trim().min(1).max(10).optional().default('T1'),
  status: z.enum(['On Time', 'Boarding', 'Delayed', 'Cancelled']).optional().default('On Time'),
  fares: z.object({
    economy: z.coerce.number().positive(),
    premium: z.coerce.number().positive(),
    business: z.coerce.number().positive(),
    first: z.coerce.number().positive(),
  }),
  baggage: z
    .object({
      cabin: z.string().trim().min(1).default('7 kg carry-on'),
      checked: z.string().trim().min(1).default('30 kg checked'),
    })
    .optional(),
  refundable: z.boolean().optional().default(true),
  changeFee: z.coerce.number().min(0).optional().default(45),
  seatRows: z.coerce.number().int().min(4).max(40).optional().default(12),
})

export const flightUpdateSchema = flightCreateSchema.partial()

const passengerSchema = z.object({
  type: z.enum(['adult', 'child', 'infant']).optional().default('adult'),
  firstName: z.string().trim().min(1, 'Passenger first name is required').max(60),
  lastName: z.string().trim().min(1, 'Passenger last name is required').max(60),
  dateOfBirth: z.string().trim().optional().default(''),
  passportNumber: z.string().trim().max(25).optional().default(''),
  nationality: z.string().trim().max(60).optional().default(''),
  seatNumber: z.string().trim().max(5).optional().default(''),
  mealPreference: z
    .enum(['Standard', 'Halal', 'Vegetarian', 'Vegan', 'Gluten-Free'])
    .optional()
    .default('Standard'),
})

export const bookingCreateSchema = z.object({
  flightId: z.string().trim().min(1, 'Flight ID is required'),
  tripType: z.enum(['oneway', 'round']).optional().default('round'),
  departDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Departure date must be YYYY-MM-DD'),
  returnDate: z.string().optional().default(''),
  cabin: z.enum(['economy', 'premium', 'business', 'first']).optional().default('economy'),
  passengers: z.array(passengerSchema).min(1).max(9),
  seats: z.array(z.string().trim().min(2).max(4)).optional().default([]),
  contact: z.object({
    email: z.string().trim().email('Valid contact email is required'),
    phone: z.string().trim().min(6, 'Valid phone number is required').max(30),
    emergencyName: z.string().trim().max(80).optional().default(''),
    emergencyPhone: z.string().trim().max(30).optional().default(''),
  }),
  promoCode: z.string().trim().max(20).optional().default(''),
  specialRequests: z.string().trim().max(500).optional().default(''),
  paymentSummary: z
    .object({
      method: z.string().trim().default('Card'),
      last4: z.string().trim().length(4).default('4242'),
      cardholderName: z.string().trim().max(80).default(''),
    })
    .optional(),
})

export const bookingUpdateSchema = z.object({
  passengers: z.array(passengerSchema).min(1).max(9).optional(),
  seats: z.array(z.string().trim().min(2).max(4)).optional(),
  contact: z
    .object({
      email: z.string().trim().email().optional(),
      phone: z.string().trim().min(6).max(30).optional(),
      emergencyName: z.string().trim().max(80).optional(),
      emergencyPhone: z.string().trim().max(30).optional(),
    })
    .optional(),
  specialRequests: z.string().trim().max(500).optional(),
  status: z.enum(['Confirmed', 'Checked-In', 'Cancelled']).optional(),
})

export const destinationCreateSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens'),
  city: z.string().trim().min(1).max(80),
  country: z.string().trim().min(1).max(80),
  airportCode: z.string().trim().length(3),
  image: z.string().trim().min(1),
  alt: z.string().trim().min(1).max(200),
  description: z.string().trim().min(10).max(500),
  fromPrice: z.coerce.number().positive(),
  tag: z.string().trim().min(1).max(40),
  highlights: z.array(z.string().trim().min(1)).optional().default([]),
  bestSeason: z.string().trim().max(80).optional().default('Year-round'),
  featured: z.boolean().optional().default(true),
})

export const destinationUpdateSchema = destinationCreateSchema.partial()

export const reviewCreateSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(100),
  comment: z.string().trim().min(10, 'Comment must be at least 10 characters').max(1000),
  cabinFlown: z.enum(['economy', 'premium', 'business', 'first']).optional().default('economy'),
})

export const reviewUpdateSchema = reviewCreateSchema.partial()
