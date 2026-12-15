import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Context } from 'hono';
import { Prisma } from '../generated/prisma/client.js';

import { UserRepository } from '../repositories/user.repository.js';
import { createUserSchema, profileSchema, updateUserSchema } from '../schemas/user.schema.js';
import type { JwtPayload } from '../types/auth.js';

const userRepository = new UserRepository();

export class UserController {
  async getUsers(c: Context) {
    const { id } = c.get('jwtPayload') as JwtPayload;
    const user = await userRepository.findById(id);

    const isMasterAdmin = user?.role === 'MASTER_ADMIN';
    if (!isMasterAdmin) return c.json({ key: 'forbidden', message: 'Access denied' }, 403);

    const search = (c.req.query('q') ?? '').trim().slice(0, 100).trimEnd();
    const role = c.req.query('role');
    const where: Prisma.UserWhereInput = {};

    if (role === 'REGULAR' || role === 'MASTER_ADMIN') where.role = role;

    if (search) {
      where.AND = search.split(/\s+/).map((term) => {
        const contains = term.replace(/[\\%_]/g, '\\$&');
        return {
          OR: [
            { name: { contains, mode: 'insensitive' } },
            { email: { contains, mode: 'insensitive' } },
          ],
        };
      });
    }

    const requestedPage = Number(c.req.query('page'));
    const pageSize = 20;
    const total = await userRepository.countUsers(where);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? Math.min(requestedPage, totalPages)
      : 1;
    const users = await userRepository.getUsers(where, (page - 1) * pageSize, pageSize);

    return c.json({
      users: users.map(({ id, name, email, role }) => ({ id, name, email, role })),
      pagination: { page, pageSize, total, totalPages },
    });
  }

  async createUser(c: Context) {
    const { id } = c.get('jwtPayload') as JwtPayload;
    const admin = await userRepository.findById(id);
    if (admin?.role !== 'MASTER_ADMIN') return c.json({ key: 'forbidden', message: 'Access denied' }, 403);

    const parsed = createUserSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ key: 'validationerror', message: parsed.error.issues[0].message }, 400);

    const { name, email, password } = parsed.data;
    const passwordHash = await bcrypt.hash(password, 10);
    const created = await userRepository.create({ name, email, passwordHash });
    if (!created) return c.json({ key: 'emailalreadyinuse', message: 'Email already in use' }, 409);

    return c.json({ key: 'usercreated', message: 'User created' }, 201);
  }

  async getUser(c: Context) {
    const { id } = c.get('jwtPayload') as JwtPayload;
    const admin = await userRepository.findById(id);
    if (admin?.role !== 'MASTER_ADMIN') return c.json({ key: 'forbidden', message: 'Access denied' }, 403);

    const user = await userRepository.findById(c.req.param('id') ?? '');
    if (user?.role !== 'REGULAR') return c.json({ key: 'usernotfound', message: 'User not found' }, 404);

    return c.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  }

  async updateUser(c: Context) {
    const { id } = c.get('jwtPayload') as JwtPayload;

    const admin = await userRepository.findById(id);
    if (admin?.role !== 'MASTER_ADMIN') return c.json({ key: 'forbidden', message: 'Access denied' }, 403);

    const parsed = updateUserSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ key: 'validationerror', message: parsed.error.issues[0].message }, 400);

    try {
      const updated = await userRepository.updateUser({ id: c.req.param('id') ?? '', role: 'REGULAR' }, parsed.data);
      if (!updated) return c.json({ key: 'usernotfound', message: 'User not found' }, 404);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return c.json({ key: 'emailalreadyinuse', message: 'Email already in use' }, 409);
      }
      throw error;
    }

    return c.json({ key: 'userupdated', message: 'User updated' });
  }

  async resetPassword(c: Context) {
    const { id } = c.get('jwtPayload') as JwtPayload;
    const admin = await userRepository.findById(id);
    if (admin?.role !== 'MASTER_ADMIN') return c.json({ key: 'forbidden', message: 'Access denied' }, 403);

    const password = randomBytes(18).toString('base64url');
    const passwordHash = await bcrypt.hash(password, 10);
    const updated = await userRepository.resetPassword({ id: c.req.param('id') ?? '', role: 'REGULAR' }, passwordHash);
    if (!updated) return c.json({ key: 'usernotfound', message: 'User not found' }, 404);

    c.header('Cache-Control', 'no-store');
    return c.json({ password });
  }

  async deleteUser(c: Context) {
    const { id } = c.get('jwtPayload') as JwtPayload;

    const admin = await userRepository.findById(id);
    if (admin?.role !== 'MASTER_ADMIN') return c.json({ key: 'forbidden', message: 'Access denied' }, 403);

    const deleted = await userRepository.deleteUser({ id: c.req.param('id') ?? '', role: 'REGULAR' });
    if (!deleted) return c.json({ key: 'usernotfound', message: 'User not found' }, 404);

    return c.json({ key: 'userdeleted', message: 'User deleted' });
  }

  async updateProfile(c: Context) {
    const { id } = c.get('jwtPayload') as JwtPayload;
    const parsed = profileSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ key: 'validationerror', message: parsed.error.issues[0].message }, 400);

    const updated = await userRepository.updateUser({ id }, parsed.data);
    if (!updated) return c.json({ key: 'usernotfound', message: 'User not found' }, 404);

    return c.json({ key: 'profileupdated', message: 'Profile updated', user: parsed.data });
  }
}
