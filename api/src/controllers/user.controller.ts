import type { Context } from 'hono';
import type { Prisma } from '../generated/prisma/client.js';

import { UserRepository } from '../repositories/user.repository.js';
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
      users: users.map(({ name, email, role }) => ({ name, email, role })),
      pagination: { page, pageSize, total, totalPages },
    });
  }
}
