import { beforeEach, describe, expect, it, vi } from 'vitest';
import authRoutes from '../src/routes/auth.routes.js';

const handlers = vi.hoisted(() => ({
  login: vi.fn(() => new Response('login')),
  register: vi.fn(() => new Response('register')),
  logout: vi.fn(() => new Response('logout')),
  me: vi.fn(() => new Response('me')),
}));

vi.mock('../src/controllers/auth.controller.js', () => ({
  AuthController: class {
    login = handlers.login;
    register = handlers.register;
    logout = handlers.logout;
    me = handlers.me;
  },
}));

vi.mock('../src/middlewares/auth.middleware.js', () => ({
  authMiddleware: async (context: import('hono').Context, next: import('hono').Next) => {
    if (!context.req.header('Cookie')) return context.json({ message: 'Unauthorized' }, 401);
    await next();
  },
}));

describe('authRoutes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(['login', 'register'] as const)('dispatches POST /%s without a session', async (action) => {
    const response = await authRoutes.request(`/${action}`, { method: 'POST' });

    expect(response.status).toBe(200);
    expect(await response.text()).toBe(action);
    expect(handlers[action]).toHaveBeenCalledOnce();
  });

  it.each([
    { action: 'logout', method: 'POST' },
    { action: 'me', method: 'GET' },
  ] as const)('protects $method /$action and then delegates to the controller', async ({ action, method }) => {
    const denied = await authRoutes.request(`/${action}`, { method });

    expect(denied.status).toBe(401);
    expect(handlers[action]).not.toHaveBeenCalled();

    const allowed = await authRoutes.request(`/${action}`, { method, headers: { Cookie: 'auth_token=test' } });

    expect(allowed.status).toBe(200);
    expect(await allowed.text()).toBe(action);
    expect(handlers[action]).toHaveBeenCalledOnce();
  });

  it.each([
    { path: '/login', method: 'GET' },
    { path: '/register', method: 'GET' },
    { path: '/logout', method: 'GET' },
    { path: '/me', method: 'POST' },
  ])('returns 404 for $method $path', async ({ path, method }) => {
    expect((await authRoutes.request(path, { method })).status).toBe(404);
  });
});
