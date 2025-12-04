import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, parseSession } from "@/lib/auth";

const PUBLIC_PATHS = ["/login", "/api/auth/session", "/"];

function isPublicPath(pathname: string) {
  if (pathname.startsWith("/_next") || pathname.startsWith("/favicon")) {
    return true;
  }
  return PUBLIC_PATHS.some((path) => pathname.startsWith(path));
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  const sessionValue = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = parseSession(sessionValue);

  if (!session) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (session.role === "student" && pathname === "/courses") {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = `/students/${session.username}`;
    return NextResponse.redirect(dashboardUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

