import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic check only: sends visitors without a session cookie to sign-in. Every page and
 * action still verifies the session and permissions on the server.
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const url = new URL("/sign-in", request.url);
    const next = request.nextUrl.pathname + request.nextUrl.search;
    if (next !== "/") url.searchParams.set("next", next);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/dashboard/:path*",
    "/pos/:path*",
    "/sales/:path*",
    "/customers/:path*",
    "/products/:path*",
    "/inventory/:path*",
    "/purchases/:path*",
    "/expenses/:path*",
    "/accounting/:path*",
    "/reports/:path*",
    "/settings/:path*",
    "/billing/:path*",
    "/register-business/:path*",
  ],
};
