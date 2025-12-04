import { NextResponse, NextRequest } from "next/server";
import { cookies } from "next/headers";
import { query } from "@/lib/db";
import { SESSION_COOKIE_NAME, parseSession } from "@/lib/auth";

interface BlockOrder {
  id: string;
  order: number;
}

export async function POST(request: NextRequest) {
  const cookieStore = await cookies();
  const session = parseSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  try {
    const { page_id, blocks }: { page_id: string; blocks: BlockOrder[] } = await request.json();

    if (!page_id || !blocks || !Array.isArray(blocks)) {
      return NextResponse.json(
        { error: "Invalid page_id or blocks array." },
        { status: 400 }
      );
    }

    // Update order for each block in page_blocks table
    for (const block of blocks) {
      await query(
        `UPDATE page_blocks 
         SET "order" = $1 
         WHERE block_id = $2 AND page_id = $3`,
        [block.order, block.id, page_id]
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error updating block order:", err);
    return NextResponse.json(
      { error: "Failed to update block order." },
      { status: 500 }
    );
  }
}
