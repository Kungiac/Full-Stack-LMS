Deployment checklist

This file contains minimal steps to deploy this Next.js app to Vercel.

1) Environment variables (set these in Vercel project settings, not in `.env.local`):

- `POSTGRES_URL` or `DATABASE_URL` (production DB connection string)
- `SUPABASE_URL` and `SUPABASE_ANON_KEY` (if using Supabase client)
- `SUPABASE_SERVICE_ROLE_KEY` (if server-side privileged actions)
- `NEXTAUTH_SECRET` or any session secret used by your app
- `DB_ALLOW_INSECURE_TLS` (optional) - only set to `true` for debugging local cert issues; do NOT set in production

2) Build & Framework

- This repo uses Next.js 16. Vercel automatically detects Next apps and will run `npm run build`.
- `next.config.ts` contains `turbopack.root` to avoid workspace root warnings.

3) Security notes

- The code defaults to strict TLS certificate verification. If you previously relied on `NODE_TLS_REJECT_UNAUTHORIZED=0` for development, remove that from production.
- Keep `.env.local` out of git (this repo already ignores it).

4) Optional: Vercel Postgres

- If you plan to use Vercel Postgres, set `POSTGRES_URL` to the provided connection string and follow Vercel Postgres docs.

5) Deploy

- Push your branch to GitHub and import the repository in the Vercel dashboard, or connect via the Vercel GitHub integration.
- Configure the environment variables in Vercel > Project > Settings > Environment Variables.
- Trigger a Deploy.

If you want, I can also:
- Add a GitHub Action to trigger Vercel deploys.
- Add a default `vercel.json` rewrite/headers config for production headers.
