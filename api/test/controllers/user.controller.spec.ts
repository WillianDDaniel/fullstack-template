import bcrypt from 'bcryptjs';
import { Hono } from 'hono';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserController } from '../../src/controllers/user.controller.js';
import { Prisma } from '../../src/generated/prisma/client.js';

const { findById, getUsers, countUsers, create, updateUser, resetPassword, deleteUser } = vi.hoisted(() => ({
  findById: vi.fn(),
  getUsers: vi.fn(),
  countUsers: vi.fn(),
  create: vi.fn(),
  updateUser: vi.fn(),
  resetPassword: vi.fn(),
  deleteUser: vi.fn(),
}));

vi.mock('../../src/repositories/user.repository.js', () => ({
  UserRepository: class {
    findById = findById;
    getUsers = getUsers;
    countUsers = countUsers;
    create = create;
    updateUser = updateUser;
    resetPassword = resetPassword;
    deleteUser = deleteUser;
  },
}));

const app = new Hono<{ Variables: { jwtPayload: { id: string } } }>();
const controller = new UserController();

app.use('/users/*', async (context, next) => {
  context.set('jwtPayload', { id: 'test-user' });
  await next();
});

app.get('/users', (context) => controller.getUsers(context));
app.post('/users', (context) => controller.createUser(context));
app.get('/users/:id', (context) => controller.getUser(context));
app.put('/users/profile', (context) => controller.updateProfile(context));
app.put('/users/:id', (context) => controller.updateUser(context));
app.delete('/users/:id', (context) => controller.deleteUser(context));
app.post('/users/:id/reset-password', (context) => controller.resetPassword(context));
app.get('/users/extra/no-param', (context) => controller.getUser(context));
app.put('/users/extra/no-param', (context) => controller.updateUser(context));
app.delete('/users/extra/no-param', (context) => controller.deleteUser(context));
app.post('/users/extra/no-param/reset-password', (context) => controller.resetPassword(context));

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

  it('returns the ID and public fields on the first page by default', async () => {
    countUsers.mockResolvedValue(1);
    getUsers.mockResolvedValue([
      { id: 'test-user', name: 'Test User', email: 'user@example.test', role: 'REGULAR', passwordHash: 'excluded' },
    ]);

    const response = await app.request('/users');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      users: [{ id: 'test-user', name: 'Test User', email: 'user@example.test', role: 'REGULAR' }],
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

describe('Regular user actions', () => {
  const regular = {
    id: 'regular-user', name: 'Regular User', email: 'user@example.test',
    role: 'REGULAR', isActive: true, createdAt: new Date('2026-01-01'), passwordHash: 'excluded', sessionVersion: 1,
  };
  const input = { name: ' Updated User ', email: ' UPDATED@EXAMPLE.TEST ' };

  beforeEach(() => {
    vi.resetAllMocks();
    findById.mockResolvedValueOnce({ role: 'MASTER_ADMIN' });
  });

  it.each(['GET', 'PUT', 'DELETE'])('denies %s to a regular actor', async (method) => {
    findById.mockReset().mockResolvedValueOnce({ role: 'REGULAR' });

    const response = await app.request('/users/regular-user', { method });

    expect(response.status).toBe(403);
    expect(findById).toHaveBeenCalledExactlyOnceWith('test-user');
    expect(updateUser).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it('returns only public details of the regular user', async () => {
    findById.mockResolvedValueOnce(regular);

    const response = await app.request('/users/regular-user');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      user: {
        id: regular.id, name: regular.name, email: regular.email, role: regular.role,
        isActive: regular.isActive, createdAt: regular.createdAt.toISOString(),
      },
    });
  });

  it('does not expose details of another administrator through the regular user endpoint', async () => {
    findById.mockResolvedValueOnce({ ...regular, role: 'MASTER_ADMIN' });

    expect((await app.request('/users/regular-user')).status).toBe(404);
  });

  it('normalizes the editable fields and targets only a regular account', async () => {
    updateUser.mockResolvedValueOnce(true);

    const response = await app.request('/users/regular-user', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
    });

    expect(response.status).toBe(200);
    expect(updateUser).toHaveBeenCalledExactlyOnceWith(
      { id: regular.id, role: 'REGULAR' },
      { name: 'Updated User', email: 'updated@example.test' },
    );
  });

  it('rejects attempts to change the role through the edit form', async () => {
    const response = await app.request('/users/regular-user', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...input, role: 'MASTER_ADMIN' }),
    });

    expect(response.status).toBe(400);
    expect(updateUser).not.toHaveBeenCalled();
  });

  it('reports a duplicate email as a conflict', async () => {
    updateUser.mockRejectedValueOnce(new Prisma.PrismaClientKnownRequestError('Duplicate email', {
      code: 'P2002', clientVersion: 'test',
    }));

    const response = await app.request('/users/regular-user', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
    });

    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ key: 'emailalreadyinuse' });
  });

  it('handles invalid json when creating user', async () => {
    const response = await app.request('/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'invalid-json',
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ key: 'validationerror' });
  });

  it('deletes the selected regular account', async () => {
    deleteUser.mockResolvedValueOnce(true);

    const response = await app.request('/users/regular-user', { method: 'DELETE' });

    expect(response.status).toBe(200);
    expect(deleteUser).toHaveBeenCalledExactlyOnceWith({ id: regular.id, role: 'REGULAR' });
  });

  it('returns 404 when no regular account matches an update or delete', async () => {
    updateUser.mockResolvedValueOnce(false);
    deleteUser.mockResolvedValueOnce(false);

    const edit = await app.request('/users/admin-user', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
    });
    findById.mockResolvedValueOnce({ role: 'MASTER_ADMIN' });
    const remove = await app.request('/users/admin-user', { method: 'DELETE' });

    expect(edit.status).toBe(404);
    expect(remove.status).toBe(404);
  });

  it('handles invalid json when updating user', async () => {
    const response = await app.request('/users/regular-user', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: 'invalid-json',
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ key: 'validationerror' });
  });

  it('rethrows unexpected errors when updating a user', async () => {
    updateUser.mockRejectedValueOnce(new Error('Unexpected failure'));

    const response = await app.request('/users/regular-user', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });

    expect(response.status).toBe(500);
  });
});

describe('UserController.createUser', () => {
  const input = { name: ' New User ', email: ' NEW@EXAMPLE.TEST ', password: 'initial-password' };

  beforeEach(() => {
    vi.resetAllMocks();
    findById.mockResolvedValue({ role: 'MASTER_ADMIN' });
  });

  it('denies a regular user before creating an account', async () => {
    findById.mockResolvedValueOnce({ role: 'REGULAR' });

    const response = await app.request('/users', { method: 'POST' });

    expect(response.status).toBe(403);
    expect(create).not.toHaveBeenCalled();
  });

  it('creates a regular account with normalized credentials and a hashed password', async () => {
    create.mockResolvedValueOnce(true);

    const response = await app.request('/users', { method: 'POST', body: JSON.stringify(input) });

    expect(response.status).toBe(201);
    expect(create).toHaveBeenCalledExactlyOnceWith({
      name: 'New User', email: 'new@example.test', passwordHash: expect.any(String),
    });
    await expect(bcrypt.compare(input.password, create.mock.calls[0][0].passwordHash)).resolves.toBe(true);
  });

  it('rejects attempts to create a master admin', async () => {
    const response = await app.request('/users', {
      method: 'POST', body: JSON.stringify({ ...input, role: 'MASTER_ADMIN' }),
    });

    expect(response.status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });

  it('reports an existing email as a conflict', async () => {
    create.mockResolvedValueOnce(false);

    const response = await app.request('/users', { method: 'POST', body: JSON.stringify(input) });

    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ key: 'emailalreadyinuse' });
  });

  it('handles invalid json when creating user', async () => {
    const response = await app.request('/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'invalid-json',
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ key: 'validationerror' });
  });
});

describe('UserController.updateProfile', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  const avatarUrl = 'https://example.test/photo.png';

  it('updates only the authenticated user and accepts a photo link', async () => {
    updateUser.mockResolvedValueOnce(true);

    const response = await app.request('/users/profile', {
      method: 'PUT', body: JSON.stringify({ name: ' Updated Name ', avatarUrl }),
    });

    expect(response.status).toBe(200);
    expect(updateUser).toHaveBeenCalledExactlyOnceWith({ id: 'test-user' }, { name: 'Updated Name', avatarUrl });
    expect(await response.json()).toMatchObject({ user: { name: 'Updated Name', avatarUrl } });
  });

  it.each([
    { name: 'Valid Name', avatarUrl: 'data:image/png;base64,AAAA' },
    { name: 'Valid Name', avatarUrl, id: 'other-user' },
  ])('rejects invalid or extra profile fields', async (input) => {
    const response = await app.request('/users/profile', { method: 'PUT', body: JSON.stringify(input) });

    expect(response.status).toBe(400);
    expect(updateUser).not.toHaveBeenCalled();
  });

  it('can remove a saved photo link', async () => {
    updateUser.mockResolvedValueOnce(true);

    const response = await app.request('/users/profile', {
      method: 'PUT', body: JSON.stringify({ name: 'Test User', avatarUrl: null }),
    });

    expect(response.status).toBe(200);
    expect(updateUser).toHaveBeenCalledExactlyOnceWith({ id: 'test-user' }, { name: 'Test User', avatarUrl: null });
  });

  it('handles invalid json when updating profile', async () => {
    const response = await app.request('/users/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: 'invalid-json',
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ key: 'validationerror' });
  });

  it('returns 404 when profile update finds no user', async () => {
    updateUser.mockResolvedValueOnce(false);

    const response = await app.request('/users/profile', {
      method: 'PUT',
      body: JSON.stringify({ name: 'Test User', avatarUrl: null }),
    });

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ key: 'usernotfound' });
  });
});

describe('UserController.resetPassword', () => {
  const path = '/users/regular-user/reset-password';

  beforeEach(() => {
    vi.resetAllMocks();
    findById.mockResolvedValueOnce({ role: 'MASTER_ADMIN' });
  });

  it('denies a regular user before changing the password', async () => {
    findById.mockReset().mockResolvedValueOnce({ role: 'REGULAR' });

    expect((await app.request(path, { method: 'POST' })).status).toBe(403);
    expect(resetPassword).not.toHaveBeenCalled();
  });

  it('returns the new password with no-store and writes only its hash', async () => {
    resetPassword.mockResolvedValueOnce(true);

    const response = await app.request(path, { method: 'POST' });
    const { password } = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(password).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(resetPassword).toHaveBeenCalledExactlyOnceWith(
      { id: 'regular-user', role: 'REGULAR' },
      expect.any(String),
    );
    const [, hash] = resetPassword.mock.calls[0];
    expect(hash).not.toBe(password);
    await expect(bcrypt.compare(password, hash)).resolves.toBe(true);
  });

  it('handles missing route id parameter with fallback empty string', async () => {
    findById.mockImplementation(async (id) => (id === 'test-user' ? { role: 'MASTER_ADMIN' } : null));
    updateUser.mockResolvedValue(false);
    deleteUser.mockResolvedValue(false);
    resetPassword.mockResolvedValue(false);

    const getRes = await app.request('/users/extra/no-param');
    expect(getRes.status).toBe(404);
    expect(findById).toHaveBeenCalledWith('');

    const putRes = await app.request('/users/extra/no-param', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Name', email: 'valid@example.com' }),
    });
    expect(putRes.status).toBe(404);
    expect(updateUser).toHaveBeenCalledWith({ id: '', role: 'REGULAR' }, { name: 'Name', email: 'valid@example.com' });

    const delRes = await app.request('/users/extra/no-param', { method: 'DELETE' });
    expect(delRes.status).toBe(404);
    expect(deleteUser).toHaveBeenCalledWith({ id: '', role: 'REGULAR' });

    const resetRes = await app.request('/users/extra/no-param/reset-password', { method: 'POST' });
    expect(resetRes.status).toBe(404);
    expect(resetPassword).toHaveBeenCalledWith({ id: '', role: 'REGULAR' }, expect.any(String));
  });
});
