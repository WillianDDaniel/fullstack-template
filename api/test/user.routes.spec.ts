import { beforeEach, describe, expect, it, vi } from 'vitest';
import userRoutes from '../src/routes/user.routes.js';

const { getUsers, getUser, updateUser, deleteUser } = vi.hoisted(() => {
  const action = (context: import('hono').Context) => Response.json({ id: context.req.param('id') });
  return {
    getUsers: vi.fn(() => Response.json({ users: [] })),
    getUser: vi.fn(action),
    updateUser: vi.fn(action),
    deleteUser: vi.fn(action),
  };
});

vi.mock('../src/controllers/user.controller.js', () => ({
  UserController: class {
    getUsers = getUsers;
    getUser = getUser;
    updateUser = updateUser;
    deleteUser = deleteUser;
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

// These requests exercise the middleware order and the route bindings.
it.each([
  { method: 'GET', handler: getUser },
  { method: 'PUT', handler: updateUser },
  { method: 'DELETE', handler: deleteUser },
])('protects and delegates $method /:id', async ({ method, handler }) => {
  const path = '/regular-user';
  expect((await userRoutes.request(path, { method })).status).toBe(401);
  expect(handler).not.toHaveBeenCalled();

  const response = await userRoutes.request(path, { method, headers: { Cookie: 'auth_token=test' } });
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ id: 'regular-user' });
  expect(handler).toHaveBeenCalledOnce();
});
