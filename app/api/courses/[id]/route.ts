import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, parseSession } from "@/lib/auth";
import { requireCourseAccess } from "@/lib/course-access";

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

export async function GET(_: Request, { params }: RouteParams) {
  const cookieStore = await cookies();
  const session = parseSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const { id: courseId } = await params;

  if (!courseId) {
    return NextResponse.json(
      { error: "Course ID is required" },
      { status: 400 }
    );
  }

  try {
    const course = await requireCourseAccess(courseId, session);
    return NextResponse.json(course);
  } catch (error) {
    const status =
      typeof (error as any)?.status === "number" ? (error as any).status : 500;
    console.error("Error fetching course:", error);
    return NextResponse.json(
      {
        error:
          status === 404
            ? "Course not found"
            : (error as Error).message || "Failed to fetch course",
      },
      { status }
    );
  }
}

