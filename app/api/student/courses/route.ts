import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE_NAME,
  parseSession,
} from "@/lib/auth";
import { query } from "@/lib/db";
import type { Course } from "@/app/api/courses/route";

// Supabase settings
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

export async function GET() {
  const cookieStore = await cookies();
  const session = parseSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  if (session.role !== "student") {
    return NextResponse.json(
      { error: "Only students can access this endpoint." },
      { status: 403 }
    );
  }

  try {
    // Get user ID from Supabase by email (session.username is email for Supabase users)
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        { error: "Supabase not configured." },
        { status: 500 }
      );
    }

    console.log('Looking up user with session.username:', session.username);

    const listUrl = `${SUPABASE_URL.replace(/\/$/, '')}/auth/v1/admin/users?limit=1000`;
    const listResp = await fetch(listUrl, {
      headers: {
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        apikey: SUPABASE_SERVICE_ROLE_KEY,
      },
    });
    const listData = await listResp.json();
    const users = listData.users || listData || [];
    const user = Array.isArray(users) ? users.find(u => u.email === session.username) : null;

    console.log('Found user:', user ? user.id : 'NOT FOUND');

    if (!user) {
      return NextResponse.json(
        { error: "User not found." },
        { status: 404 }
      );
    }

    // Fetch enrolled courses from enrollment table
    console.log('Fetching courses for user_id:', user.id);
    const courses = await query<Course>(
      `SELECT c.id, c.title, c.created_at, c.updated_at 
       FROM course c
       INNER JOIN enrollment e ON c.id = e.course_id
       WHERE e.user_id = $1
       ORDER BY c.created_at DESC`,
      [user.id]
    );

    console.log('Courses found:', courses.length);

    return NextResponse.json({
      username: session.username,
      courses,
    });
  } catch (error) {
    console.error("Error fetching student courses:", error);
    return NextResponse.json(
      { error: "Failed to fetch courses. Please try again later." },
      { status: 500 }
    );
  }
}

