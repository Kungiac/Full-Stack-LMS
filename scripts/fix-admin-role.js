#!/usr/bin/env node

async function main() {
  const supabaseUrl = process.env.SUPABASE_URL || "https://xzidthnwzdwugzwxzvzs.supabase.co";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const adminEmail = process.argv[2] || "angel.carter@university.edu";

  if (!serviceRoleKey) {
    console.error("Error: SUPABASE_SERVICE_ROLE_KEY environment variable not set");
    process.exit(1);
  }

  console.log("=== Admin Role Fix ===\n");
  console.log(`Updating role for: ${adminEmail}`);
  console.log(`Using Supabase URL: ${supabaseUrl}\n`);

  try {
    // First, get the user ID by email
    const findUserUrl = `${supabaseUrl}/rest/v1/profiles?select=id,email,role&email=eq.${encodeURIComponent(
      adminEmail
    )}`;

    console.log("Fetching user profile...");
    const findResp = await fetch(findUserUrl, {
      headers: {
        Authorization: `Bearer ${serviceRoleKey}`,
        apikey: serviceRoleKey,
      },
    });

    if (!findResp.ok) {
      const err = await findResp.text();
      console.error("Failed to fetch user:", err);
      process.exit(1);
    }

    const profiles = await findResp.json();

    if (!profiles.length) {
      console.error(`No profile found for ${adminEmail}`);
      process.exit(1);
    }

    const profile = profiles[0];
    console.log(`Found profile:`, profile);

    // Update role to teacher
    const updateUrl = `${supabaseUrl}/rest/v1/profiles?id=eq.${profile.id}`;
    console.log("Updating role to 'teacher'...");

    const updateResp = await fetch(updateUrl, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${serviceRoleKey}`,
        apikey: serviceRoleKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ role: "teacher" }),
    });

    if (!updateResp.ok) {
      const err = await updateResp.text();
      console.error("Failed to update role:", err);
      process.exit(1);
    }

    console.log("✓ Role updated to 'teacher' successfully!");
    process.exit(0);
  } catch (err) {
    console.error("Error:", err.message);
    process.exit(1);
  }
}

main();
