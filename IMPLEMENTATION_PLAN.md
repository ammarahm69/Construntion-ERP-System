# BuildFlow ERP implementation plan

## Phase 1 — Product shell and dashboard (implemented)
- Keep the approved warm-white and orange visual direction.
- Build a responsive shared sidebar/header and route navigation.
- Make dashboard metrics and charts derive from the workspace dataset, with clear demo data labeling and empty states.

## Phase 2 — Supabase and authentication (implemented; deployment setup remains)
- Add typed browser/server Supabase clients and middleware session refresh.
- Add tenant-aware PostgreSQL migrations with RLS, indexes, safe membership policies, and demo seed records.
- Add sign-in, registration, password reset, protected routes, and first-user organization onboarding.

## Phase 3 — Core ERP workflows (implemented)
- Implement project details and CRUD, task table/Kanban, inventory with guarded stock transactions, expense CRUD, and team directory/role administration.
- Validate server mutations and authorize them from the authenticated organization membership.

## Phase 4 — Analytics and exports (implemented)
- Add reports for project, budget, expenses, stock, and tasks; date/project filters; CSV export; and activity logging.

## Phase 5 — Delivery readiness (implemented)
- Added loading/error/empty states, responsive refinements, setup and deployment instructions.
- `npx tsc --noEmit`, `npm run lint`, and `npm run build` complete successfully.

## Working assumptions
- Sample data is visibly marked as demo data and is only a local preview when Supabase credentials are absent.
- Real organizations use Supabase Auth and Postgres; no service role key is exposed to client code.
- Database setup is delivered as migrations and seed SQL because this workspace has no Supabase project credentials.

## Activation required for a real workspace
- Set the Supabase URL and anon key in `.env.local`.
- Apply all migrations in `supabase/migrations` in numeric order.
- Configure Supabase Auth redirect URLs, then register and create the first organization.
