#!/usr/bin/env node
// Set passwords for existing Supabase users
// Prompts for Supabase credentials and passwords for each user

const fs = require('fs');
const readline = require('readline');

const mappingPath = 'scripts/migrate-users.json';
if (!fs.existsSync(mappingPath)) {
  console.error(`Mapping file not found: ${mappingPath}`);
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

  for (const m of mappings) {
    console.log(`\n${m.username} (${m.email})`);
    const password = await question('Enter new password (or press Enter to skip): ');
    
    if (!password) {
      console.log('Skipped.');
      continue;
    }

    try {
      // Find user by email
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

      if (!existingUser) {
        console.error(`User ${m.email} not found in Supabase`);
        continue;
      }

      // Update password via admin endpoint
      const updateUrl = `${base}/auth/v1/admin/users/${existingUser.id}`;
      const updateResp = await fetch(updateUrl, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
          apikey: SERVICE_ROLE_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password }),
      });

      if (updateResp.ok) {
        console.log(`✓ Password updated for ${m.email}`);
      } else {
        const errText = await updateResp.text();
        console.error(`✗ Failed to update password: ${errText}`);
      }
    } catch (err) {
      console.error('Error:', err.message);
    }
  }

  console.log('\nPassword setup complete.');
})();
