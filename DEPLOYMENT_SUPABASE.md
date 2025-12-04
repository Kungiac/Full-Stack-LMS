Supabase migration notes

1) Profiles table (Supabase)

If you plan to store user roles in a `profiles` table, run this SQL in your Supabase SQL editor:

```sql
create table if not exists profiles (
  id uuid primary key,
  email text unique,
  role text,
  created_at timestamptz default now()
);
```

This table will be upserted by the migration script below.

2) Migrating existing local accounts to Supabase

- Edit `scripts/migrate-users.json` to set the correct emails for your accounts and desired roles (the file includes `angelc` -> `teacher` and `student1` -> `student` by default).
- Set env vars `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` locally and run the migration script:

```powershell
# Windows PowerShell
$env:SUPABASE_URL = "https://your-supabase-project.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY = "your-service-role-key"
node scripts/migrate-to-supabase.ts
```

The script will create or update users in Supabase Auth, set `user_metadata` with `migrated_from` and `role`, and upsert rows in the `profiles` table with the given role.

Notes & safety

- The migration requires the Supabase service role key — keep it secret and do not commit it to source control.
- The script will mark created users' emails as confirmed (`email_confirm: true`).
- Passwords in `scripts/migrate-users.json` are used when provided; otherwise a random password will be generated. For production, it's better to have users reset passwords via Supabase's password reset flow.

If you'd like, I can also:

- Wire this migration into a simple CLI with prompts to input real emails.
- Add a small admin UI in the app to manage user roles and trigger migrations.
