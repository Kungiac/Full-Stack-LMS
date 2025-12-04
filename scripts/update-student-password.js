#!/usr/bin/env node
// Update password for student.one

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const email = 'student.one@student.university.edu';
const newPassword = 'test1234';

(async function main() {
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in environment');
    process.exit(1);
  }

  const base = SUPABASE_URL.replace(/\/$/, '');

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
    const existingUser = Array.isArray(users) ? users.find(u => u.email === email) : null;

    if (!existingUser) {
      console.error(`User ${email} not found in Supabase`);
      process.exit(1);
    }

    console.log(`Found user: ${email} (${existingUser.id})`);

    // Update password via admin endpoint
    const updateUrl = `${base}/auth/v1/admin/users/${existingUser.id}`;
    const updateResp = await fetch(updateUrl, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
        apikey: SERVICE_ROLE_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ password: newPassword }),
    });

    if (updateResp.ok) {
      console.log(`✓ Password updated for ${email} to: ${newPassword}`);
    } else {
      const errText = await updateResp.text();
      console.error(`✗ Failed to update password: ${errText}`);
      process.exit(1);
    }
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
})();
