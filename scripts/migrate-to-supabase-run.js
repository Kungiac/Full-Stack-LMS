#!/usr/bin/env node
// Interactive migration runner for migrate-users.json
// Prompts for SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY if not provided via env.

const fs = require('fs');
const readline = require('readline');

const mappingPath = 'scripts/migrate-users.json';
if (!fs.existsSync(mappingPath)) {
  console.error(`Mapping file not found: ${mappingPath}`);
  console.error('Create the file with an array of {username,email,role,password?} objects.');
  process.exit(1);
}

const raw = fs.readFileSync(mappingPath, 'utf8');
let mappings;
try {
  mappings = JSON.parse(raw);
} catch (err) {
  console.error('Failed to parse mapping file:', err);
  process.exit(1);
}

function question(prompt) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(prompt, (ans) => { rl.close(); resolve(ans); }));
}

(async function main() {
  const envUrl = process.env.SUPABASE_URL;
  const envKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const SUPABASE_URL = envUrl || (await question('Supabase URL (e.g. https://xyz.supabase.co): '));
  const SERVICE_ROLE_KEY = envKey || (await question('Supabase SERVICE ROLE KEY (will not be stored): '));

  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    console.error('Supabase URL and service role key are required.');
    process.exit(1);
  }

  const base = SUPABASE_URL.replace(/\/$/, '');
    const dryRun = process.argv.includes('--dry-run');

  for (const m of mappings) {
    console.log(`Processing ${m.username} -> ${m.email} (${m.role})`);
    try {
      if (dryRun) {
        console.log(`[dry-run] Would create or ensure user ${m.email} with role=${m.role}`);
        // simulate existing id
        const simulatedId = `sim-${m.username}`;
        await upsertProfile(simulatedId, m, base, SERVICE_ROLE_KEY, dryRun);
        continue;
      }

      const adminCreateUrl = `${base}/auth/v1/admin/users`;
      const createResp = await fetch(adminCreateUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
          apikey: SERVICE_ROLE_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: m.email,
          password: m.password || Math.random().toString(36).slice(-10),
          email_confirm: true,
          user_metadata: { migrated_from: m.username, role: m.role },
        }),
      });

      const createData = await createResp.json();
      if (!createResp.ok) {
        // Check if user already exists and get their ID
        if (createData.error_code === 'email_exists') {
          console.warn(`User ${m.email} already exists in Supabase Auth`);
          // Use admin endpoint to list users with pagination/search
          // Note: Supabase admin endpoint may not support direct email search, so we'll list all and filter
          const listUrl = `${base}/auth/v1/admin/users?limit=1000`;
          const listResp = await fetch(listUrl, {
            headers: {
              Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
              apikey: SERVICE_ROLE_KEY,
            },
          });
          const listData = await listResp.json();
          const users = listData.users || listData || [];
          const existingUser = Array.isArray(users) ? users.find(u => u.email === m.email) : null;
          
          if (existingUser && existingUser.id) {
            console.log(`Found existing user ${m.email} with id=${existingUser.id}`);
            // Update user metadata
            const patchUrl = `${base}/auth/v1/admin/users/${existingUser.id}`;
            const patchResp = await fetch(patchUrl, {
              method: 'PUT',
              headers: {
                Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
                apikey: SERVICE_ROLE_KEY,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ user_metadata: { migrated_from: m.username, role: m.role } }),
            });
            if (patchResp.ok) {
              console.log(`Updated metadata for ${m.email}`);
            } else {
              console.warn(`Failed to update metadata for ${m.email}`);
            }
            // Upsert profile
            await upsertProfile(existingUser.id, m, base, SERVICE_ROLE_KEY, dryRun);
            continue;
          } else {
            console.error(`Could not find user ${m.email} in Supabase users list`);
            continue;
          }
        } else {
          console.error(`Failed to create user for ${m.email}:`, createData);
          continue;
        }
      }

      const userId = createData?.id || createData?.user?.id;
      if (!userId) {
        console.warn('Create response did not include user id:', createData);
      } else {
        console.log(`Created user ${m.email} id=${userId}`);
      }

      const id = userId || (createData?.id || createData?.user?.id);
      if (id) await upsertProfile(id, m, base, SERVICE_ROLE_KEY, dryRun);
    } catch (err) {
      console.error('Error processing', m.email, err);
    }
  }

  console.log('Migration complete.');
})();

async function upsertProfile(userId, m, base, key, dryRun) {
  try {
    const profilesUrl = `${base}/rest/v1/profiles`;
    const profile = { id: userId, email: m.email, role: m.role };
    if (dryRun) {
      console.log(`[dry-run] Would upsert profile: ${JSON.stringify(profile)}`);
      return;
    }

    const resp = await fetch(profilesUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        apikey: key,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify(profile),
    });
    if (!resp.ok) {
      const text = await resp.text();
      console.warn('Failed to upsert profile:', resp.status, text);
    } else {
      console.log(`Upserted profile for ${m.email}`);
    }
  } catch (err) {
    console.error('Failed to upsert profile', err);
  }
}
