import { notFound } from "next/navigation";
import type { Metadata } from "next";

import SitePage from "@/components/site/SitePage";
import { GLOBALS, defaultGlobal } from "@/lib/globals";
import { surfaceOf } from "@/lib/siteLoad";
import { PageSectionData, blankSection } from "@/lib/sections";
import { SitePage as SitePageDoc } from "@/lib/types";

/**
 * The public website.
 *
 * Every page the editor builds is served from here: one route, matched on
 * the stored path, with the header and footer read from the globals. There
 * is no second set of templates to keep in step — what the editor draws in
 * its preview is literally the component this renders.
 */

export const dynamic = "force-dynamic";

const API =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

type Query = { path: string; limit?: number };

async function fetchPages(query: Query): Promise<SitePageDoc[]> {
  const params = new URLSearchParams({
    path: query.path,
    limit: String(query.limit ?? 1),
  });

  try {
    const res = await fetch(`${API}/pages?${params}`, { cache: "no-store" });
    if (!res.ok) return [];
    const body = await res.json();
    return Array.isArray(body?.data) ? body.data : [];
  } catch {
    // The API being down should render an empty site, not a stack trace.
    return [];
  }
}

/** The editor stores partial sections; give each one the shape the renderer expects. */
function normalise(page: SitePageDoc | null): PageSectionData[] {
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

const pathFrom = (slug?: string[]) =>
  slug?.length ? `/${slug.join("/")}` : "/";

async function load(path: string) {
  /* A header per side of the business, one footer. Nothing stored yet means
     the design's own defaults, which is what the editor shows too. */
  const [[page], globals] = await Promise.all([
    fetchPages({ path }),
    Promise.all(
      GLOBALS.map(async (kind) => {
        const [record] = await fetchPages({ path: kind.path });
        const [stored] = normalise(record ?? null);
        return [kind.id, stored ?? defaultGlobal(kind)] as const;
      })
    ),
  ]);

  return { page: page ?? null, globals: Object.fromEntries(globals) };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [page] = await fetchPages({ path: pathFrom(slug) });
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
      sections={normalise(page)}
      header={header}
      footer={globals.footer}
    />
  );
}
