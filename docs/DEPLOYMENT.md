# Hosting Niaa Boutique

The app supports Vercel and Render. Both can use the existing Supabase Postgres database. Running both against one database shares orders, inventory and settings.

## Vercel

Import the project repository in Vercel and select the Next.js framework preset. Use the repository root as the project root. The existing `vercel.json` defines the daily maintenance schedule.

Set the environment variables from `.env.example` that your deployment uses. Set `SITE_URL` to the final HTTPS address. The database connection and application secret are required for normal operation. Configure provider variables for payments, email, shipping and media before using those integrations.

Deploy, then open `/api/health` and the storefront. The health endpoint checks the database connection.

## Render

Create a Blueprint from the same repository using `render.yaml`. The blueprint selects a free Node web service. Enter the environment values requested by the blueprint. Add the other applicable variables from `.env.example` in the service environment settings. Set `SITE_URL` to the Render service's HTTPS address.

Render builds with `npm ci && npm run build` and starts with `npm start`. Check `/api/health` after deployment. Free services may spin down when idle.

## Database and maintenance

For a database that needs migrations, run `npm run db:migrate` from the project with the intended database environment. Avoid rerunning the seed on a live store. Seed only a fresh database when sample data is wanted.

When both hosts share a database, run maintenance on only one host. Vercel uses the schedule in `vercel.json`. Render does not schedule maintenance automatically.

## Launch checks

Verify storefront browsing, sign-in, checkout and admin workflows. Test the integrations with their intended provider accounts before accepting real orders. Review the launch checklist in `docs/RUNBOOK.md`.
