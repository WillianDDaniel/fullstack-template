import type { Prisma, User } from '../generated/prisma/client.js';
import { prisma } from '../lib/prisma.js';

export class UserRepository {
  async findUserByEmail(email: string): Promise<User | null> {
    const normalizedEmail = email.trim().toLowerCase();
    return prisma.user.findUnique({ where: { email: normalizedEmail } });
  }

  async create(data: Pick<User, 'name' | 'email' | 'passwordHash'>): Promise<boolean> {
    const normalizedData = { ...data, email: data.email.trim().toLowerCase() };
    const { count } = await prisma.user.createMany({ data: normalizedData, skipDuplicates: true });
    return count === 1;
  }

  async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { id } });
  }

  async getUsers(where: Prisma.UserWhereInput, skip: number, take: number) {
    return prisma.user.findMany({
      where,
      skip,
      take,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select: { id: true, name: true, email: true, role: true },
    });
  }

  async countUsers(where: Prisma.UserWhereInput) {
    return prisma.user.count({ where });
  }

  async updateUser(
    where: Prisma.UserWhereInput & Pick<User, 'id'>,
    data: Pick<User, 'name'> & Partial<Pick<User, 'email' | 'avatarUrl'>>,
  ) {
    const normalizedData = { ...data };
    if (normalizedData.email !== undefined) normalizedData.email = normalizedData.email.trim().toLowerCase();
    const { count } = await prisma.user.updateMany({ where, data: normalizedData });
    return count === 1;
  }

  async resetPassword(where: Prisma.UserWhereInput & Pick<User, 'id'>, passwordHash: string) {
    const { count } = await prisma.user.updateMany({
      where,
      data: { passwordHash, sessionVersion: { increment: 1 } },
    });
    return count === 1;
  }

  async deleteUser(where: Pick<User, 'id' | 'role'>) {
    const { count } = await prisma.user.deleteMany({ where });
    return count === 1;
  }

  async incrementSessionVersion(id: string): Promise<void> {
    await prisma.user.updateMany({
      where: { id },
      data: {
        sessionVersion: { increment: 1 },
      },
    });
  }
}
