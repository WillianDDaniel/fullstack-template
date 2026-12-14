import { z } from 'zod';

export const updateUserSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().max(254).pipe(z.email()).transform((email) => email.toLowerCase()),
});
