import { Hono } from 'hono';
import { sign } from 'hono/jwt';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authMiddleware } from '../../src/middlewares/auth.middleware.js';
import type { JwtPayload } from '../../src/types/auth.js';

const findById = vi.hoisted(() => vi.fn());
vi.mock('../../src/repositories/user.repository.js', () => ({
  UserRepository: class {
    findById = findById;
  },
}));

const secret = 'middleware-test-secret';
const payload = { id: 'test-user', role: 'REGULAR', sessionVersion: 2 };
const activeUser = { isActive: true, lockUntil: null, sessionVersion: payload.sessionVersion };
const app = new Hono<{ Variables: { jwtPayload: JwtPayload } }>();

app.get('/private', authMiddleware, (context) => context.json(context.get('jwtPayload')));

function request(token: string) {
  return app.request('/private', { headers: { Cookie: `auth_token=${token}` } });
}

describe('authMiddleware', () => {
  beforeEach(() => {
    findById.mockReset();
    vi.stubEnv('JWT_SECRET', secret);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('requires a session cookie', async () => {
    const response = await app.request('/private');

    expect(response.status).toBe(401);
    expect(findById).not.toHaveBeenCalled();
  });

  it('rejects a token signed with a different secret', async () => {
    const response = await request(await sign(payload, 'other-secret', 'HS256'));

    expect(response.status).toBe(401);
    expect(findById).not.toHaveBeenCalled();
  });

  it.each([
    { label: 'expired token', claims: { ...payload, exp: 1 } },
    { label: 'missing ID', claims: { role: payload.role, sessionVersion: payload.sessionVersion } },
    { label: 'missing session version', claims: { id: payload.id, role: payload.role } },
    { label: 'unsupported role', claims: { ...payload, role: 'UNKNOWN' } },
  ])('rejects $label before looking up the account', async ({ claims }) => {
    const response = await request(await sign(claims, secret, 'HS256'));

    expect(response.status).toBe(401);
    expect(findById).not.toHaveBeenCalled();
  });

  it.each([
    { label: 'deleted account', account: null },
    { label: 'deactivated account', account: { ...activeUser, isActive: false } },
    { label: 'locked account', account: { ...activeUser, lockUntil: new Date('2099-01-01') } },
    { label: 'revoked session', account: { ...activeUser, sessionVersion: 3 } },
  ])('rejects a valid token for a $label', async ({ account }) => {
    findById.mockResolvedValueOnce(account);

    const response = await request(await sign(payload, secret, 'HS256'));

    expect(response.status).toBe(401);
    expect(findById).toHaveBeenCalledWith(payload.id);
  });

  it.each(['REGULAR', 'MASTER_ADMIN'])('passes the verified %s payload to the route', async (role) => {
    findById.mockResolvedValueOnce(activeUser);
    const claims = { ...payload, role };

    const response = await request(await sign(claims, secret, 'HS256'));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(claims);
  });
});
