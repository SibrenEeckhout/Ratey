import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE } from "@/lib/constants";

const PUBLIC_ROUTES = ["/login", "/register"];

/**
 * Lightweight route guard: only checks cookie presence. The API validates the token itself,
 * and the client redirects to /login on a 401.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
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
  matcher: ["/((?!api|_next|serwist|icons|manifest\\.webmanifest|icon\\.png|~offline|.*\\.(?:png|svg|ico|js|map)$).*)"],
};
