// import { NextResponse, NextRequest } from "next/server";
// import { supabase } from "@/lib/supabase";
//
// interface RouteParams {
//     params: {
//         id: string;
//     };
// }
//
// export async function GET(request: NextRequest, { params }: RouteParams) {
//     const sectionId = params.id;
//
//     // Get section
//     const { data: section, error: sectionError } = await supabase
//         .from("section")
//         .select("*")
//         .eq("id", sectionId)
//         .single();
//
//     if (sectionError) {
//         return NextResponse.json({ error: sectionError.message }, { status: 500 });
//     }
//
//     // Get pages
//     const { data: pagesData, error: pagesError } = await supabase
//         .from("section_pages")
//         .select("page_id, page(*)")
//         .eq("section_id", sectionId);
//
//     if (pagesError) {
//         return NextResponse.json({ error: pagesError.message }, { status: 500 });
//     }
//
//     // Fetch blocks for each page
//     for (const row of pagesData ?? []) {
//         const { data: blocksData } = await supabase
//             .from("page_blocks")
//             .select("block_id, block(*)")
//             .eq("page_id", row.page.id)
//             .returns<PageBlockRow[]>();
//
//         row.page.blocks = blocksData?.map(item => item.block) ?? [];
//     }
//
//
//     return NextResponse.json({
//         ...section,
//         pages: pagesData.map(row => row.page),
//     });
// }

export {};
