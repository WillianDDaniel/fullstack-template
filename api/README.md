# API

The API runs on Hono and Node.js. Prisma connects it to PostgreSQL. The server starts from [`src/index.ts`](src/index.ts) on port `3000`, and [`src/app.ts`](src/app.ts) mounts the routes and serves the built frontend from `public/`.

## Develop locally

Follow the [root setup](../README.md#run-locally) to install packages, copy `.env.example` to `.env`, and prepare the database. The `.env` in this directory needs `NEON_DATABASE_URL` and `JWT_SECRET`.

Run these commands from `api/`.

```bash
npm run dev
npm test
```

The model is in [`prisma/schema.prisma`](prisma/schema.prisma) and the CLI configuration is in [`prisma7.config.ts`](prisma7.config.ts). Use `prisma db push` to prepare an empty local database. For production, create and version migrations for your project before using `prisma migrate deploy`.

## First admin account

Run `npm run seed` with the `SEED_USER_*` variables set to create a local account, or register through the app. New accounts start as `REGULAR`. Promote your chosen account by setting its role in PostgreSQL.

```sql
UPDATE users SET role = 'MASTER_ADMIN' WHERE email = 'you@example.com';
```

Use the account's actual email and sign in again after changing its role.

## Endpoints

- `/api/auth` handles registration, login, logout, and reading the current session at `/me`.
- `/api/users` lists and creates users. The list accepts `q`, `role`, and `page` filters.
- `/api/users/:id` supports viewing, editing, and deleting a regular account. `POST /api/users/:id/reset-password` returns a generated password for one-time display and revokes the account's previous sessions.

User management is restricted to `MASTER_ADMIN`. Route definitions live in [`src/routes/`](src/routes/), request handling in [`src/controllers/`](src/controllers/), and database access in [`src/repositories/`](src/repositories/).
