import { NextRequest, NextResponse } from "next/server";

import {
  PATH_HEADER,
  isAdminHost,
  isAdminPath,
  isFileRequest,
  siblingHost,
} from "@/lib/hosts";

/**
 * Sends each request to the product that owns its host.
 *
 * nickelbros.com is the website; admin.nickelbros.com is the editor. One
 * deployment answers both, so something has to decide which of the two a
 * given URL belongs to, and this is it:
 *
 *   admin host, admin path or file → through
 *   admin host, anything else → the dashboard (so / lands on the editor,
 *                               not on the company's home page)
 *   site host,  admin path  → moved to the admin host, path intact
 *   site host,  anything else → through, to the page router
 *
 * The site host's redirect is a convenience, not a lock: anyone who knows
 * the admin address can reach it, and the API's auth is what keeps them
 * out. What this does guarantee is that a visitor who mistypes a URL on
 * the public domain never lands in a login form.
 */
export function middleware(request: NextRequest) {
  const host = request.headers.get("host");
  const { pathname, search } = request.nextUrl;

  if (isAdminHost(host)) {
    /* A route handler is not a page either: the editor calls
       /api/revalidate the moment it publishes, and a redirect is not
       an answer it can use. */
    const through =
      isAdminPath(pathname) ||
      isFileRequest(pathname) ||
      pathname.startsWith("/api/");

    if (through) {
      const answer = NextResponse.next();
      /* A header rather than a robots.txt, because one build serves both
         hosts and a generated robots.txt cannot tell them apart. */
      answer.headers.set("X-Robots-Tag", "noindex, nofollow");
      return answer;
    }

    /* The editor has no public pages, so / is the dashboard, and so is
       anything else asked for here. The dashboard bounces to /login on
       its own when nobody is signed in. */
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (isAdminPath(pathname) && host) {
    const url = new URL(`${pathname}${search}`, request.url);
    url.host = siblingHost(host, "admin");
    return NextResponse.redirect(url);
  }

  /*
   * The path, carried on the request so the page that answers can read
   * it. A page gets its own path from its parameters, but the not-found
   * page gets no parameters at all, and it has to know which side of
   * the business the address it is standing in for belongs to.
   */
  const headers = new Headers(request.headers);
  headers.set(PATH_HEADER, pathname);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  /*
   * Everything except the things that are neither page nor editor:
   * Next's own build output, the stock artwork pages ship with, and the
   * files a browser asks for by convention.
   */
  matcher: [
    "/((?!_next/static|_next/image|seed/|favicon.ico|robots.txt|sitemap.xml).*)",
  ],
};
