import { afterEach, expect, it, vi } from 'vitest';

const { PrismaPg, PrismaClient } = vi.hoisted(() => ({
  PrismaPg: vi.fn(class {}),
  PrismaClient: vi.fn(class {}),
}));

vi.mock('dotenv/config', () => ({}));
vi.mock('@prisma/adapter-pg', () => ({ PrismaPg }));
vi.mock('../../src/generated/prisma/client.js', () => ({ PrismaClient }));

afterEach(() => {
  vi.unstubAllEnvs();
});

it('initializes the PostgreSQL adapter from the configured connection string', async () => {
  const connectionString = 'postgresql://test:password@localhost:5432/test';
  vi.stubEnv('NEON_DATABASE_URL', connectionString);

  const { prisma } = await import('../../src/lib/prisma.js');

  expect(PrismaPg).toHaveBeenCalledExactlyOnceWith({ connectionString });
  expect(PrismaClient).toHaveBeenCalledExactlyOnceWith({ adapter: PrismaPg.mock.instances[0] });
  expect(prisma).toBe(PrismaClient.mock.instances[0]);
});
