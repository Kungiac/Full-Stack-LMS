import { NextResponse } from "next/server";

export async function GET() {
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
  const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

  return NextResponse.json({
    SUPABASE_URL: SUPABASE_URL ? "✓ set" : "✗ missing",
    SUPABASE_ANON_KEY: SUPABASE_ANON_KEY ? "✓ set" : "✗ missing",
    SUPABASE_SERVICE_ROLE_KEY: SUPABASE_SERVICE_ROLE_KEY ? "✓ set" : "✗ missing",
  });
}
