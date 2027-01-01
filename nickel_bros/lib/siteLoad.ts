import { GLOBALS, defaultGlobal } from "@/lib/globals";
import { PageSectionData, blankSection } from "@/lib/sections";
import { Project, SitePage as SitePageDoc } from "@/lib/types";

/**
 * Reading the stored site.
 *
 * The page router and the not-found page both need the same two things —
 * a page by its path, and the header and footer that frame it — so they
 * ask for them here rather than each keeping its own copy.
 */

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

/**
 * How long a stored page may be served from memory before it is read
 * again.
 *
 * This is the safety net, not the mechanism: publishing a page clears
 * its tag at once, so the live site changes the moment an admin says
 * so. The window only matters when something writes to the database
 * without going through the editor.
 */
const PAGE_LIFE = 300;

/** Everything the site reads, for clearing the lot in one go. */
export const SITE_TAG = "site";

/** One page, by the address it answers on. */
export const pageTag = (path: string) => `page:${path}`;

/** Everything in the Industrial Portfolio, for clearing it in one go. */
export const PROJECTS_TAG = "projects";

/**
 * Ask the API for a list, and keep asking.
 *
 * The API sleeps when nobody has asked it anything for a while, and
 * takes most of a minute to wake. One try and a visitor who arrives
 * in that minute is told the page does not exist — the whole site
 * answers 404, home page included, which search engines are glad to
 * record. So it knocks more than once, and waits long enough for the
 * machine to get up.
 *
 * Only the first knock is allowed to be answered from the cache, and
 * only a happy answer is kept. The reason is the same sleeping
 * machine: an unhappy answer during the minute it takes to wake is
 * not news about the page, and a stored 404 would go on telling
 * every visitor the site does not exist long after it got up. So a
 * knock that goes unanswered — or is answered badly — is asked
 * again, off the cache, and nothing it says is written down.
 */
async function knock<T>(
  resource: string,
  params: URLSearchParams,
  tags: string[]
): Promise<T[]> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (attempt > 0) {
      await new Promise((wait) => setTimeout(wait, attempt * 2000));
    }

    try {
      const res = await fetch(`${API}${resource}?${params}`, {
        ...(attempt === 0
          ? { next: { revalidate: PAGE_LIFE, tags } }
          : { cache: "no-store" as const }),
        signal: AbortSignal.timeout(25_000),
      });
      if (!res.ok) continue;
      const body = await res.json();
      return Array.isArray(body?.data) ? body.data : [];
    } catch {
      /* No answer at all. Try again. */
    }
  }

  // Still nothing: an empty site, rather than a stack trace.
  return [];
}

export async function fetchPages(
  path: string,
  limit = 1
): Promise<SitePageDoc[]> {
  return knock<SitePageDoc>(
    "/pages",
    new URLSearchParams({ path, limit: String(limit) }),
    [SITE_TAG, pageTag(path)]
  );
}

/**
 * The one page design every project — or every home — is shown through.
 *
 * An item template has no address of its own: it is the layout, and
 * the record supplies the words, so it is found by what it is rather
 * than by where it is. Each half of the site has at most one, which is
 * also how the editor decides which collection a template belongs to.
 */
export async function fetchItemTemplate(
  surface: string
): Promise<SitePageDoc | null> {
  const found = await knock<SitePageDoc>(
    "/pages",
    new URLSearchParams({
      pageType: "item_template",
      surface,
      limit: "1",
    }),
    [SITE_TAG, `item-template:${surface}`]
  );
  return found[0] ?? null;
}

/**
 * The published Industrial Portfolio.
 *
 * Read here rather than in the browser so that a page built out of
 * projects arrives drawn. The client-side hook of the same name stays
 * for the editor, where the list changes while you are looking at it.
 */
export async function fetchProjects(): Promise<Project[]> {
  return knock<Project>(
    "/projects",
    new URLSearchParams({
      limit: "200",
      status: "published",
      sort: "-createdAt",
    }),
    [SITE_TAG, PROJECTS_TAG]
  );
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
