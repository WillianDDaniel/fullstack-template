import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema } from '../../src/schemas/auth.schema.js';

describe('loginSchema', () => {
  const credentials = { email: 'user@example.test', password: 'valid-password' };

  it('defaults to a non-persistent session', () => {
    expect(loginSchema.parse(credentials)).toEqual({ ...credentials, rememberMe: false });
  });

  it('accepts an explicit persistent session', () => {
    expect(loginSchema.parse({ ...credentials, rememberMe: true }).rememberMe).toBe(true);
  });

  it('trims the email before validating it', () => {
    expect(loginSchema.parse({ ...credentials, email: `  ${credentials.email}  ` }).email).toBe(credentials.email);
  });

  it('rejects an invalid email or a short password', () => {
    expect(loginSchema.safeParse({ ...credentials, email: 'invalid' }).success).toBe(false);
    expect(loginSchema.safeParse({ ...credentials, password: 'short' }).success).toBe(false);
  });
});

describe('registerSchema', () => {
  const input = {
    name: '  Test User  ',
    email: '  USER@example.test  ',
    password: 'valid-password',
    confirmPassword: 'valid-password',
  };

  it('trims the name and normalizes the email', () => {
    expect(registerSchema.parse(input)).toEqual({
      ...input,
      name: 'Test User',
      email: 'user@example.test',
    });
  });

  it('returns the password confirmation error on the correct field', () => {
    const result = registerSchema.safeParse({ ...input, confirmPassword: 'different-password' });

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ path: ['confirmPassword'], message: 'Passwords do not match.' }),
    ]);
  });
});
