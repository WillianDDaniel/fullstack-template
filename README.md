# Full Stack Template

A starter for building a web app with authentication and user management already in place. The React Router frontend lives in `app/`, and the Hono API lives in `api/`. Both projects run together during development. In production, one Hono server serves the API and the built frontend.

## What's included

- Account registration, login, logout, and a keep-me-signed-in option.
- Regular and master admin roles. Admins can search and filter users, browse pages, and create, view, edit, delete, or reset the password of a regular account.
- An authenticated layout with a sidebar that remembers its expanded or collapsed state, English translations, and separate Vitest suites.

## Run locally

Use Node.js 24, npm, and an empty PostgreSQL database. From the repository root, install the dependencies and create your local environment file from [the API example](api/.env.example).

```bash
npm ci
npm ci --prefix api
npm ci --prefix app
cp api/.env.example api/.env
```

In `api/.env`, set `NEON_DATABASE_URL` to the connection string for your local or hosted PostgreSQL database. Add `JWT_SECRET` with a long, random value. If you plan to use the optional seed, fill in `SEED_USER_EMAIL`, `SEED_USER_PASSWORD`, and optionally `SEED_USER_NAME`. Keep local values in the git-ignored `api/.env`.

Prepare the database and start both projects.

```bash
cd api
npx prisma generate --config prisma7.config.ts
npx prisma db push --config prisma7.config.ts
cd ..
npm run dev
```

Open [the app](http://localhost:5173/login). You can register in the app or run `npm --prefix api run seed` to create a local test account. The API runs on port `3000`. See the [API README](api/README.md#first-admin-account) to set up your first master admin.

## Tests

Run each project's tests independently from the root.

```bash
npm --prefix api test
npm --prefix app test
```

## Build and run

After generating the Prisma client, run these commands from the root. The root build uses GNU command-line utilities and publishes the static frontend to `api/public`. The API build compiles the Hono server into `api/dist`.

```bash
npm run build
npm --prefix api run build
NODE_ENV=production npm --prefix api start
```

Prepare the target PostgreSQL database and configure `NEON_DATABASE_URL` and `JWT_SECRET` in the deployment environment. Serve the application over HTTPS in production so the browser can use the secure session cookie.

## Make it yours

Start with the [private home page](app/app/routes/private/home.tsx). See the [frontend README](app/README.md) for routes, components, and translations, and the [API README](api/README.md) for the database and endpoints.

Made with ❤️ by William Daniel.
