import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserRepository } from '../../src/repositories/user.repository.js';

const { prisma } = vi.hoisted(() => ({
  prisma: {
    user: { findUnique: vi.fn(), findMany: vi.fn(), count: vi.fn(), createMany: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() },
  },
}));

vi.mock('../../src/lib/prisma.js', () => ({ prisma }));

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
    const users = [{ id: user.id, name: user.name, email: user.email, role: 'REGULAR' }];
    const where = { role: 'REGULAR' } as const;
    prisma.user.findMany.mockResolvedValueOnce(users);

    await expect(repository.getUsers(where, 20, 20)).resolves.toEqual(users);
    expect(prisma.user.findMany).toHaveBeenCalledExactlyOnceWith({
      where,
      skip: 20,
      take: 20,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select: { id: true, name: true, email: true, role: true },
    });
  });

  it('counts users with the same filter', async () => {
    const where = { role: 'MASTER_ADMIN' } as const;
    prisma.user.count.mockResolvedValueOnce(21);

    await expect(repository.countUsers(where)).resolves.toBe(21);
    expect(prisma.user.count).toHaveBeenCalledExactlyOnceWith({ where });
  });

  it('normalizes the email and updates only the specified user and role', async () => {
    const where = { id: user.id, role: 'REGULAR' } as const;
    prisma.user.updateMany.mockResolvedValueOnce({ count: 1 });

    await expect(repository.updateUser(where, { name: user.name, email: ' USER@EXAMPLE.TEST ' })).resolves.toBe(true);
    expect(prisma.user.updateMany).toHaveBeenCalledExactlyOnceWith({
      where,
      data: { name: user.name, email: user.email },
    });
  });

  it('updates without normalizing when email is undefined', async () => {
    const where = { id: user.id } as const;
    prisma.user.updateMany.mockResolvedValueOnce({ count: 1 });

    await expect(repository.updateUser(where, { name: user.name, avatarUrl: 'https://example.test/pic.png' })).resolves.toBe(true);
    expect(prisma.user.updateMany).toHaveBeenCalledExactlyOnceWith({
      where,
      data: { name: user.name, avatarUrl: 'https://example.test/pic.png' },
    });
  });

  it('returns false when the specified user and role do not match a deletion', async () => {
    const where = { id: user.id, role: 'REGULAR' } as const;
    prisma.user.deleteMany.mockResolvedValueOnce({ count: 0 });

    await expect(repository.deleteUser(where)).resolves.toBe(false);
    expect(prisma.user.deleteMany).toHaveBeenCalledExactlyOnceWith({ where });
  });

  it('writes the password hash and revokes sessions in the same update', async () => {
    const where = { id: user.id, role: 'REGULAR' } as const;
    prisma.user.updateMany.mockResolvedValueOnce({ count: 1 });

    await expect(repository.resetPassword(where, 'new-hash')).resolves.toBe(true);
    expect(prisma.user.updateMany).toHaveBeenCalledExactlyOnceWith({
      where,
      data: { passwordHash: 'new-hash', sessionVersion: { increment: 1 } },
    });
  });

  it('increments the session version for the selected user', async () => {
    await repository.incrementSessionVersion(user.id);

    expect(prisma.user.updateMany).toHaveBeenCalledWith({
      where: { id: user.id },
      data: { sessionVersion: { increment: 1 } },
    });
  });
});
