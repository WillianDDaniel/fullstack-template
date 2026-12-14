import { expect, it, vi } from 'vitest';

const { serve, fetch } = vi.hoisted(() => ({ serve: vi.fn(), fetch: vi.fn() }));

vi.mock('@hono/node-server', () => ({ serve }));
vi.mock('dotenv/config', () => ({}));
vi.mock('../src/app.js', () => ({ default: { fetch } }));

it('starts the Hono request handler on port 3000', async () => {
  await import('../src/index.js');

  expect(serve).toHaveBeenCalledExactlyOnceWith({ fetch, port: 3000 }, expect.any(Function));
});
