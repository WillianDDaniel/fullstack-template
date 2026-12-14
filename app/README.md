# Frontend

The frontend is a React Router single-page app built with Vite, Tailwind CSS, and i18next. It includes login and registration, a private home page, and an admin area for managing users.

## Develop locally

Follow the [root setup](../README.md#run-locally), then use `npm run dev` from the root to start both projects. You can also run `npm run dev` from `app/` while the API is running separately. Vite serves the app on port `5173` and forwards `/api` requests to port `3000`.

From `app/`, run the frontend checks.

```bash
npm test
npm run typecheck
```

## Where to make changes

- [`app/routes/`](app/routes/) contains the public pages, private home, and admin pages.
- [`app/components/`](app/components/) contains shared UI such as the sidebar navigation, data table, search field, and pagination.
- [`app/services/`](app/services/) contains the HTTP clients. [`app/hooks/`](app/hooks/) contains shared behavior such as user management and logout.
- [`app/i18n/`](app/i18n/) contains the i18next setup and English catalog.

## Build

`npm run build` from `app/` generates the static app in `build/client`. The [root build](../README.md#build-and-run) also copies these files into `api/public` for Hono to serve.
