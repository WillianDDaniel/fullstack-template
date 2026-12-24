import { expect, it, vi } from 'vitest';

const { serve, fetch } = vi.hoisted(() => ({ serve: vi.fn(), fetch: vi.fn() }));

vi.mock('@hono/node-server', () => ({ serve }));
vi.mock('dotenv/config', () => ({}));
vi.mock('../../src/app.js', () => ({ default: { fetch } }));

it('starts the Hono request handler on port 3000', async () => {
  await import('../../src/index.js');

  expect(serve).toHaveBeenCalledExactlyOnceWith({ fetch, port: 3000 }, expect.any(Function));

  const callback = vi.mocked(serve).mock.calls[0][1];
  const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
  callback({ port: 3000 } as any);
  expect(consoleSpy).toHaveBeenCalledWith('Server is running on http://localhost:3000');
  consoleSpy.mockRestore();
});
