import { existsSync } from 'node:fs';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { logger } from 'hono/logger';

import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';

const app = new Hono();

app.use(logger());

app.route('/auth', authRoutes);
app.route('/users', userRoutes);
app.route('/api/auth', authRoutes);
app.route('/api/users', userRoutes);

const publicDir = fileURLToPath(new URL('../public/', import.meta.url));

if (existsSync(publicDir)) {
  app.use('/*', serveStatic({ root: publicDir }));

  const spaFallback = serveStatic({ root: publicDir, path: 'index.html' });
  app.get('*', (c, next) => {
    if (!c.req.header('Accept')?.includes('text/html')) return next();
    if (/^\/(api|auth|users|assets)(\/|$)/.test(c.req.path) || extname(c.req.path)) return next();
    return spaFallback(c, next);
  });
}

app.get('/', (c) => {
  return c.text('Hello Hono!');
});

export default app;
