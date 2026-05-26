# Event Registration System

A full-stack event registration platform in a single Next.js repo: public
registration pages, a self-service area where registrants manage their own
submission, an organizer/admin area, and the API — all in one project.

Built with **Next.js 15 (App Router)** + TypeScript, **Prisma** + **Supabase
PostgreSQL**, TailwindCSS with a shadcn-style UI, and **pdf-lib** for name tags.
Deploys to **Vercel**.

## Features

### Registrant
- Submit a registration form: name, email, phone, organization, position, plus
  event extras (T-shirt size, dietary requirement, note).
- Upload **multiple** supporting documents (PDF / Word / images, ≤10 MB each).
- Set a **password** at submission time.
- Receive a unique **reference code** (e.g. `REG-7G4K2P9Q`) on submission.
- Return with **reference code + password** to view the submission.
- Edit any field, change the password, replace/add/remove documents.

### Admin (organizer)
- Log in with a username + password from `.env` (no admin row in the DB).
- See, search, and paginate **all registrations**.
- Open any registration to see its full detail and documents.
- Download a printable **name-tag PDF** for any registration (Thai + Latin
  text supported via an embedded Sarabun font).

## Tech stack

| Concern        | Choice                                                       |
| -------------- | ------------------------------------------------------------ |
| Framework      | Next.js 15 (App Router, Route Handlers, Server Components)   |
| Language       | TypeScript (strict)                                          |
| Database       | PostgreSQL via **Supabase**, **Prisma** ORM                  |
| Auth           | Signed JWT cookies (`jose`, HS256) — admin + submission sessions |
| Passwords      | `bcryptjs`                                                   |
| Validation     | `zod`                                                        |
| File storage   | Pluggable `StorageProvider` (local disk; cloud adapter stub) |
| PDF            | `pdf-lib` + `@pdf-lib/fontkit` (embedded Sarabun)            |
| UI             | TailwindCSS + shadcn-style components, React Query           |
| Tests          | Vitest                                                       |
| Deployment     | Vercel                                                       |

## Routes

| Area        | Page                              | Notes                              |
| ----------- | --------------------------------- | ---------------------------------- |
| Public      | `/`                               | Landing                            |
| Public      | `/register`                       | Registration form                  |
| Registrant  | `/submission/login`               | Sign in with reference code + pw   |
| Registrant  | `/submission`                     | Manage own submission (guarded)    |
| Admin       | `/admin/login`                    | Admin sign in                      |
| Admin       | `/admin`                          | Registration list (search/paginate)|
| Admin       | `/admin/registrations/[id]`       | Registration detail + name tag     |

### API

| Method | Path                                          | Auth        |
| ------ | --------------------------------------------- | ----------- |
| POST   | `/api/register`                               | public      |
| POST   | `/api/submission/login`                       | public      |
| POST   | `/api/submission/logout`                      | submission  |
| GET    | `/api/submission`                             | submission  |
| PATCH  | `/api/submission`                             | submission  |
| POST   | `/api/submission/documents`                   | submission  |
| DELETE | `/api/submission/documents/[id]`              | submission  |
| GET    | `/api/files/[id]`                             | owner/admin |
| POST   | `/api/admin/login`                            | public      |
| POST   | `/api/admin/logout`                           | admin       |
| GET    | `/api/admin/registrations`                    | admin       |
| GET    | `/api/admin/registrations/[id]/nametag`       | admin       |

## Local setup

### 1. Prerequisites
- Node.js 20+
- A [Supabase](https://supabase.com) project (free tier is fine)

### 2. Install
```bash
pnpm install   # or npm install
```

### 3. Configure environment
```bash
cp .env.example .env
```
From the Supabase dashboard (**Project → Connect**), copy the connection
strings into `.env`. Prisma reads these two variables (the same names the
Vercel ↔ Supabase integration injects in production):

- `POSTGRES_PRISMA_URL` — pooled connection (PgBouncer, port 6543, `pgbouncer=true`), used by the app at runtime.
- `POSTGRES_URL_NON_POOLING` — direct connection (port 5432), used by Prisma migrations / `db push`.

Also set:
- `SESSION_SECRET` — `openssl rand -base64 32`
- `ADMIN_USERNAME` / `ADMIN_PASSWORD` — the organizer login

### 4. Create the schema
```bash
pnpm prisma generate
pnpm prisma db push      # syncs the schema to Supabase (no shadow DB needed)
pnpm prisma:seed         # optional: a few sample registrations
```
> Supabase's direct role can't create the shadow database `prisma migrate dev`
> wants, so `db push` is the recommended way to sync the schema. To track
> versioned migrations for production, generate them with
> `prisma migrate diff` / `prisma migrate deploy`.

### 5. Run
```bash
pnpm dev   # http://localhost:3000
```

Seeded accounts: reference codes `REG-SEED2345`, `REG-SEED6789`,
`REG-MEET2345`, all with password `password123`. Admin uses your `.env`
credentials.

## Scripts

| Script               | Purpose                              |
| -------------------- | ------------------------------------ |
| `pnpm dev`           | Start the dev server                 |
| `pnpm build`         | `prisma generate` + `next build`     |
| `pnpm start`         | Run the production build             |
| `pnpm lint`          | ESLint                               |
| `pnpm typecheck`     | `tsc --noEmit`                       |
| `pnpm test`          | Run the Vitest suite                 |
| `pnpm test:watch`    | Vitest in watch mode                 |
| `pnpm prisma:seed`   | Seed sample registrations            |
| `pnpm prisma:studio` | Open Prisma Studio                   |

## Tests

`pnpm test` runs unit tests for the parts that matter most for a real event —
the logic where a bug means a person can't register, gets someone else's data,
or arrives to a broken name tag:

- **validations** — required fields, email/phone rules, password length.
- **reference codes** — format, no ambiguous characters, uniqueness.
- **passwords** — bcrypt hashing, verification, salting.
- **session JWTs** — sign/verify round-trip, tamper and wrong-secret rejection.
- **file storage** — save/read/delete round-trip and **path-traversal rejection**.
- **name-tag PDF** — valid PDF output, Thai text, long-text fitting.

The full request flow (registration → upload → auth → admin → name-tag) is
exercised end-to-end against the database during development.

## Deployment (Vercel + Supabase)

1. Push the repo to GitHub and import it on Vercel.
2. Add the Supabase integration (or set `POSTGRES_PRISMA_URL` and
   `POSTGRES_URL_NON_POOLING` manually), plus `SESSION_SECRET`,
   `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `NEXT_PUBLIC_EVENT_NAME`.
3. Build command is `pnpm build` (runs `prisma generate`).
4. Sync the schema once (`prisma db push` or `prisma migrate deploy`).

> **Uploads in production:** the local storage driver writes to disk, but
> Vercel's filesystem is ephemeral/read-only. For production, implement the
> cloud `StorageProvider` in `src/lib/storage.ts` (e.g. Supabase Storage / S3)
> and set `STORAGE_DRIVER=cloud`.

## Project structure

```
src/
  app/
    page.tsx                         # landing
    register/                        # public registration form
    submission/                      # registrant self-service (login + manage)
    admin/                           # admin login, list, detail
    api/                             # route handlers (see API table)
  components/                        # UI + shared form/file components
  lib/                               # prisma, auth, jwt, password, storage,
                                     # pdf, validations, reference-code, ...
  middleware.ts                      # edge guard for /admin and /submission
prisma/
  schema.prisma                      # Registration + Document models
  seed.ts                            # sample data
tests/                               # Vitest suite
```
