import { GLOBALS, defaultGlobal } from "@/lib/globals";
import { PageSectionData, blankSection } from "@/lib/sections";
import { SitePage as SitePageDoc } from "@/lib/types";

/**
 * Reading the stored site.
 *
 * The page router and the not-found page both need the same two things —
 * a page by its path, and the header and footer that frame it — so they
 * ask for them here rather than each keeping its own copy.
 */

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

export async function fetchPages(
  path: string,
  limit = 1
): Promise<SitePageDoc[]> {
  const params = new URLSearchParams({ path, limit: String(limit) });

  /*
   * The API sleeps when nobody has asked it anything for a while, and
   * takes most of a minute to wake. One try and a visitor who arrives
   * in that minute is told the page does not exist — the whole site
   * answers 404, home page included, which search engines are glad to
   * record. So it knocks more than once, and waits long enough for the
   * machine to get up.
   */
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (attempt > 0) {
      await new Promise((wait) => setTimeout(wait, attempt * 2000));
    }

    try {
      const res = await fetch(`${API}/pages?${params}`, {
        cache: "no-store",
        signal: AbortSignal.timeout(25_000),
      });
      /* An answer, even an unhappy one, means the API is awake: the
         page really is not there, and knocking again will not help. */
      if (!res.ok) return [];
      const body = await res.json();
      return Array.isArray(body?.data) ? body.data : [];
    } catch {
      /* No answer at all. Try again. */
    }
  }

  // Still nothing: an empty site, rather than a stack trace.
  return [];
}

/** The editor stores partial sections; give each the shape the renderer expects. */
export function normalise(page: SitePageDoc | null): PageSectionData[] {
  if (!page?.sections?.length) return [];

  return page.sections
    .map((section, index) => {
      if (!section?.type) return null;
      return {
        ...blankSection(section.type, section.order ?? index),
        ...section,
        key: section.key ?? `s${index}`,
        type: section.type,
        order: section.order ?? index,
        data: section.data ?? {},
      } as PageSectionData;
    })
    .filter((section): section is PageSectionData => section !== null)
    .sort((a, b) => a.order - b.order);
}

/**
 * A header per side of the business, and one footer.
 *
 * Nothing stored yet means the design's own defaults, which is what the
 * editor shows too — an admin opening the header for the first time sees
 * the site they already have rather than an empty form.
 */
export async function loadGlobals(): Promise<
  Record<string, PageSectionData>
> {
  const pairs = await Promise.all(
    GLOBALS.map(async (kind) => {
      const [record] = await fetchPages(kind.path);
      const [stored] = normalise(record ?? null);
      return [kind.id, stored ?? defaultGlobal(kind)] as const;
    })
  );

  return Object.fromEntries(pairs);
}

/**
 * Which side of the business an address belongs to.
 *
 * Only the Residential half lives under a prefix of its own; everything
 * else — the home page, the company pages, the industrial work — is read
 * by someone on the industrial side of the switch.
 */
export const surfaceOf = (path: string): "residential" | "industrial" =>
  path === "/residential" || path.startsWith("/residential/")
    ? "residential"
    : "industrial";
