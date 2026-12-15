import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().pipe(z.email()),
  password: z.string().min(8),
  rememberMe: z.boolean().default(false),
});

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().max(254).pipe(z.email()).transform((email) => email.toLowerCase()),
  password: z.string().refine(
    (password) => Array.from(password).length >= 8,
    'Use at least 8 characters.',
  ),
  confirmPassword: z.string(),
}).refine((input) => input.password === input.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Passwords do not match.',
});

export const changePasswordSchema = z.strictObject({
  currentPassword: loginSchema.shape.password,
  newPassword: registerSchema.shape.password,
});

export type LoginInput = z.infer<typeof loginSchema>;
