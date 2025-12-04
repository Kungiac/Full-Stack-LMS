#!/usr/bin/env node
// Create enrollment table and enroll student.one in all courses

const { Pool } = require('pg');
const fs = require('fs');

const pool = new Pool({
  connectionString: process.env.POSTGRES_URL,
  ssl: process.env.DB_ALLOW_INSECURE_TLS === "true" ? { rejectUnauthorized: false } : undefined,
});

async function main() {
  try {
    // Run migration
    console.log('Creating enrollment table...');
    const migrationSQL = fs.readFileSync('lib/migrations/004_create_enrollment_table.sql', 'utf8');
    await pool.query(migrationSQL);
    console.log('✓ Enrollment table created');

    // Get student.one user ID
    const studentEmail = 'student.one@student.university.edu';
    console.log(`\nLooking up user ID for ${studentEmail}...`);
    
    // First, check if we need to use Supabase API to get the user ID
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
      console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set');
      process.exit(1);
    }

    const listUrl = `${SUPABASE_URL.replace(/\/$/, '')}/auth/v1/admin/users?limit=1000`;
    const listResp = await fetch(listUrl, {
      headers: {
        Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
        apikey: SERVICE_ROLE_KEY,
      },
    });
    const listData = await listResp.json();
    const users = listData.users || listData || [];
    const student = Array.isArray(users) ? users.find(u => u.email === studentEmail) : null;

    if (!student) {
      console.error(`Student ${studentEmail} not found`);
      process.exit(1);
    }

    const userId = student.id;
    console.log(`✓ Found user ID: ${userId}`);

    // Get all courses
    console.log('\nFetching courses...');
    const coursesResult = await pool.query('SELECT id, title FROM course ORDER BY title');
    console.log(`✓ Found ${coursesResult.rows.length} courses`);

    // Only enroll in first 5 courses
    const coursesToEnroll = coursesResult.rows.slice(0, 5);
    console.log(`\nEnrolling student in ${coursesToEnroll.length} courses...`);
    
    // First, clear existing enrollments
    await pool.query('DELETE FROM enrollment WHERE user_id = $1', [userId]);
    
    for (const course of coursesToEnroll) {
      try {
        await pool.query(
          'INSERT INTO enrollment (user_id, course_id) VALUES ($1, $2) ON CONFLICT (user_id, course_id) DO NOTHING',
          [userId, course.id]
        );
        console.log(`  ✓ Enrolled in: ${course.title}`);
      } catch (err) {
        console.error(`  ✗ Failed to enroll in ${course.title}:`, err.message);
      }
    }

    console.log('\n✓ Enrollment complete!');
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
