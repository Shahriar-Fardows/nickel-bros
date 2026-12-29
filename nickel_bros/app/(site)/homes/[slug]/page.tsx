import type { Metadata } from "next";
import { notFound } from "next/navigation";

import HomeBoard from "@/components/site/HomeBoard";
import SitePage from "@/components/site/SitePage";
import { House, text as localText } from "@/lib/types";
import { loadGlobals } from "@/lib/siteLoad";

/**
 * One home for sale.
 *
 * Every card on the listings board points here, as does every pin on
 * the map; until now they all pointed at nothing. The listing itself
 * is stored as a house rather than as a page, so this is a route that
 * reads one, framed by the stored header and footer like the rest of
 * the site.
 */

export const dynamic = "force-dynamic";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

async function loadHome(slug: string): Promise<House | null> {
  try {
    const res = await fetch(
      `${API}/houses?slug=${encodeURIComponent(slug)}&limit=1`,
      { cache: "no-store" },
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
