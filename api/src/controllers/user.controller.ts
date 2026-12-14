import type { Context } from 'hono';

import { UserRepository } from '../repositories/user.repository.js';
import type { JwtPayload } from '../types/auth.js';

const userRepository = new UserRepository();

export class UserController {
  async getUsers(c: Context) {
    const { id } = c.get('jwtPayload') as JwtPayload;
    const user = await userRepository.findById(id);

    if (user?.role !== 'MASTER_ADMIN') {
      return c.json({ key: 'forbidden', message: 'Access denied' }, 403);
    }

    const users = await userRepository.getUsers();

    return c.json({
      users: users.map(({ name, email }) => ({ name, email })),
    });
  }
}
