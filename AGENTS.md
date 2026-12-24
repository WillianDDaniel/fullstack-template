# AGENTS.md

## Project Overview

This Full Stack Template provides a starting point for new applications. It uses TypeScript in both projects. The API uses Hono, Prisma, PostgreSQL, and Zod. The frontend uses React, Vite, React Router in SPA mode, Tailwind CSS, and i18next with react-i18next. The template includes cookie-based authentication and role-based user management.

- `app/` contains the frontend and `api/` contains the backend in one repository. The root `npm run dev` starts both processes. Vite proxies `/api` requests to Hono on port `3000`.
- The root `npm run build` publishes the SPA from `app/build/client` to `api/public`. The API builds separately into `api/dist`. In production Hono serves both the SPA and the API under the same origin.
- Keep `ssr: false` in `app/react-router.config.ts` and preserve Hono's HTML fallback for frontend navigation. Preserve API responses and asset errors. Guard browser-only APIs when code can run during the SPA build.

## General Development Principles

- Treat simplicity as an architectural priority. Use direct, readable, typed code with explicit responsibilities.
- Reuse existing implementations and match the patterns in nearby files before choosing a different approach. Keep changes within the requested scope and preserve behavior outside it.
- Use English for identifiers, file names, and types. Prefer names and structure that explain the implementation. Keep new source code free of comments.
- Use early returns where they simplify the main path. Keep conditions readable. Avoid nested or chained ternaries, long `if/else` chains, and densely packed code. Keep trivial operations inline.
- Preserve type safety, security checks, and meaningful error handling. Keep database writes safe under conflicting requests by using the existing constraints and atomic operations.
- The application is in development and has no production users. Replace old behavior directly. Do not add backward compatibility, legacy paths, or migration shims.
- Do not add fallbacks on your own. Explain the case for a fallback and agree on it with the project owner first.
- Introduce dependencies and architectural layers only when they solve a concrete need and the project owner approves.

## Backend Architecture

### Request Lifecycle

```text
HTTP request
    ↓
Route
    ↓
Middleware (when required)
    ↓
Controller
    ↓
Repository (when required)
    ↓
Prisma
    ↓
PostgreSQL
```

The controller returns the operation's HTTP response. A middleware can end the request early. Use a repository only when the operation needs persisted data. Apply authentication middleware to routes that require a session.

### Routes and Middleware

- Define HTTP methods and paths in `api/src/routes/`. Attach only the middleware the endpoint requires and delegate to a controller instance. Keep validation, business rules, and database access out of route definitions.
- Preserve the Hono route registration in `api/src/app.ts`. The API exposes `/api/auth` and `/api/users` and retains their unprefixed mounts for the development proxy.
- `authMiddleware` verifies the signed `auth_token` cookie, checks the user's account status, lock and session version, and rejects invalid sessions before the controller. It sets verified token claims under `jwtPayload` in the Hono context. Controllers can read the user ID and role claim from that payload.
- Reuse middleware authentication results. Check current permissions only for operations that require them. The user controller reads the actor's current role through the repository for administrative operations. The API must enforce authorization independently of frontend navigation.

### Controllers

- Use `AuthController` and `UserController` as references for controller responsibilities. Follow the local style and let the operation determine the structure.
- Controllers are classes and own the business rules. Each method is self-contained and reads from top to bottom with early returns. Do not extract private methods or auxiliary functions, even when a short check such as the admin role check repeats across methods.
- Read request data, validate it with Zod schemas where appropriate, apply the operation's rules and permissions, call repositories, and return the correct HTTP response. Keep simple business rules in the controller. Keep Prisma queries in repositories.
- Responses include a translation `key` and an English `message`. The frontend translates by `key`. Validate with `safeParse` and return the first issue on failure. In new code, the schema issue message is the translation key and the controller returns it as `key`. When a controller check fails, the controller sets its own `key`.
- Return only the fields the caller needs. Keep password hashes and session internals out of user responses. The admin reset endpoint returns the new password once with `Cache-Control: no-store`.
- Keep business logic in the existing controller and repository structure. Obtain approval before adding backend service, use-case, or other architectural layers.

### Repositories

- Keep database access in `api/src/repositories/`. Repositories use Prisma to query and persist data. Keep HTTP handling, input validation, permission checks, and business decisions in their owning layers.
- Each method performs one generic, reusable create, read, update, or delete operation. Controllers combine these methods to carry out a workflow. For an email code, the repository exposes `getCode`, `saveCode`, `updateCode`, and `deleteCode`, and the controller verifies the code. Do not add methods such as `verifyCode` or `transformUserIntoAdmin`.
- Report whether a conditional write or delete affected a row, so the controller can stop when a conflicting request got there first.
- Preserve names that fit the existing repository, such as `findById`, `findUserByEmail`, `getUsers`, `countUsers`, `create`, `updateUser`, and `deleteUser`. Reuse `findUserByEmail` and interpret its result in the controller for existence checks.
- Prefer straightforward, reusable queries. A specific query is appropriate when it serves a concrete data access need, such as pagination. Pass filters from the calling layer and keep authorization decisions there.
- Keep lookup and write normalization consistent, especially for email addresses. Preserve unique constraints and conditional writes. Changes that must succeed together, such as writing a password hash and incrementing the session version, belong in one atomic database operation.

### Helpers

Use helpers only for pure computations with explicit inputs and a return value. Use native TypeScript or JavaScript for focused tasks such as calculations and data transformations. Helpers must stay independent of repositories, HTTP, environment variables, I/O, external libraries, external state, and side effects. Explain the concrete purpose and wait for the project owner's approval before creating a helper. Keep simple controller logic inline.

`api/src/lib/` holds infrastructure code such as the Prisma client. It may use environment variables and I/O, and contains no business rules. Adding a file there requires the project owner's approval.

### Types and Schemas

- Follow `api/src/types/` for shared backend types, such as the exported `JwtPayload` in `auth.d.ts`. Keep frontend shared request and response shapes in `app/app/types/`, where they are declared in the existing global `.d.ts` files. Keep types local when only one module needs them.
- Reuse Prisma-generated model and enum types and infer schema input types with `z.infer` where appropriate. Use type-only imports and avoid duplicating types or using `any` without a concrete reason. Follow the existing backend ESM convention of `.js` extensions in relative TypeScript imports.
- Put request schemas in `api/src/schemas/`. Use small, declarative Zod schemas for input shapes, normalization, and input-only constraints. Compose existing rules when they match the operation. Give each rule in new schemas a translation key as its message. When a rule would complicate the schema, move it to the controller. Keep database access, authorization, and external-data decisions out of schemas.

### Prisma

- `api/prisma/schema.prisma` defines the PostgreSQL data model. `api/prisma7.config.ts` configures the schema, migration directory, seed command, and connection URL. `api/src/lib/prisma.ts` creates the shared client with the PostgreSQL adapter and `NEON_DATABASE_URL`.
- Keep runtime persistence in repositories. The existing seed script is a standalone database entry point. Preserve the project's model, relation, migration, and client initialization conventions.
- Regenerate the client when the schema changes. Treat `api/src/generated/prisma/` as generated output. Use the existing Prisma client as the sole ORM and persistence abstraction.

### Backend Tests

Keep backend Vitest specs in `api/test/` with the `.spec.ts` suffix. Use Hono's in-process requests for routes, middleware, and controllers. The existing tests mock repositories, Prisma, or other boundaries as needed. Cover authentication, authorization, validation, business rules, and relevant persistence behavior. Keep the backend test environment separate from the frontend test environment.

## Frontend Architecture

### Structure and Routes

- `app/app/routes.ts` registers routes in React Router. `app/app/root.tsx` owns the document, global styles, i18n initialization, and the root error boundary. `app/app/layout/` contains the authenticated shell. Keep SPA rendering, with approval required for a different rendering strategy.
- `app/app/routes/public/` contains login and registration outside the authenticated layout. `app/app/routes/private/` contains the current authenticated home. `app/app/routes/admin/` contains the dashboard placeholder and user management intended for `MASTER_ADMIN`.
- Keep those route groups and the existing role behavior. The layout controls session entry, the sidebar controls which links are shown, and the users screen handles API authorization failures. Enforce access to administrative data and operations in the API. Add roles or public pages only when requested.
- Route modules expose default page components. Shared UI lives in `app/app/components/`. `app/app/hooks/` contains reusable UI behavior and `app/app/services/` contains HTTP clients. Use the existing `~/` alias or nearby relative imports consistently.

### Authentication

- Registration creates a `REGULAR` user and the registration page returns to login on success. Login writes the signed JWT to the HTTP-only `auth_token` cookie, with `SameSite=Lax` and `Secure` in production. The default session lasts eight hours with a session cookie. Keep-me-signed-in uses a persistent cookie and a 30-day token.
- The authenticated layout mounts the existing `AuthProvider` in `app/app/contexts/authContext.tsx`. It loads the current user through `authService.me()` on mount and waits for the result before rendering protected content. A missing user goes to `/login`. `MASTER_ADMIN` accounts entering the home route are sent to `/admin/users`.
- `useLogout` calls the auth service and returns to login on success. The backend clears the cookie and increments the session version. Password resets also invalidate prior sessions.
- Preserve this flow and cookie handling. Require approval for a new auth strategy, context, provider, or auth state mechanism.

### Data Flow, Services, and Hooks

```text
Component -> Custom hook -> Service -> HTTP request -> Backend API
```

Results return through the service and hook to the component.

- Follow the existing service pattern of a small TypeScript class, an interface, and an exported instance. Keep methods focused on one HTTP operation with typed inputs and results. Put network calls, request formatting, and response decoding in services. Preserve useful response information for callers when an operation fails.
- Keep services independent of React and free of UI state, rendering, business rules, and multi-request workflows.
- Use hooks such as `useUsers` to fetch data, handle loading and errors, coordinate service calls and mutations, expose handlers, and refresh affected data after successful changes. Use cancellation or stale-result guards when filters can issue overlapping requests.
- Components consume hooks for data and behavior. Keep direct HTTP calls in services and keep purely visual state in the component that owns it. Avoid hooks created solely to move a presentation detail. Require approval for state management, data fetching, or caching libraries.

### Components, Styling, and i18n

- Prefer focused presentational components with typed props. Reuse existing options such as `AuthField`, `SearchInput`, `DataTable`, `Pagination`, `UserActionDialog`, `Nav`, and `UserProfileMenu` when they fit. Keep configuration proportional to the current use. Discuss unrequested component extractions separately before implementing them.
- Keep the established Tailwind utilities, neutral palette, spacing, responsive behavior, and accessible labels and focus states. Global styles and the font theme are in `app/app/app.css`. Require approval for a new UI framework or styling system.
- Use i18next for every new user-facing string, including accessibility labels and metadata. Provide an appropriate translation key, an English `defaultValue`, and the matching entry in `app/app/i18n/locales/en/translation.json`. Preserve existing key groups and add languages only when requested. For API feedback, use the returned `key` and English `message` where that response contract applies.

```tsx
t("users.title", { defaultValue: "Users" })
```

### Frontend Tests

Keep frontend Vitest specs in `app/test/` with the `.spec.ts` or `.spec.tsx` suffix. Name specs after the module or component they exercise. Use Node for plain logic and static markup, jsdom for browser interactions, and the existing React render helper and in-memory router where appropriate. Mock HTTP requests and keep test setup independent of the API suite.

## Agent Behavior

- For a new feature, discuss the approach, the files involved, and a short code example with the project owner before implementing. Split large features into small stages and wait for review after each one.
- Ask whether to write tests as part of the task. Add integration tests only when requested.
- Read the relevant instructions, nearby code, tests, and current changes before editing. Make the smallest change that fulfills the request. Preserve unrelated code and existing user changes.
- Reuse established solutions. Add a file, function, class, or abstraction only when it has a concrete responsibility. Keep speculative features and unrelated improvements out of the task.
- Explain the case for a new helper, dependency, or architectural layer and obtain approval before adding it. Present unsolicited architecture or componentization suggestions separately from the implementation.
- Use the existing validation commands for the affected project. The test suites run independently with `npm --prefix api test` and `npm --prefix app test`. The frontend type check is `npm --prefix app run typecheck`. Use the existing API build or TypeScript check for backend changes.
- Report the checks actually run and any relevant work that remains unverified.

## Existing Exceptions

The conventions above apply to new work. The existing login and registration pages call the auth service from their form handlers, and logout rechecks the token inside its controller after middleware. Some source comments and chained ternaries remain. Existing schemas use English text or default Zod messages, and existing controllers return them under the `validationerror` key. Some translation calls rely on `defaultValue` without a matching English catalog entry. The admin dashboard is a placeholder in the authenticated layout and has no separate frontend role guard. Keep cleanup of these items within explicitly requested work.
