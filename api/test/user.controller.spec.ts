import { Hono } from 'hono';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserController } from '../src/controllers/user.controller.js';

const { findById, getUsers } = vi.hoisted(() => ({
  findById: vi.fn(),
  getUsers: vi.fn(),
}));

vi.mock('../src/repositories/user.repository.js', () => ({
  UserRepository: class {
    findById = findById;
    getUsers = getUsers;
  },
}));

const app = new Hono<{ Variables: { jwtPayload: { id: string } } }>();
const controller = new UserController();

app.get('/users', (context) => {
  context.set('jwtPayload', { id: 'test-user' });
  return controller.getUsers(context);
});

describe('UserController.getUsers', () => {
  beforeEach(() => vi.resetAllMocks());

  it('denies access to regular users without fetching the list', async () => {
    findById.mockResolvedValue({ role: 'REGULAR' });

    const response = await app.request('/users');

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ key: 'forbidden' });
    expect(findById).toHaveBeenCalledWith('test-user');
    expect(getUsers).not.toHaveBeenCalled();
  });

  it('returns only names and emails to a master admin', async () => {
    findById.mockResolvedValue({ role: 'MASTER_ADMIN' });
    getUsers.mockResolvedValue([
      { id: 'test-user', name: 'Test User', email: 'user@example.test', passwordHash: 'excluded' },
    ]);

    const response = await app.request('/users');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      users: [{ name: 'Test User', email: 'user@example.test' }],
    });
  });
});
