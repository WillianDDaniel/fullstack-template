import { describe, expect, it, vi } from 'vitest';
import app from '../../src/app.js';

vi.mock('../../src/repositories/user.repository.js', () => ({ UserRepository: class {} }));

vi.mock('node:fs', async (importOriginal) => ({
  ...await importOriginal<typeof import('node:fs')>(),
  existsSync: () => true,
}));

vi.mock('@hono/node-server/serve-static', () => ({
  serveStatic: ({ path }: { path?: string }) => (context: import('hono').Context, next: import('hono').Next) => {
    if (path === 'index.html') return context.html('<main>Frontend</main>');
    if (context.req.path === '/assets/entry.js') return context.text('export {};', 200, { 'Content-Type': 'text/javascript' });
    return next();
  },
}));

const navigation = { headers: { Accept: 'text/html' } };

describe('Hono app', () => {

  it.each(['/', '/login', '/register', '/admin/dashboard', '/admin/users'])(
    'serves the frontend entry point at %s',
    async (path) => {
      const response = await app.request(path, navigation);

      expect(response.status).toBe(200);
      expect(response.headers.get('Content-Type')).toContain('text/html');
      expect(await response.text()).toBe('<main>Frontend</main>');
    },
  );

  it('serves existing assets with their own content type', async () => {
    const response = await app.request('/assets/entry.js', navigation);

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('javascript');
  });

  it.each(['/assets/missing', '/missing.js', '/api/missing', '/auth/missing', '/users/missing/path'])(
    'returns a 404 instead of the frontend at %s',
    async (path) => {
      const response = await app.request(path, navigation);

      expect(response.status).toBe(404);
      expect(response.headers.get('Content-Type')).not.toContain('text/html');
    },
  );

  it('does not serve the frontend to a request for JSON', async () => {
    expect((await app.request('/login', { headers: { Accept: 'application/json' } })).status).toBe(404);
  });

  it('serves fallback text at / for non-HTML requests', async () => {
    const response = await app.request('/', { headers: { Accept: 'text/plain' } });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('Hello Hono!');
  });

  it('does not register static middleware when public directory does not exist', async () => {
    vi.resetModules();
    vi.doMock('node:fs', async (importOriginal) => ({
      ...await importOriginal<typeof import('node:fs')>(),
      existsSync: () => false,
    }));
    const { default: appWithoutPublic } = await import('../../src/app.js');
    const response = await appWithoutPublic.request('/');
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('Hello Hono!');
  });

  it.each(['/auth/me', '/api/auth/me', '/users', '/api/users', '/api/users/regular-user'])(
    'preserves auth errors at %s',
    async (path) => {
      const response = await app.request(path, navigation);

      expect(response.status).toBe(401);
      expect(response.headers.get('Content-Type')).toContain('application/json');
      expect(await response.json()).toEqual({ message: 'Unauthorized' });
    },
  );
});
