import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserRepository } from '../src/repositories/user.repository.js';

const { prisma } = vi.hoisted(() => ({
  prisma: {
    user: { findUnique: vi.fn(), findMany: vi.fn(), count: vi.fn(), createMany: vi.fn(), updateMany: vi.fn() },
  },
}));

vi.mock('../src/lib/prisma.js', () => ({ prisma }));

const repository = new UserRepository();
const user = { id: 'test-user', name: 'Test User', email: 'user@example.test', passwordHash: 'hashed' };

describe('UserRepository', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('looks up an email in lowercase without surrounding whitespace', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(user);

    await expect(repository.findUserByEmail(`  ${user.email.toUpperCase()}  `)).resolves.toEqual(user);
    expect(prisma.user.findUnique).toHaveBeenCalledExactlyOnceWith({ where: { email: user.email } });
  });

  it('returns null when the normalized email is not registered', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null);

    await expect(repository.findUserByEmail(user.email)).resolves.toBeNull();
    expect(prisma.user.findUnique).toHaveBeenCalledExactlyOnceWith({ where: { email: user.email } });
  });

  it.each([{ count: 1, created: true }, { count: 0, created: false }])(
    'returns $created when the insert affects $count rows',
    async ({ count, created }) => {
      const data = { name: user.name, email: user.email, passwordHash: user.passwordHash };
      prisma.user.createMany.mockResolvedValueOnce({ count });

      await expect(repository.create({ ...data, email: `  ${user.email.toUpperCase()}  ` })).resolves.toBe(created);
      expect(prisma.user.createMany).toHaveBeenCalledWith({ data, skipDuplicates: true });
    },
  );

  it('looks up a user by ID', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(user);

    await expect(repository.findById(user.id)).resolves.toEqual(user);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { id: user.id } });
  });

  it('fetches the requested page in a stable order with public fields only', async () => {
    const users = [{ name: user.name, email: user.email, role: 'REGULAR' }];
    const where = { role: 'REGULAR' } as const;
    prisma.user.findMany.mockResolvedValueOnce(users);

    await expect(repository.getUsers(where, 20, 20)).resolves.toEqual(users);
    expect(prisma.user.findMany).toHaveBeenCalledExactlyOnceWith({
      where,
      skip: 20,
      take: 20,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select: { name: true, email: true, role: true },
    });
  });

  it('counts users with the same filter', async () => {
    const where = { role: 'MASTER_ADMIN' } as const;
    prisma.user.count.mockResolvedValueOnce(21);

    await expect(repository.countUsers(where)).resolves.toBe(21);
    expect(prisma.user.count).toHaveBeenCalledExactlyOnceWith({ where });
  });

  it('increments the session version for the selected user', async () => {
    await repository.incrementSessionVersion(user.id);

    expect(prisma.user.updateMany).toHaveBeenCalledWith({
      where: { id: user.id },
      data: { sessionVersion: { increment: 1 } },
    });
  });
});
