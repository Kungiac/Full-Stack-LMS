import { NextResponse, NextRequest } from "next/server";
import { cookies } from "next/headers";
import { query } from "@/lib/db";
import { SESSION_COOKIE_NAME, parseSession } from "@/lib/auth";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const cookieStore = await cookies();
  const session = parseSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const { title, content } = body;

    // Build update query dynamically based on provided fields
    const updates: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (title !== undefined) {
      updates.push(`title = $${paramCount}`);
      values.push(title);
      paramCount++;
    }

    if (content !== undefined) {
      updates.push(`content = $${paramCount}`);
      values.push(content);
      paramCount++;
    }

    if (updates.length === 0) {
      return NextResponse.json(
        { error: "No fields to update." },
        { status: 400 }
      );
    }

    updates.push(`updated_at = NOW()`);
    values.push(id);

    await query(
      `UPDATE block 
       SET ${updates.join(', ')}
       WHERE id = $${paramCount}`,
      values
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error updating block:", err);
    return NextResponse.json(
      { error: "Failed to update block." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const cookieStore = await cookies();
  const session = parseSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  try {
    const { id } = await params;

    // Delete from page_blocks junction table first (foreign key constraint)
    await query('DELETE FROM page_blocks WHERE block_id = $1', [id]);

    // Delete from block table
    await query('DELETE FROM block WHERE id = $1', [id]);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error deleting block:", err);
    return NextResponse.json(
      { error: "Failed to delete block." },
      { status: 500 }
    );
  }
}
