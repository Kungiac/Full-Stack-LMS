import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl) {
    throw new Error(
        "Missing Supabase URL. Set NEXT_PUBLIC_SUPABASE_URL or SUPABASE_URL in your env file."
    );
}

if (!supabaseServiceRoleKey) {
    throw new Error(
        "Missing Supabase service role key. Set SUPABASE_SERVICE_ROLE_KEY in your env file."
    );
}

export const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);
