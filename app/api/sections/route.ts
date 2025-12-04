import { NextResponse, NextRequest } from "next/server";
import { cookies } from "next/headers";
import { query } from "@/lib/db";
import { SESSION_COOKIE_NAME, parseSession } from "@/lib/auth";
import { requireCourseAccess } from "@/lib/course-access";

export interface Section {
  id: string;
  course_id: string | null;
  title: string;
  year: number | null;
  semester: string | null;
  term: string | null;
  created_at: string;
  updated_at: string;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const courseId = searchParams.get("course_id");
  const cookieStore = await cookies();
  const session = parseSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  try {
    let sections: Section[];

    if (courseId) {
      await requireCourseAccess(courseId, session);
      sections = await query<Section>(
        "SELECT * FROM section WHERE course_id = $1 ORDER BY created_at DESC",
        [courseId]
      );
    } else {
      if (session.role === "student") {
        return NextResponse.json(
          { error: "Students must specify a course." },
          { status: 403 }
        );
      }

      sections = await query<Section>(
        "SELECT * FROM section ORDER BY created_at DESC"
      );
    }

    return NextResponse.json(sections);
  } catch (error) {
    const status =
      typeof (error as any)?.status === "number" ? (error as any).status : 500;
    console.error("Error fetching sections:", error);
    return NextResponse.json(
      {
        error:
          status === 404
            ? "Course not found"
            : (error as Error).message || "Failed to fetch sections",
      },
      { status }
    );
  }
}
