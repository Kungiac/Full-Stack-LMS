import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_CREDENTIALS,
  SESSION_COOKIE_NAME,
  STUDENT_PROFILES,
  createSessionPayload,
  normalizeUsername,
  parseSession,
  serializeSession,
  SessionRole,
} from "@/lib/auth";
import type { NextRequest, NextResponse } from "next/server";

// Supabase settings
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 8; // 8 hours

interface LoginRequestBody {
  email?: string;
  username?: string;
  password?: string;
  mode?: SessionRole;
}

function unauthorized(message: string) {
  return NextResponse.json({ error: message }, { status: 401 });
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as LoginRequestBody;
  const { email, username, password, mode } = body;

  // Accept either email or username for backwards compatibility
  const credential = email || username;

  if (!credential || !password) {
    return NextResponse.json({ error: "Email/username and password are required." }, { status: 400 });
  }

  // If credential looks like an email or is explicitly an email, try Supabase auth first
  const looksLikeEmail = credential.includes("@");

  if (looksLikeEmail && SUPABASE_URL && SUPABASE_ANON_KEY && SUPABASE_SERVICE_ROLE_KEY) {
    try {
      console.log("Attempting Supabase auth for:", credential);
      // Use Supabase sign in endpoint
      const signInUrl = `${SUPABASE_URL.replace(/\/$/, "")}/auth/v1/token?grant_type=password`;

      const authResp = await fetch(signInUrl, {
        method: "POST",
        headers: {
          apikey: SUPABASE_ANON_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: credential,
          password: password,
        }),
      });

      const authData = await authResp.json();
      if (!authResp.ok) {
        console.error("Supabase auth failed:", authData);
        return unauthorized(authData?.error_description || authData?.error || "Invalid credentials");
      }

      const user = authData?.user;
      if (!user) return unauthorized("Authentication failed: no user returned.");

      // Fetch profile (role) from profiles table using service role key
      const profilesUrl = `${SUPABASE_URL.replace(/\/$/, "")}/rest/v1/profiles?select=role&id=eq.${user.id}`;
      const profileResp = await fetch(profilesUrl, {
        headers: {
          Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          apikey: SUPABASE_SERVICE_ROLE_KEY,
        },
      });
      let role: SessionRole = "student";
      if (profileResp.ok) {
        const rows = await profileResp.json();
        if (Array.isArray(rows) && rows.length > 0 && rows[0].role) {
          role = rows[0].role as SessionRole;
        }
      }

      const normalized = normalizeUsername(user.email || user.id || credential);
      const sessionPayload = createSessionPayload(role, normalized);
      const cookieStore = await cookies();
      cookieStore.set(SESSION_COOKIE_NAME, serializeSession(sessionPayload), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: COOKIE_MAX_AGE_SECONDS,
      });

      return NextResponse.json({
        success: true,
        role,
        username: normalized,
        redirectTo: role === "teacher" || role === "admin" ? "/courses" : `/students/${encodeURIComponent(normalized)}`,
      });
    } catch (err) {
      console.error("Supabase auth error:", err);
      return unauthorized("Authentication failed: " + (err instanceof Error ? err.message : "unknown error"));
    }
  }

  // If we reach here with an email, Supabase wasn't configured properly
  if (looksLikeEmail) {
    return unauthorized("Email login is not configured. Please contact support.");
  }

  // Fallback to legacy username/password (local) auth for non-email usernames
  if (!mode) {
    return NextResponse.json({ error: "Login mode required for legacy accounts." }, { status: 400 });
  }

  const normalizedUsername = normalizeUsername(credential);

  if (mode === "admin") {
    if (normalizedUsername !== ADMIN_CREDENTIALS.username || password !== ADMIN_CREDENTIALS.password) {
      return unauthorized("Invalid admin credentials.");
    }
  } else if (mode === "student") {
    const profile = STUDENT_PROFILES[normalizedUsername];
    if (!profile || profile.password !== password) {
      return unauthorized("Invalid student credentials.");
    }
  } else {
    return NextResponse.json({ error: "Unsupported login mode." }, { status: 400 });
  }

  const sessionPayload = createSessionPayload(mode as SessionRole, normalizedUsername);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, serializeSession(sessionPayload), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE_SECONDS,
  });

  return NextResponse.json({
    success: true,
    redirectTo: mode === "admin" ? "/courses" : `/students/${normalizedUsername}`,
    session: {
      role: sessionPayload.role,
      username: sessionPayload.username,
    },
  });
}

export async function GET() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = parseSession(sessionCookie);

  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  return NextResponse.json({
    session: {
      role: session.role,
      username: session.username,
    },
  });
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  return NextResponse.json({ success: true });
}

