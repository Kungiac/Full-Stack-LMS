import { NextResponse, NextRequest } from "next/server";
import { cookies } from "next/headers";
import { query } from "@/lib/db";
import { SESSION_COOKIE_NAME, parseSession } from "@/lib/auth";
import { requireCourseAccess } from "@/lib/course-access";

interface Page {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const sectionId = searchParams.get("section_id");
  const cookieStore = await cookies();
  const session = parseSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  if (!sectionId) {
    return NextResponse.json(
      { error: "section_id query parameter is required." },
      { status: 400 }
    );
  }

  try {
    const sections = await query<{ course_id: string | null }>(
      "SELECT course_id FROM section WHERE id = $1",
      [sectionId]
    );

    if (sections.length === 0 || !sections[0].course_id) {
      return NextResponse.json(
        { error: "Section not found." },
        { status: 404 }
      );
    }

    await requireCourseAccess(sections[0].course_id, session);

    const pages = await query<Page>(
      `SELECT p.id, p.title, p.created_at, p.updated_at
       FROM section_pages sp
       JOIN page p ON p.id = sp.page_id
       WHERE sp.section_id = $1
       ORDER BY p.created_at ASC`,
      [sectionId]
    );

    return NextResponse.json(pages);
  } catch (error) {
    const status =
      typeof (error as any)?.status === "number" ? (error as any).status : 500;
    console.error("Error fetching pages:", error);
    return NextResponse.json(
      {
        error:
          status === 404
            ? "Section not found"
            : (error as Error).message || "Failed to fetch pages",
      },
      { status }
    );
  }
}
