# Ratey 2.0

Personal rating app: create categories, add items and give each one a score out of 100 with an optional review.

## Stack

| Layer | Tech |
|---|---|
| Frontend | Next.js 16 (App Router, Turbopack), TypeScript, Tailwind CSS 4, shadcn/ui, TanStack Query, React Hook Form + Zod, PWA via `@serwist/turbopack` |
| Backend | NestJS 12 (ESM), REST under `/api/v1`, JWT in HttpOnly cookie, class-validator, Swagger |
| Database | PostgreSQL 17, Prisma 6 (schema + migrations live in `db/`) |
| Images | S3-compatible object storage (RustFS locally, R2/S3 in production). Only object keys are stored in Postgres. |
| Tooling | npm workspaces, Docker Compose, Vitest, Playwright |

## Repository layout

```
ratey/
├── frontend/   Next.js app            (@ratey/frontend)
├── backend/    NestJS API             (@ratey/backend)
├── db/         Prisma schema, migrations, seed  (@ratey/db)
├── docker-compose.yml   Postgres + RustFS
├── .env.example
└── package.json         workspace scripts
```

## Getting started

Prerequisites: Node 20+, Docker Desktop.

```bash
# 1. Install all workspaces
npm install

# 2. Environment files
cp .env.example .env                       # used by db/ (Prisma)
cp .env.example backend/.env               # trim to the backend section if you like
printf 'NEXT_PUBLIC_API_URL="http://localhost:3001/api/v1"\nNEXT_PUBLIC_STORAGE_PUBLIC_URL="http://localhost:9000/ratey-images"\n' > frontend/.env.local

# 3. Start Postgres + object storage
npm run db:up

# 4. Apply migrations and seed demo data
npm run db:migrate
npm run db:seed          # demo@ratey.app / Password123!

# 5. Run API + web together
npm run dev
```

- Web: http://localhost:3000
- API: http://localhost:3001/api/v1 — Swagger at http://localhost:3001/api/docs
- Storage console: http://localhost:9001 (ratey / ratey-secret)

## Scripts (root)

| Script | What it does |
|---|---|
| `npm run dev` | Backend + frontend in watch mode |
| `npm run build` | Generate Prisma client, build backend and frontend |
| `npm run lint` / `npm test` | Lint / unit tests for both apps |
| `npm run db:up` / `db:down` | Start / stop Docker services |
| `npm run db:migrate -- --name <name>` | Create + apply a migration (dev) |
| `npm run db:deploy` | Apply pending migrations (production) |
| `npm run db:seed` | Seed demo data |
| `npm run db:studio` | Prisma Studio |

Backend e2e tests (need the Docker DB running): `npm run test:e2e -w backend`.

## Database workflow

1. Edit `db/prisma/schema.prisma`.
2. `npm run db:migrate -- --name describe_change` — review the generated SQL in `db/prisma/migrations/`.
3. Commit schema + migration together.
4. In production run `npm run db:deploy` (never `prisma db push`).

Constraints that Prisma cannot express (rating `CHECK 0..100`, case-insensitive unique item names per category, case-insensitive unique email/username) are written by hand in the migration SQL.

## Image storage

Images never go through Postgres or the API body:

1. Client asks the API for a presigned upload URL (`POST /api/v1/uploads/presign`, validates type + size (max 5 MB), scopes the key to the user).
2. Client `PUT`s the file straight to the bucket.
3. Client sends only the returned `imageKey` when creating/updating a category or item.
4. Public URL = `STORAGE_PUBLIC_URL + "/" + imageKey`. Keys are unique per upload so objects are served with `Cache-Control: immutable`.

Locally the backend creates the bucket with a public-read policy on startup. In production point `STORAGE_*` at Cloudflare R2 / AWS S3 and `STORAGE_PUBLIC_URL` at the CDN domain.

## Docker & Kubernetes

```bash
# Images (build from the repo root)
docker build -f backend/Dockerfile  -t ratey-backend .
docker build -f frontend/Dockerfile -t ratey-frontend \
  --build-arg NEXT_PUBLIC_STORAGE_PUBLIC_URL=https://ratey.example.com/ratey-images .

# Full stack locally with the production images
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build
```

A Helm chart lives in [`deploy/helm/ratey`](./deploy/helm/ratey/README.md); images are
published to GHCR by GitHub Actions on every push to `main`.

## Environment variables

See [`.env.example`](./.env.example). Never prefix secrets with `NEXT_PUBLIC_`.

## PWA

The app is installable (manifest at `/manifest.webmanifest`, service worker at `/serwist/sw.js`). The service worker is disabled in development. API responses are never cached by the service worker; uploaded images are cached cache-first.
