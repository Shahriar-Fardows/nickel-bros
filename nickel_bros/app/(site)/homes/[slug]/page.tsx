import type { Metadata } from "next";
import { notFound } from "next/navigation";

import HomeBoard from "@/components/site/HomeBoard";
import SitePage from "@/components/site/SitePage";
import { House, text as localText } from "@/lib/types";
import { SITE_TAG, loadGlobals } from "@/lib/siteLoad";

/**
 * One home for sale.
 *
 * Every card on the listings board points here, as does every pin on
 * the map; until now they all pointed at nothing. The listing itself
 * is stored as a house rather than as a page, so this is a route that
 * reads one, framed by the stored header and footer like the rest of
 * the site.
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

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

async function loadHome(slug: string): Promise<House | null> {
  try {
    const res = await fetch(
      `${API}/houses?slug=${encodeURIComponent(slug)}&limit=1`,
      {
        /* Kept, and cleared by name when the listing is edited. A home
           that is not there is not kept: during the minute the API
           takes to wake, "no" is not an answer about the house. */
        next: { revalidate: 300, tags: [SITE_TAG, `home:${slug}`] },
      },
    );
    if (!res.ok) return null;
    const body = await res.json();
    return Array.isArray(body?.data) ? (body.data[0] ?? null) : null;
  } catch {
    /* The API being down is a page that is not there, not a stack trace. */
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const home = await loadHome((await params).slug);
  if (!home) return { title: "Page not found — Nickel Bros" };

  const title = localText(home.title) || "Home for sale";
  return {
    title: `${title} — Nickel Bros`,
    description: localText(home.excerpt) || undefined,
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const home = await loadHome((await params).slug);
  if (!home) notFound();

  const globals = await loadGlobals();

  return (
    <SitePage
      sections={[]}
      header={globals["header-residential"]}
      footer={globals.footer}
    >
      <HomeBoard home={home} />
    </SitePage>
  );
}
