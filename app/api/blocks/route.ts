import { NextResponse, NextRequest } from "next/server";
import { cookies } from "next/headers";
import { query } from "@/lib/db";
import { SESSION_COOKIE_NAME, parseSession } from "@/lib/auth";
import { requireCourseAccess } from "@/lib/course-access";

interface Block {
  id: string;
  title: string | null;
  content: string | null;
  created_at: string;
  updated_at: string;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const pageId = searchParams.get("page_id");
  const sectionId = searchParams.get("section_id");
  const cookieStore = await cookies();
  const session = parseSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  if (!pageId && !sectionId) {
    return NextResponse.json(
      { error: "page_id or section_id query parameter is required." },
      { status: 400 }
    );
  }

  try {
    let blocks;
    let courseId: string | null = null;

    if (pageId) {
      // Original logic: fetch blocks by page_id
      const sections = await query<{ course_id: string | null }>(
        `SELECT s.course_id
         FROM section_pages sp
         JOIN section s ON s.id = sp.section_id
         WHERE sp.page_id = $1
         LIMIT 1`,
        [pageId]
      );

      if (sections.length === 0 || !sections[0].course_id) {
        return NextResponse.json(
          { error: "Associated section not found." },
          { status: 404 }
        );
      }

      courseId = sections[0].course_id;

      blocks = await query<Block>(
        `SELECT b.id, b.title, b.content, b.created_at, b.updated_at
         FROM page_blocks pb
         JOIN block b ON b.id = pb.block_id
         WHERE pb.page_id = $1
         ORDER BY b.created_at ASC`,
        [pageId]
      );
    } else if (sectionId) {
      // New logic: fetch blocks by section_id through section_pages and page_blocks
      const sections = await query<{ course_id: string | null }>(
        `SELECT course_id FROM section WHERE id = $1`,
        [sectionId]
      );

      if (sections.length === 0 || !sections[0].course_id) {
        return NextResponse.json(
          { error: "Section not found." },
          { status: 404 }
        );
      }

      courseId = sections[0].course_id;

      blocks = await query<Block>(
        `SELECT b.id, b.title, b.content, b.created_at, b.updated_at
         FROM block b
         JOIN page_blocks pb ON pb.block_id = b.id
         JOIN page p ON p.id = pb.page_id
         JOIN section_pages sp ON sp.page_id = p.id
         WHERE sp.section_id = $1
         ORDER BY pb."order" ASC, b.created_at ASC`,
        [sectionId]
      );
    } else {
      return NextResponse.json(
        { error: "page_id or section_id query parameter is required." },
        { status: 400 }
      );
    }

    if (courseId) {
      await requireCourseAccess(courseId, session);
    }

    return NextResponse.json(blocks);
  } catch (error) {
    const status =
      typeof (error as any)?.status === "number" ? (error as any).status : 500;
    console.error("Error fetching blocks:", error);
    return NextResponse.json(
      {
        error: (error as Error).message || "Failed to fetch blocks",
      },
      { status }
    );
  }
}

export async function POST(request: NextRequest) {
  const cookieStore = await cookies();
  const session = parseSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  try {
    const { page_id, title, content, order } = await request.json();

    if (!page_id) {
      return NextResponse.json(
        { error: "page_id is required." },
        { status: 400 }
      );
    }

    // Create the block
    const newBlock = await query<Block>(
      `INSERT INTO block (title, content, created_at, updated_at)
       VALUES ($1, $2, NOW(), NOW())
       RETURNING id, title, content, created_at, updated_at`,
      [title || 'New Block', content || '']
    );

    if (newBlock.length === 0) {
      throw new Error('Failed to create block');
    }

    const blockId = newBlock[0].id;

    // Link block to page
    await query(
      `INSERT INTO page_blocks (page_id, block_id, "order", created_at)
       VALUES ($1, $2, $3, NOW())`,
      [page_id, blockId, order || 0]
    );

    return NextResponse.json({
      id: blockId,
      title: newBlock[0].title,
      content: newBlock[0].content,
      order: order || 0
    });
  } catch (error) {
    console.error("Error creating block:", error);
    return NextResponse.json(
      { error: "Failed to create block." },
      { status: 500 }
    );
  }
}
