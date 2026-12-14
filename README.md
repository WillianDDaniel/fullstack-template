# Full Stack Template

A starting point for a web app with sign-in, sign-out, and a private home page already set up. The frontend lives in `app/`, and the backend lives in `api/`. Both run from this repository with a single development command.

The frontend uses React Router and comes with English translations. The API uses Hono and stores accounts in PostgreSQL.

## Getting started

Use Node.js 24, npm, and an empty PostgreSQL database for local development.

Install the dependencies from the repository root.

```bash
npm ci
npm ci --prefix app
npm ci --prefix api
```

Create `api/.env` with your database connection string, a long random session secret, and the credentials for your first local account. Keep this file out of the public repository.

```dotenv
NEON_DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/DATABASE
JWT_SECRET=replace-with-a-long-random-secret
SEED_USER_EMAIL=you@example.com
SEED_USER_PASSWORD=choose-a-local-password
SEED_USER_NAME=Your Name
```

Set up the database and create the first account.

```bash
cd api
npx prisma generate --config prisma7.config.ts
npx prisma db push --config prisma7.config.ts
npm run seed
cd ..
```

Start both apps from the repository root.

```bash
npm run dev
```

Open [the sign-in page](http://localhost:5173/login) and use the account you just created. The frontend runs on port `5173` and the API on port `3000` by default.

## Make it yours

Create a repository from this template, fork it, or clone it. Replace the private home page in [`app/app/routes/private/panel.tsx`](app/app/routes/private/panel.tsx). The English catalog and language settings live in [`app/app/i18n/`](app/app/i18n/).
