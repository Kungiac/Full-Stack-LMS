// lib/types.ts

import {supabase} from "@/lib/supabase";

export interface Block {
    id: number;
    title: string;
    content: string;
}

export interface Page {
    id: number;
    blocks: Block[];
}

export interface PageRow {
    page: Page;
}

export interface PageBlockRow {
    block_id: number;
    block: Block;
}

const { data: pagesData } = await supabase
    .from("pages")
    .select("id");

