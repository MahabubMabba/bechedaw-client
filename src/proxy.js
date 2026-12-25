import { NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Optimistic route protection: if there is no Better Auth session cookie at all,
 * send the visitor to the login page. Real authorization always happens on the
 * Express API, which verifies the JWT and reloads the user from MongoDB.
 */
export function proxy(request) {
  const sessionCookie = getSessionCookie(request);
  if (!sessionCookie) {
    const loginUrl = new URL("/login", request.url);
    const target = request.nextUrl.pathname + request.nextUrl.search;
    if (target && target !== "/dashboard") loginUrl.searchParams.set("redirect", target);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/checkout/:path*"],
};
