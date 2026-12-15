import { z } from 'zod';
import { registerSchema } from './auth.schema.js';

export const updateUserSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().max(254).pipe(z.email()).transform((email) => email.toLowerCase()),
});

export const createUserSchema = updateUserSchema.extend({
  password: registerSchema.shape.password,
});

export const profileSchema = z.strictObject({
  name: updateUserSchema.shape.name,
  avatarUrl: z.string().trim().max(2048).pipe(z.url({ protocol: /^https?$/ })).nullable(),
});
