import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";

import { SITE_TAG, pageTag } from "@/lib/siteLoad";

/**
 * Says a stored page has changed, so the site stops serving the old one.
 *
 * The website keeps what it reads — four reads stand behind every page,
 * and making them again for every visitor is most of the wait. Keeping
 * them would normally mean a published change takes until the window
 * runs out to appear, which is not what publishing means. So the editor
 * says when: it calls here after a publish, the tag is cleared, and the
 * next visitor gets the new page.
 *
 * Who may say so: only somebody the API already recognises. The token
 * is not read here — it is handed back to the API, which is the one
 * that issued it and the only thing that can judge it. That keeps a
 * second copy of the rules from existing, and a second copy is how two
 * answers to the same question start.
 */

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

async function recognised(token: string): Promise<boolean> {
  try {
    const res = await fetch(`${API}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok;
  } catch {
    /* No answer is not a yes. */
    return false;
  }
}

export async function POST(request: NextRequest) {
  const offered = request.headers.get("authorization") ?? "";
  const token = offered.toLowerCase().startsWith("bearer ")
    ? offered.slice(7).trim()
    : "";

  if (!token || !(await recognised(token))) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  }

  let paths: string[] = [];
  try {
    const body = await request.json();
    if (Array.isArray(body?.paths)) {
      paths = body.paths.filter(
        (path: unknown): path is string =>
          typeof path === "string" && path.startsWith("/")
      );
    }
  } catch {
    /* No body, or not JSON: clear the site and have done with it. */
  }

  /*
   * The header and footer are pages too, stored under /_globals, and
   * they frame every address on the site. Nothing short of clearing
   * the lot is right when one of those changes — and when the editor
   * names no path at all, it is saying it does not know what moved.
   */
  const everything =
    paths.length === 0 || paths.some((path) => path.startsWith("/_globals"));

  /* Gone, not merely stale. Publishing means the old page stops being
     served now, so the next visitor waits for the new reading rather
     than being handed the thing the admin just replaced. */
  const atOnce = { expire: 0 };

  if (everything) {
    revalidateTag(SITE_TAG, atOnce);
  } else {
    for (const path of paths) revalidateTag(pageTag(path), atOnce);
  }

  return NextResponse.json({
    cleared: everything ? "site" : paths,
  });
}
