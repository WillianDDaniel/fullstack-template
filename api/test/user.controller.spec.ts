import { Hono } from 'hono';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserController } from '../src/controllers/user.controller.js';

const { findById, getUsers, countUsers } = vi.hoisted(() => ({
  findById: vi.fn(),
  getUsers: vi.fn(),
  countUsers: vi.fn(),
}));

vi.mock('../src/repositories/user.repository.js', () => ({
  UserRepository: class {
    findById = findById;
    getUsers = getUsers;
    countUsers = countUsers;
  },
}));

const app = new Hono<{ Variables: { jwtPayload: { id: string } } }>();
const controller = new UserController();

app.get('/users', (context) => {
  context.set('jwtPayload', { id: 'test-user' });
  return controller.getUsers(context);
});

describe('UserController.getUsers', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    findById.mockResolvedValue({ role: 'MASTER_ADMIN' });
    countUsers.mockResolvedValue(0);
    getUsers.mockResolvedValue([]);
  });

  it('denies access to regular users without counting or fetching users', async () => {
    findById.mockResolvedValue({ role: 'REGULAR' });

    const response = await app.request('/users?q=Test&role=MASTER_ADMIN&page=2');

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ key: 'forbidden' });
    expect(findById).toHaveBeenCalledWith('test-user');
    expect(countUsers).not.toHaveBeenCalled();
    expect(getUsers).not.toHaveBeenCalled();
  });

  it('returns only names, emails and roles on the first page by default', async () => {
    countUsers.mockResolvedValue(1);
    getUsers.mockResolvedValue([
      { id: 'test-user', name: 'Test User', email: 'user@example.test', role: 'REGULAR', passwordHash: 'excluded' },
    ]);

    const response = await app.request('/users');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      users: [{ name: 'Test User', email: 'user@example.test', role: 'REGULAR' }],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    });
    expect(countUsers).toHaveBeenCalledWith({});
    expect(getUsers).toHaveBeenCalledWith({}, 0, 20);
  });

  it('combines partial search terms and the selected role across pages', async () => {
    countUsers.mockResolvedValue(42);
    const where = {
      role: 'REGULAR',
      AND: [
        {
          OR: [
            { name: { contains: 'TEST', mode: 'insensitive' } },
            { email: { contains: 'TEST', mode: 'insensitive' } },
          ],
        },
        {
          OR: [
            { name: { contains: 'example.test', mode: 'insensitive' } },
            { email: { contains: 'example.test', mode: 'insensitive' } },
          ],
        },
      ],
    };

    const response = await app.request('/users?q=%20TEST%20%20example.test%20&role=REGULAR&page=2');

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      pagination: { page: 2, pageSize: 20, total: 42, totalPages: 3 },
    });
    expect(countUsers).toHaveBeenCalledWith(where);
    expect(getUsers).toHaveBeenCalledWith(where, 20, 20);
  });

  it('treats percent and underscore as literal search characters', async () => {
    await app.request('/users?q=a%25b_c');

    expect(countUsers).toHaveBeenCalledWith({
      AND: [{
        OR: [
          { name: { contains: 'a\\%b\\_c', mode: 'insensitive' } },
          { email: { contains: 'a\\%b\\_c', mode: 'insensitive' } },
        ],
      }],
    });
  });

  it('clamps a page beyond the end to the last page', async () => {
    countUsers.mockResolvedValue(21);

    const response = await app.request('/users?role=MASTER_ADMIN&page=100');

    expect(await response.json()).toMatchObject({
      pagination: { page: 2, pageSize: 20, total: 21, totalPages: 2 },
    });
    expect(getUsers).toHaveBeenCalledWith({ role: 'MASTER_ADMIN' }, 20, 20);
  });

  it('uses the first page for invalid parameters and empty results', async () => {
    const response = await app.request('/users?q=%20&role=OTHER&page=2.5');

    expect(await response.json()).toEqual({
      users: [],
      pagination: { page: 1, pageSize: 20, total: 0, totalPages: 1 },
    });
    expect(getUsers).toHaveBeenCalledWith({}, 0, 20);
  });
});
