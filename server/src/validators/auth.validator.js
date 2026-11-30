import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('A valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
});

export const updateMeSchema = z.object({
  name: z.string().min(2).optional(),
  avatar: z.string().optional(),
  phone: z.string().optional(),
});

/** First-run super admin. Stricter than a normal create: this one self-serves. */
export const bootstrapSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('A valid email is required'),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters')
    .regex(/[a-z]/, 'Password needs a lowercase letter')
    .regex(/[A-Z]/, 'Password needs an uppercase letter')
    .regex(/[0-9]/, 'Password needs a number'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('A valid email is required'),
});

export const verifyOtpSchema = z.object({
  email: z.string().email('A valid email is required'),
  otp: z.string().length(4, 'OTP must be 4 digits'),
});

export const resetPasswordSchema = z.object({
  email: z.string().email('A valid email is required'),
  otp: z.string().length(4, 'OTP must be 4 digits'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
});

