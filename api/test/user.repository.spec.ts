import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserRepository } from '../src/repositories/user.repository.js';

const { prisma } = vi.hoisted(() => ({
  prisma: {
    user: { findUnique: vi.fn(), findMany: vi.fn(), createMany: vi.fn(), updateMany: vi.fn() },
    $queryRaw: vi.fn(),
  },
}));

vi.mock('../src/lib/prisma.js', () => ({ prisma }));

const repository = new UserRepository();
const user = { id: 'test-user', name: 'Test User', email: 'user@example.test', passwordHash: 'hashed' };

describe('UserRepository', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('tries the supplied email before normalizing it', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(user);

    await expect(repository.findByEmail(user.email.toUpperCase())).resolves.toEqual(user);
    expect(prisma.user.findUnique).toHaveBeenCalledExactlyOnceWith({ where: { email: user.email.toUpperCase() } });
  });

  it('retries with the normalized email only when necessary', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(user);

    await expect(repository.findByEmail(user.email.toUpperCase())).resolves.toEqual(user);
    expect(prisma.user.findUnique).toHaveBeenNthCalledWith(2, { where: { email: user.email } });
  });

  it('returns null without retrying a missing lowercase email', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null);

    await expect(repository.findByEmail(user.email)).resolves.toBeNull();
    expect(prisma.user.findUnique).toHaveBeenCalledTimes(1);
  });

  it.each([true, false])('returns %s from the case-insensitive email lookup', async (exists) => {
    prisma.$queryRaw.mockResolvedValueOnce([{ exists }]);

    await expect(repository.emailExists(user.email)).resolves.toBe(exists);
    expect(prisma.$queryRaw).toHaveBeenCalledWith(
      expect.arrayContaining([expect.stringContaining('LOWER("email")')]),
      user.email,
    );
  });

  it.each([{ count: 1, created: true }, { count: 0, created: false }])(
    'returns $created when the insert affects $count rows',
    async ({ count, created }) => {
      const data = { name: user.name, email: user.email, passwordHash: user.passwordHash };
      prisma.user.createMany.mockResolvedValueOnce({ count });

      await expect(repository.create(data)).resolves.toBe(created);
      expect(prisma.user.createMany).toHaveBeenCalledWith({ data, skipDuplicates: true });
    },
  );

  it('looks up a user by ID', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(user);

    await expect(repository.findById(user.id)).resolves.toEqual(user);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { id: user.id } });
  });

  it('returns all users from Prisma', async () => {
    prisma.user.findMany.mockResolvedValueOnce([user]);

    await expect(repository.getUsers()).resolves.toEqual([user]);
    expect(prisma.user.findMany).toHaveBeenCalledExactlyOnceWith();
  });

  it('increments the session version for the selected user', async () => {
    await repository.incrementSessionVersion(user.id);

    expect(prisma.user.updateMany).toHaveBeenCalledWith({
      where: { id: user.id },
      data: { sessionVersion: { increment: 1 } },
    });
  });
});
