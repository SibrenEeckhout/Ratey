import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE } from "@/lib/constants";

const PUBLIC_ROUTES = ["/login", "/register"];

/**
 * Same-origin API proxy: /api/v1/* is forwarded to the backend so the HttpOnly cookie
 * stays first-party. Read at request time so the same image works in every environment.
 * (In Kubernetes the ingress usually routes /api/ directly and this path is never hit.)
 */
function apiTarget() {
  return (process.env.API_INTERNAL_URL ?? "http://localhost:3001").replace(/\/+$/, "");
}

/**
 * Lightweight route guard: only checks cookie presence. The API validates the token itself,
 * and the client redirects to /login on a 401.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/v1/")) {
    const url = new URL(pathname + request.nextUrl.search, apiTarget());
    return NextResponse.rewrite(url);
  }

  const hasToken = request.cookies.has(AUTH_COOKIE);
  const isPublic = PUBLIC_ROUTES.some((r) => pathname.startsWith(r));

  if (!hasToken && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (hasToken && isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/api/v1/:path*",
    "/((?!api|_next|serwist|icons|manifest\\.webmanifest|icon\\.png|~offline|.*\\.(?:png|svg|ico|js|map)$).*)",
  ],
};
