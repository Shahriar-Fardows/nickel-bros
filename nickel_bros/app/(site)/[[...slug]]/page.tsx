import { notFound } from "next/navigation";
import type { Metadata } from "next";

import SitePage from "@/components/site/SitePage";
import type { PageSectionData } from "@/lib/sections";
import {
  fetchPages,
  fetchProjects,
  loadGlobals,
  normalise,
  surfaceOf,
} from "@/lib/siteLoad";

/**
 * The public website.
 *
 * Every page the editor builds is served from here: one route, matched on
 * the stored path, with the header and footer read from the globals. There
 * is no second set of templates to keep in step — what the editor draws in
 * its preview is literally the component this renders.
 */

/*
 * Drawn for each visitor, but read from the database only once.
 *
 * Those are two different things, and only the second one was slow.
 * Four reads stand behind every page — the page itself, a header for
 * each side of the business, and the footer — and they were being made
 * again for every visitor, against an API that sleeps and takes most
 * of a minute to wake. Drawing the page from what has already been
 * read costs a few milliseconds; asking across the network costs
 * whatever the network costs that day.
 *
 * The drawing cannot be kept as well as the reading: the proxy marks
 * every address on this site with the path it was asked for, so that a
 * page which turns out not to exist still knows which half of the
 * business the visitor thought they were in, and a page whose request
 * is read that way is a page that has to be drawn fresh. Keeping the
 * reading is where the minute was.
 */
export const dynamic = "force-dynamic";
export const fetchCache = "default-cache";

const pathFrom = (slug?: string[]) =>
  slug?.length ? `/${slug.join("/")}` : "/";

async function load(path: string) {
  /* A header per side of the business, one footer. Nothing stored yet
     means the design's own defaults, which is what the editor shows. */
  const [[page], globals] = await Promise.all([
    fetchPages(path),
    loadGlobals(),
  ]);

  return { page: page ?? null, globals };
}

/**
 * Hand the project grid its projects before the page is drawn.
 *
 * The grid lists what is in the Industrial Portfolio, and the browser
 * is the wrong place to go and find that out: the visitor would be
 * shown an empty page while the request is in flight, and a search
 * engine would be shown one for good. Only a page that actually holds
 * a grid pays for the read.
 */
async function withProjects(
  sections: PageSectionData[]
): Promise<PageSectionData[]> {
  if (!sections.some((section) => section.type === "project_grid")) {
    return sections;
  }

  const projects = await fetchProjects();

  return sections.map((section) =>
    section.type === "project_grid"
      ? { ...section, data: { ...section.data, items: projects } }
      : section
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [page] = await fetchPages(pathFrom(slug));
  const title = page?.title?.en;

  return {
    title: title ? `${title} — Nickel Bros` : "Nickel Bros",
    description: page?.seo?.metaDescription?.en || undefined,
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const path = pathFrom(slug);

  /* The globals live under /_globals and are not pages a visitor can open. */
  if (path.startsWith("/_globals")) notFound();

  const { page, globals } = await load(path);
  if (!page) notFound();

  const sections = await withProjects(normalise(page));

  /*
   * Which side of the business this page belongs to.
   *
   * The editor's own setting wins where it has been made; "main" is
   * what a page carries when nobody has chosen, and then the address
   * decides — everything under /residential is read by somebody on
   * that side of the switch. Without this the switch looks broken:
   * you press Residential, land on a residential page, and the header
   * above it is still the industrial one.
   */
  const side =
    page.surface === "residential" || page.surface === "industrial"
      ? page.surface
      : surfaceOf(path);

  const header =
    side === "residential"
      ? globals["header-residential"]
      : globals["header-industrial"];

  return (
    <SitePage
      sections={sections}
      header={header}
      footer={globals.footer}
      /* The stored surface, not the side worked out above: that one
         falls back to the industrial header for an address with no
         half of its own, which is right for the header and wrong for
         this — the universal home page is not an industrial page. */
      side={page.surface}
    />
  );
}
