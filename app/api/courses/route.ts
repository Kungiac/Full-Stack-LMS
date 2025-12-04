import { NextResponse, NextRequest } from "next/server";
import { cookies } from "next/headers";
import { query } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  STUDENT_PROFILES,
  parseSession,
} from "@/lib/auth";

export interface Course {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const titlesParam = searchParams.get("titles");
  const cookieStore = await cookies();
  const session = parseSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  try {
    if (titlesParam) {
      let parsedTitles: string[];
      try {
        parsedTitles = JSON.parse(titlesParam) as string[];
      } catch {
        return NextResponse.json(
          { error: "Invalid titles parameter. Must be valid JSON." },
          { status: 400 }
        );
      }

      if (!Array.isArray(parsedTitles) || parsedTitles.length === 0) {
        return NextResponse.json(
          { error: "Titles must be a non-empty array." },
          { status: 400 }
        );
      }

      if (session.role === "student") {
        const profile = STUDENT_PROFILES[session.username];
        if (!profile) {
          return NextResponse.json(
            { error: "Student profile not found." },
            { status: 403 }
          );
        }
        const allowedTitles = new Set(profile.enrolledCourseTitles);
        const filteredTitles = parsedTitles.filter((title) =>
          allowedTitles.has(title)
        );

        if (filteredTitles.length === 0) {
          return NextResponse.json([], { status: 200 });
        }

        const placeholderList = filteredTitles
          .map((_, index) => `$${index + 1}`)
          .join(", ");

        const courses = await query<Course>(
          `SELECT id, title, created_at, updated_at 
         FROM course 
         WHERE title IN (${placeholderList})
         ORDER BY created_at DESC`,
          filteredTitles
        );

        return NextResponse.json(courses, { status: 200 });
      }

      const placeholderList = parsedTitles
        .map((_, index) => `$${index + 1}`)
        .join(", ");

      const courses = await query<Course>(
        `SELECT id, title, created_at, updated_at 
         FROM course 
         WHERE title IN (${placeholderList})
         ORDER BY created_at DESC`,
        parsedTitles
      );

      return NextResponse.json(courses, { status: 200 });
    }

    if (session.role === "student") {
      return NextResponse.json(
        { error: "Students cannot list all courses." },
        { status: 403 }
      );
    }

    const courses = await query<Course>(
      "SELECT id, title, created_at, updated_at FROM course ORDER BY created_at DESC"
    );

    return NextResponse.json(courses, { status: 200 });
  } catch (error) {
    console.error("Error fetching courses:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch courses",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
