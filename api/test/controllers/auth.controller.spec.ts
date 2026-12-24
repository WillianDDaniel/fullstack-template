import bcrypt from 'bcryptjs';
import { Hono } from 'hono';
import { sign, verify } from 'hono/jwt';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthController } from '../../src/controllers/auth.controller.js';
import type { JwtPayload } from '../../src/types/auth.js';

const repository = vi.hoisted(() => ({
  findUserByEmail: vi.fn(),
  create: vi.fn(),
  findById: vi.fn(),
  incrementSessionVersion: vi.fn(),
  resetPassword: vi.fn(),
}));

vi.mock('../../src/repositories/user.repository.js', () => ({
  UserRepository: class {
    findUserByEmail = repository.findUserByEmail;
    create = repository.create;
    findById = repository.findById;
    incrementSessionVersion = repository.incrementSessionVersion;
    resetPassword = repository.resetPassword;
  },
}));

const secret = 'controller-test-secret';
const password = 'test-password';

const user = {
  id: 'test-user', name: 'Test User', email: 'user@example.test', role: 'MASTER_ADMIN' as const,
  passwordHash: bcrypt.hashSync(password, 4), sessionVersion: 2, isActive: true,
  avatarUrl: null, lockUntil: null, createdAt: new Date('2026-01-01T00:00:00Z'),
};

const credentials = { email: user.email, password };
const registration = { ...credentials, name: user.name, confirmPassword: password };
const controller = new AuthController();
const app = new Hono<{ Variables: { jwtPayload: JwtPayload } }>();

app.post('/login', (context) => controller.login(context));
app.post('/register', (context) => controller.register(context));
app.post('/logout', (context) => controller.logout(context));

app.get('/me', (context) => {
  if (context.req.header('x-test-auth')) context.set('jwtPayload', user);
  return controller.me(context);
});

app.put('/password', (context) => {
  context.set('jwtPayload', user);
  return controller.changePassword(context);
});

function post(path: string, input: unknown) {
  return app.request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('JWT_SECRET', secret);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('AuthController.login', () => {
  it('handles invalid json body safely', async () => {
    const response = await app.request('/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'invalid-json',
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ key: 'validationerror' });
  });

  it('allows login when lockUntil is in the past', async () => {
    repository.findUserByEmail.mockResolvedValueOnce({
      ...user,
      lockUntil: new Date('2020-01-01'),
    });

    const response = await post('/login', credentials);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ key: 'loggedin' });
  });

  it('rejects invalid data before looking up a user', async () => {
    const response = await post('/login', { ...credentials, email: 'invalid' });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ key: 'validationerror' });
    expect(repository.findUserByEmail).not.toHaveBeenCalled();
  });

  it.each([
    { scenario: 'missing user', account: null },
    { scenario: 'inactive user', account: { ...user, isActive: false } },
    { scenario: 'locked user', account: { ...user, lockUntil: new Date('2099-01-01') } },
    { scenario: 'incorrect password', account: { ...user, passwordHash: bcrypt.hashSync('other-password', 4) } },
  ])('rejects $scenario without issuing a cookie', async ({ account }) => {
    repository.findUserByEmail.mockResolvedValueOnce(account);

    const response = await post('/login', credentials);

    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ key: 'invalidcredentials' });
    expect(response.headers.has('Set-Cookie')).toBe(false);
  });

  it.each([
    { rememberMe: false, seconds: 28_800 },
    { rememberMe: true, seconds: 2_592_000 },
  ])('issues the expected session when rememberMe is $rememberMe', async ({ rememberMe, seconds }) => {
    vi.stubEnv('NODE_ENV', 'production');
    repository.findUserByEmail.mockResolvedValueOnce(user);
    const startedAt = Math.floor(Date.now() / 1000);

    const response = await post('/login', { ...credentials, rememberMe });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      key: 'loggedin',
      user: { id: user.id, name: user.name, email: user.email },
    });
    const cookie = response.headers.get('Set-Cookie') ?? '';
    expect(cookie).toMatch(/; HttpOnly/i);
    expect(cookie).toMatch(/; Secure/i);
    expect(cookie).toMatch(/; SameSite=Lax/i);
    expect(cookie).toMatch(/; Path=\//i);
    if (rememberMe) expect(cookie).toContain(`Max-Age=${seconds}`);
    else expect(cookie).not.toMatch(/Max-Age=|Expires=/i);

    const token = cookie.match(/^auth_token=([^;]+)/)?.[1];
    expect(token).toBeDefined();
    const payload = await verify(token!, secret, 'HS256');
    expect(payload).toMatchObject({ id: user.id, role: user.role, sessionVersion: user.sessionVersion });
    expect(payload.exp).toBeGreaterThanOrEqual(startedAt + seconds);
    expect(payload.exp).toBeLessThanOrEqual(Math.floor(Date.now() / 1000) + seconds);
  });
});

describe('AuthController.register', () => {
  it('handles invalid json body safely', async () => {
    const response = await app.request('/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not-json',
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ key: 'validationerror' });
  });

  it('rejects invalid registration data before accessing the repository', async () => {
    const response = await post('/register', { ...registration, confirmPassword: 'other-password' });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ key: 'validationerror' });
    expect(repository.findUserByEmail).not.toHaveBeenCalled();
  });

  it('rejects an email that is already in use', async () => {
    repository.findUserByEmail.mockResolvedValueOnce(user);

    const response = await post('/register', { ...registration, email: `  ${user.email.toUpperCase()}  ` });

    expect(response.status).toBe(409);
    expect(repository.findUserByEmail).toHaveBeenCalledExactlyOnceWith(user.email);
    expect(await response.json()).toMatchObject({ key: 'emailalreadyinuse' });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('returns a conflict when the repository detects a concurrent duplicate', async () => {
    repository.findUserByEmail.mockResolvedValueOnce(null);
    repository.create.mockResolvedValueOnce(false);

    const response = await post('/register', registration);

    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ key: 'emailalreadyinuse' });
  });

  it('creates an account with a hashed password', async () => {
    repository.findUserByEmail.mockResolvedValueOnce(null);
    repository.create.mockResolvedValueOnce(true);

    const response = await post('/register', registration);

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ key: 'accountcreated' });
    expect(repository.create).toHaveBeenCalledExactlyOnceWith({
      name: user.name, email: user.email, passwordHash: expect.any(String),
    });
    const [{ passwordHash }] = repository.create.mock.calls[0];
    expect(passwordHash).not.toBe(password);
    await expect(bcrypt.compare(password, passwordHash)).resolves.toBe(true);
  });
});

describe('AuthController.me', () => {
  it('rejects requests without a session payload', async () => {
    const response = await app.request('/me');

    expect(response.status).toBe(401);
    expect(repository.findById).not.toHaveBeenCalled();
  });

  it('rejects requests when payload has no id', async () => {
    const customApp = new Hono<{ Variables: { jwtPayload: Partial<JwtPayload> } }>();
    customApp.get('/me', (context) => {
      context.set('jwtPayload', {});
      return controller.me(context as any);
    });

    const response = await customApp.request('/me');
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ key: 'unauthorized' });
  });

  it('returns 404 when the account no longer exists', async () => {
    repository.findById.mockResolvedValueOnce(null);

    const response = await app.request('/me', { headers: { 'x-test-auth': 'true' } });

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ key: 'usernotfound' });
  });

  it('returns only the public profile fields', async () => {
    repository.findById.mockResolvedValueOnce(user);

    const response = await app.request('/me', { headers: { 'x-test-auth': 'true' } });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      key: 'profileloaded',
      message: 'Profile loaded',
      user: {
        id: user.id, name: user.name, email: user.email, role: user.role,
        avatarUrl: user.avatarUrl, isActive: user.isActive, createdAt: user.createdAt.toISOString(),
      },
    });
  });
});

describe('AuthController.logout', () => {
  it('rejects logout when there is no session cookie', async () => {
    const response = await app.request('/logout', { method: 'POST' });

    expect(response.status).toBe(400);
    expect(repository.incrementSessionVersion).not.toHaveBeenCalled();
  });

  it('revokes the current session version and clears the cookie', async () => {
    const token = await sign({ id: user.id }, secret, 'HS256');
    const response = await app.request('/logout', {
      method: 'POST', headers: { Cookie: `auth_token=${token}` },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ key: 'loggedout' });
    expect(repository.incrementSessionVersion).toHaveBeenCalledExactlyOnceWith(user.id);
    expect(response.headers.get('Set-Cookie')).toMatch(/^auth_token=;.*Max-Age=0/i);
  });

  it('clears the cookie without incrementing session version if token has no id', async () => {
    const token = await sign({ role: 'REGULAR' }, secret, 'HS256');
    const response = await app.request('/logout', {
      method: 'POST', headers: { Cookie: `auth_token=${token}` },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ key: 'loggedout' });
    expect(repository.incrementSessionVersion).not.toHaveBeenCalled();
  });
});

describe('AuthController.changePassword', () => {
  it('rejects invalid or unparseable input', async () => {
    const response = await app.request('/password', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: 'invalid-json',
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ key: 'validationerror' });
  });

  it('returns 404 if user is not found', async () => {
    repository.findById.mockResolvedValueOnce(null);

    const response = await app.request('/password', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword: password, newPassword: 'new-password-123' }),
    });

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ key: 'usernotfound' });
  });

  it('returns 409 if session or password changed concurrently', async () => {
    repository.findById.mockResolvedValueOnce(user);
    repository.resetPassword.mockResolvedValueOnce(false);

    const response = await app.request('/password', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword: password, newPassword: 'new-password-123' }),
    });

    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ key: 'sessionchanged' });
  });

  it('rejects an incorrect current password without changing the account', async () => {
    repository.findById.mockResolvedValueOnce(user);

    const response = await app.request('/password', {
      method: 'PUT', body: JSON.stringify({ currentPassword: 'wrong-password', newPassword: 'new-test-password' }),
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ key: 'incorrectcurrentpassword' });
    expect(repository.resetPassword).not.toHaveBeenCalled();
  });

  it('checks the current password and session before writing the new hash', async () => {
    repository.findById.mockResolvedValueOnce(user);
    repository.resetPassword.mockResolvedValueOnce(true);
    const newPassword = 'new-test-password';

    const response = await app.request('/password', {
      method: 'PUT', body: JSON.stringify({ currentPassword: password, newPassword }),
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('Set-Cookie')).toMatch(/^auth_token=;.*Max-Age=0/i);
    expect(repository.resetPassword).toHaveBeenCalledExactlyOnceWith(
      { id: user.id, passwordHash: user.passwordHash, sessionVersion: user.sessionVersion }, expect.any(String),
    );
    const [, hash] = repository.resetPassword.mock.calls[0];
    await expect(bcrypt.compare(newPassword, hash)).resolves.toBe(true);
  });
});
