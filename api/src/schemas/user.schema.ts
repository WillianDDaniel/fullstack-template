import { z } from 'zod';
import { registerSchema } from './auth.schema.js';

export const updateUserSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().max(254).pipe(z.email()).transform((email) => email.toLowerCase()),
});

export const createUserSchema = updateUserSchema.extend({
  password: registerSchema.shape.password,
});
