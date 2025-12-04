/**
 * Migration script to create users in Supabase Auth and insert profile rows.
 *
 * Usage:
 *   Set environment variables: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
 *   Edit `scripts/migrate-users.json` to map local usernames to emails and roles.
 *   Run: `node --loader ts-node/esm scripts/migrate-to-supabase.ts` or compile with ts-node
 *
 * Notes:
 * - This script uses the Supabase Admin REST endpoints. It requires the
 *   Supabase service role key (keep it secret).
 * - Ensure the `profiles` table exists in your Supabase database with at least
 *   columns: id (uuid primary key), email (text), role (text).
 */

import fs from "fs";

type Mapping = {
  username: string;
  email: string;
  role: string; // e.g. 'student' | 'teacher' | 'admin'
  password?: string;
};

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your environment.");
  process.exit(1);
}

const mappingPath = "scripts/migrate-users.json";
if (!fs.existsSync(mappingPath)) {
  console.error(`Mapping file not found: ${mappingPath}`);
  console.error("Create the file with an array of {username,email,role,password?} objects.");
  process.exit(1);
}

const raw = fs.readFileSync(mappingPath, "utf-8");
const mappings: Mapping[] = JSON.parse(raw);

async function createOrUpdateUser(m: Mapping) {
  const adminCreateUrl = `${SUPABASE_URL.replace(/\/$/, "")}/auth/v1/admin/users`;

  // Try to create the user
  try {
    const createResp = await fetch(adminCreateUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
        apikey: SERVICE_ROLE_KEY,
        "Content-Type": "application/json",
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
      // If user already exists, try to look them up and update metadata
      console.warn(`Create user failed for ${m.email}:`, createData);
      // Try to find existing user by email
      const listUrl = `${SUPABASE_URL.replace(/\/$/, "")}/auth/v1/admin/users?email=${encodeURIComponent(
        m.email
      )}`;
      const listResp = await fetch(listUrl, {
        headers: {
          Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
          apikey: SERVICE_ROLE_KEY,
        },
      });
      const listData = await listResp.json();
      const existing = Array.isArray(listData) ? listData[0] : listData;
      if (existing && existing.id) {
        // Update user metadata
        const patchUrl = `${SUPABASE_URL.replace(/\/$/, "")}/auth/v1/admin/users/${existing.id}`;
        await fetch(patchUrl, {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
            apikey: SERVICE_ROLE_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ user_metadata: { migrated_from: m.username, role: m.role } }),
        });
        return existing;
      }
      throw new Error("Failed to create or locate existing user");
    }

    return createData;
  } catch (err) {
    console.error(`Error creating/updating user ${m.email}:`, err);
    throw err;
  }
}

async function upsertProfile(user: any, m: Mapping) {
  // Insert or upsert into the public.profiles table via Supabase REST
  const profilesUrl = `${SUPABASE_URL.replace(/\/$/, "")}/rest/v1/profiles`;

  const profile = { id: user.id, email: m.email, role: m.role };

  // Try upsert (POST with upsert header)
  const resp = await fetch(profilesUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      apikey: SERVICE_ROLE_KEY,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates", // upsert
    },
    body: JSON.stringify(profile),
  });

  if (!resp.ok) {
    const text = await resp.text();
    console.warn("Failed to upsert profile:", resp.status, text);
  }
}

async function run() {
  for (const m of mappings) {
    console.log(`Processing ${m.username} -> ${m.email} (${m.role})`);
    const user = await createOrUpdateUser(m);
    if (user && user.id) {
      await upsertProfile(user, m);
      console.log(`User ${m.email} ensured in Supabase with id ${user.id}`);
    } else {
      console.warn(`No user id returned for ${m.email}`);
    }
  }
}

run().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
