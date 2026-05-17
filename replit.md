# Nexus Health HMS

A full-stack Patient Hospital Management System for managing patients, doctors, appointments, medical records, and billing.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/hospital-app run dev` — run the React frontend (port 23777)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — express-session secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 (port 8080, base path `/api`)
- Frontend: React 18 + Vite (port 23777, base path `/`)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Auth: express-session with SHA-256 password hashing

## Where things live

- `artifacts/api-server/src/routes/` — all API route handlers
- `artifacts/api-server/src/app.ts` — Express app setup (CORS, session, router mount)
- `artifacts/hospital-app/src/pages/` — all React page components
- `artifacts/hospital-app/src/layouts/DashboardLayout.tsx` — sidebar + header shell
- `artifacts/hospital-app/src/context/AuthContext.tsx` — auth state & session management
- `lib/db/src/schema/` — Drizzle DB schema (users, patients, doctors, appointments, medical_records, bills)
- `lib/api-client-react/src/generated/` — auto-generated React Query hooks + Zod schemas
- `lib/api-client-react/src/custom-fetch.ts` — fetch wrapper (includes `credentials: "include"` for session cookies)

## Architecture decisions

- Session-based auth (express-session) — no JWT. Cookies carry the session. `credentials: "include"` on all fetch calls.
- SHA-256 password hashing with a static salt (simple, not bcrypt) — sufficient for demo, not production-grade.
- OpenAPI-first: all API types flow from the spec → Orval codegen → typed React Query hooks.
- Enrichment done at the route level (JOIN-equivalent via sequential selects) since Drizzle relations weren't set up.
- All routes live under `/api` prefix; frontend uses relative URLs; the shared reverse proxy routes traffic.

## Product

- **Dashboard** — summary stats (patients, doctors, appointments, revenue), appointment trends chart, monthly revenue area chart, recent appointments table.
- **Patients** — searchable list, register/edit/delete with full demographic fields.
- **Doctors** — card grid, add/edit/delete, availability toggle.
- **Appointments** — book/edit/cancel, filter by status, shows patient + doctor details.
- **Medical Records** — card-based view, add diagnosis, prescription, medicines, test reports, follow-up date.
- **Billing** — generate bills with doctor/medicine/lab charges, update payment status/method, summary stats.
- **Profile** — current user info and role permissions.
- **Settings** — notification toggles, password change placeholder, system info.

## Demo Credentials

| Role         | Email                          | Password    |
|--------------|--------------------------------|-------------|
| Admin        | admin@hospital.com             | admin123    |
| Doctor       | sarah.johnson@hospital.com     | doctor123   |
| Receptionist | reception@hospital.com         | recept123   |

## User preferences

- Deep teal clinical theme (`--primary: 180 60% 25%`).
- No emojis in code or UI.

## Gotchas

- After any API route change, rebuild the server: restart `artifacts/api-server: API Server` workflow.
- Session cookies require `credentials: "include"` in `lib/api-client-react/src/custom-fetch.ts` — already set.
- DB push (`pnpm --filter @workspace/db run push`) must be run before the server can query any table.
- The shared proxy routes `/api/*` to port 8080 and `/` to port 23777.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
- OpenAPI spec lives at `lib/api-spec/` — edit it then run codegen to regenerate hooks.
