import { beforeEach, describe, expect, it, vi } from 'vitest';
import userRoutes from '../src/routes/user.routes.js';

const getUsers = vi.hoisted(() => vi.fn(() => Response.json({ users: [] })));

vi.mock('../src/controllers/user.controller.js', () => ({
  UserController: class {
    getUsers = getUsers;
  },
}));

vi.mock('../src/middlewares/auth.middleware.js', () => ({
  authMiddleware: async (context: import('hono').Context, next: import('hono').Next) => {
    if (!context.req.header('Cookie')) return context.json({ message: 'Unauthorized' }, 401);
    await next();
  },
}));

describe('userRoutes', () => {
  beforeEach(() => {
    getUsers.mockClear();
  });

  it('protects the user list', async () => {
    const response = await userRoutes.request('/');

    expect(response.status).toBe(401);
    expect(getUsers).not.toHaveBeenCalled();
  });

  it('delegates authenticated GET requests to the controller', async () => {
    const response = await userRoutes.request('/', { headers: { Cookie: 'auth_token=test' } });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ users: [] });
    expect(getUsers).toHaveBeenCalledOnce();
  });

  it('does not register a POST route', async () => {
    expect((await userRoutes.request('/', { method: 'POST' })).status).toBe(404);
    expect(getUsers).not.toHaveBeenCalled();
  });
});
