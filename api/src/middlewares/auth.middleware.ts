import { defineMiddleware } from 'hono/handler';
import { verify } from 'hono/jwt';
import { getCookie } from 'hono/cookie';

import { UserRepository } from '../repositories/user.repository.js';
import type { JwtPayload } from '../types/auth.js';

const userRepository = new UserRepository();

export const authMiddleware = defineMiddleware(async (c, next) => {
  const token = getCookie(c, 'auth_token');
  if (!token) return c.json({ message: 'Unauthorized' }, 401);

  try {
    const decoded = await verify(token, process.env.JWT_SECRET!, 'HS256') as Partial<JwtPayload>;

    if (!decoded.id) return c.json({ message: 'Invalid or expired token' }, 401);
    if (!decoded.sessionVersion) return c.json({ message: 'Invalid or expired token' }, 401);
    if (decoded.role !== 'REGULAR' && decoded.role !== 'MASTER_ADMIN') {
      return c.json({ message: 'Invalid or expired token' }, 401);
    }

    const user = await userRepository.findById(decoded.id);

    if (!user) return c.json({ message: 'Invalid or expired token' }, 401);
    if (!user.isActive) return c.json({ message: 'Invalid or expired token' }, 401);
    if (user.sessionVersion !== decoded.sessionVersion) return c.json({ message: 'Invalid or expired token' }, 401);
    if (user.lockUntil && user.lockUntil > new Date()) return c.json({ message: 'Invalid or expired token' }, 401);

    c.set('jwtPayload', decoded);
    await next();
  } catch {
    return c.json({ message: 'Invalid or expired token' }, 401);
  }
});
