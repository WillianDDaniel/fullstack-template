import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { sign, verify } from 'hono/jwt';
import bcrypt from 'bcryptjs';

import { UserRepository } from '../repositories/user.repository.js';
import { changePasswordSchema, loginSchema, registerSchema } from '../schemas/auth.schema.js';
import type { JwtPayload } from '../types/auth.js';

const userRepository = new UserRepository();
const SESSION_DURATION = 60 * 60 * 8;
const REMEMBERED_SESSION_DURATION = 60 * 60 * 24 * 30;

export class AuthController {
  async login(c: Context) {
    const body = await c.req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return c.json({ key: 'validationerror', message: parsed.error.issues[0].message }, 400);
    }

    const user = await userRepository.findUserByEmail(parsed.data.email);

    if (!user) return c.json({ key: 'invalidcredentials', message: 'Invalid credentials' }, 401);
    if (!user.isActive) return c.json({ key: 'invalidcredentials', message: 'Invalid credentials' }, 401);
    if (user.lockUntil && user.lockUntil > new Date()) {
      return c.json({ key: 'invalidcredentials', message: 'Invalid credentials' }, 401);
    }

    const validPassword = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!validPassword) return c.json({ key: 'invalidcredentials', message: 'Invalid credentials' }, 401);

    const { rememberMe } = parsed.data;
    const sessionDuration = rememberMe ? REMEMBERED_SESSION_DURATION : SESSION_DURATION;
    const token = await sign(
      {
        id: user.id,
        role: user.role,
        sessionVersion: user.sessionVersion,
        exp: Math.floor(Date.now() / 1000) + sessionDuration,
      },
      process.env.JWT_SECRET!,
      'HS256'
    );

    setCookie(c, 'auth_token', token, {
      httpOnly: true,
      sameSite: 'Lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      ...(rememberMe ? { maxAge: sessionDuration } : {}),
    });

    return c.json({
      key: 'loggedin',
      message: 'Logged in',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  }

  async register(c: Context) {
    const body = await c.req.json().catch(() => null);

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) return c.json({ key: 'validationerror', message: parsed.error.issues[0].message }, 400);

    const { name, email, password } = parsed.data;

    const existingUser = await userRepository.findUserByEmail(email);
    if (existingUser) return c.json({ key: 'emailalreadyinuse', message: 'Email already in use' }, 409);

    const passwordHash = await bcrypt.hash(password, 10);

    if (!(await userRepository.create({ name, email, passwordHash }))) {
      return c.json({ key: 'emailalreadyinuse', message: 'Email already in use' }, 409);
    }

    return c.json({ key: 'accountcreated', message: 'Account created' }, 201);
  }

  async me(c: Context) {
    const payload = c.get('jwtPayload') as JwtPayload | undefined;
    if (!payload?.id) return c.json({ key: 'unauthorized', message: 'Unauthorized' }, 401);

    const user = await userRepository.findById(payload.id);
    if (!user) return c.json({ key: 'usernotfound', message: 'User not found' }, 404);

    return c.json({
      key: 'profileloaded',
      message: 'Profile loaded',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  }

  async changePassword(c: Context) {
    const { id, sessionVersion } = c.get('jwtPayload') as JwtPayload;

    const parsed = changePasswordSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ key: 'validationerror', message: parsed.error.issues[0].message }, 400);

    const user = await userRepository.findById(id);
    if (!user) return c.json({ key: 'usernotfound', message: 'User not found' }, 404);

    const { currentPassword, newPassword } = parsed.data;
    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
      return c.json({ key: 'incorrectcurrentpassword', message: 'Current password is incorrect' }, 403);
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    const changed = await userRepository.resetPassword({ id, passwordHash: user.passwordHash, sessionVersion }, passwordHash);
    if (!changed) return c.json({ key: 'sessionchanged', message: 'Sign in again and retry' }, 409);

    deleteCookie(c, 'auth_token', { path: '/' });
    return c.json({ key: 'passwordupdated', message: 'Password changed' });
  }

  async logout(c: Context) {
    const token = getCookie(c, 'auth_token');

    if (!token) return c.json({ key: 'noactivesession', message: 'No active session' }, 400);

    const decoded = await verify(token, process.env.JWT_SECRET!, 'HS256') as Partial<JwtPayload>;
    if (decoded.id) await userRepository.incrementSessionVersion(decoded.id);

    deleteCookie(c, 'auth_token', { path: '/' });
    return c.json({ key: 'loggedout', message: 'Logged out' });
  }
}
