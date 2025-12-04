import { query } from "@/lib/db";
import { SessionPayload } from "@/lib/auth";

// Supabase settings
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

export interface CourseRow {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export class AccessError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function assertStudentAccess(
  courseId: string,
  session: SessionPayload
) {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new AccessError(500, "Supabase not configured.");
  }

  // Get user ID from Supabase by email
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

  if (!user) {
    throw new AccessError(403, "Student profile not found.");
  }

  // Check if student is enrolled in this course
  const enrollments = await query(
    "SELECT 1 FROM enrollment WHERE user_id = $1 AND course_id = $2",
    [user.id, courseId]
  );

  if (enrollments.length === 0) {
    throw new AccessError(403, "You are not enrolled in this course.");
  }
}

export async function requireCourseAccess(
  courseId: string,
  session: SessionPayload
): Promise<CourseRow> {
  const courses = await query<CourseRow>(
    "SELECT id, title, created_at, updated_at FROM course WHERE id = $1",
    [courseId]
  );

  if (courses.length === 0) {
    throw new AccessError(404, "Course not found.");
  }

  const course = courses[0];

  if (session.role === "student") {
    await assertStudentAccess(courseId, session);
  }

  return course;
}

