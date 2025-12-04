# Quick Start Guide

## How to Run Locally

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start Development Server**
   ```bash
   npm run dev
   ```

3. **Open in Browser**
   - Navigate to: `http://localhost:3000`

## Login Credentials

### Teacher Account
- **Email:** angel.carter@university.edu
- **Password:** Check your Supabase project (users must be migrated first)

### Student Account
- **Email:** student.one@student.university.edu
- **Password:** Check your Supabase project (users must be migrated first)

## First Time Setup

Before logging in, you must:

1. **Create the `profiles` table** in Supabase:
   - Go to your Supabase project → SQL Editor
   - Run the SQL from `DEPLOYMENT_SUPABASE.md`

2. **Migrate user accounts**:
   ```bash
   node scripts/migrate-to-supabase-run.js
   ```
   - When prompted, enter your Supabase URL and service role key
   - This creates/updates the users in Supabase Auth and sets their roles

3. **Log in** with either account above

## Layout

- **Top Menu:** Course title on the left, profile dropdown on the right
- **Left Sidebar:** Section selector (dropdown) and pages list
- **Right Content:** Selected page with all its blocks displayed

## Environment Variables

Your `.env.local` file should have:
```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_URL=https://your-project.supabase.co
POSTGRES_URL=your-postgres-connection-string
```

## Build for Production

```bash
npm run build
npm start
```

## Troubleshooting

- **Port 3000 in use?** Kill the process: `npx kill-port 3000`
- **Database connection issues?** Check `POSTGRES_URL` in `.env.local`
- **Can't log in?** Make sure the `profiles` table exists and migration was run
