# BuildFlow ERP

BuildFlow is a construction management MVP built with Next.js App Router, React, TypeScript, Tailwind CSS, and Node.js route handlers. It uses Supabase Auth and PostgreSQL for authenticated tenant workspaces. Without Supabase environment variables it opens a clearly marked browser-only demo workspace.

## Local development

Requirements: Node.js 20.9 or newer and npm.

```bash
npm install
copy .env.example .env.local
npm run dev
```

Open http://localhost:3000. Without Supabase credentials, the sample workspace is stored in your browser's local storage. Use Settings to rename it or clear the site's local storage to reset the preview.

## Supabase setup

1. Create a Supabase project.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local` using the project API URL and publishable key. The app also accepts the legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Set `NEXT_PUBLIC_SITE_URL` to the local or deployed origin for password recovery links.
3. Apply the SQL files under `supabase/migrations` in numeric order using the Supabase SQL editor or Supabase CLI (`supabase db push`). They create the organization model, tenant constraints, RLS policies, stock adjustment RPC, and demo workspace seeder.
4. In Supabase Auth settings, configure the site URL and redirect allow-list to include `http://localhost:3000/auth/callback` and your deployed `/auth/callback` URL. Enable email verification according to your organization's policy.
5. Register from `/register`, verify your email if enabled, sign in, then create the first workspace. The first user becomes its administrator. The onboarding sample-data option seeds four construction projects, 15 tasks, 12 materials, 15 expenses, and six team members.

The browser uses only the Supabase publishable key (or the legacy anon key). Row Level Security and server-side membership checks guard tenant data. Never add a secret/service-role key or database password to `NEXT_PUBLIC_*` variables or browser code.

## Main workflows

- Projects: create, edit, delete with confirmation, search, filter, sort, and open tabbed project details.
- Tasks: create, assign, set due dates and priorities, update status, and move cards in the Kanban view.
- Inventory: maintain material details, low-stock alerts, valuation, and positive/negative stock transactions. Database checks reject negative stock.
- Expenses: track categories, project allocations, dates, vendors, and payment states; dashboard totals derive from saved expense records.
- Team: search the directory and manage team records and roles as an administrator.
- Reports: filter by date and project, compare budget with actual spending, review inventory/task metrics, and export filtered CSV.

## Scripts

```bash
npm run dev
npm run lint
npm run build
npm run start
```

`/api/health` is a Node.js route handler and returns service health JSON.

## Demo accounts

The browser-only preview requires no account and uses clearly labeled sample records. A real demo login must be created in your own Supabase project: register an account, create a workspace with sample data, then invite or create accounts according to your Auth settings. No shared password or production credential is included in this repository.

## Vercel deployment

1. Import this repository into Vercel and select the Next.js framework preset.
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_SITE_URL` to the Vercel environment settings for each target environment.
3. Apply the Supabase migrations and add the deployment's `/auth/callback` URL to Supabase Auth's redirect allow-list.
4. Deploy with the default build command (`npm run build`) and start command managed by Vercel.

## Current scope

Demo data persists in local storage only when Supabase is not configured. Authenticated workspaces use Supabase Postgres. Team records currently manage directory details and workspace roles; sending email invitations to create Auth users is not included.
