import type { User } from '../generated/prisma/client.js';
import { prisma } from '../lib/prisma.js';

export class UserRepository {
  async findByEmail(email: string): Promise<User | null> {
    const user = await prisma.user.findUnique({ where: { email } });
    const normalizedEmail = email.toLowerCase();

    if (user || email === normalizedEmail) return user;
    return prisma.user.findUnique({ where: { email: normalizedEmail } });
  }

  async emailExists(email: string): Promise<boolean> {
    const [{ exists }] = await prisma.$queryRaw<{ exists: boolean }[]>`
      SELECT EXISTS (SELECT 1 FROM "users" WHERE LOWER("email") = ${email})
    `;

    return exists;
  }

  async create(data: Pick<User, 'name' | 'email' | 'passwordHash'>): Promise<boolean> {
    const { count } = await prisma.user.createMany({ data, skipDuplicates: true });
    return count === 1;
  }

  async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { id } });
  }

  async getUsers() {
    return prisma.user.findMany();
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
