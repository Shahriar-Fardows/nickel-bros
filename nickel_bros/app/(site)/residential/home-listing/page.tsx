import type { Metadata } from "next";

import SitePage from "@/components/site/SitePage";
import { PageSectionData, blankSection } from "@/lib/sections";
import { loadGlobals } from "@/lib/siteLoad";

/**
 * The homes for sale.
 *
 * This one is a route rather than a stored page: it is a search over
 * the listings, and what the editor would hold is the handful of
 * settings below rather than any writing. The header and footer are
 * still the stored ones, so it is framed like every other page.
 */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Homes for sale — Nickel Bros",
  description:
    "Houses ready to be moved to your land: search by region, price and size.",
};

const make = (type: string, order: number, data: Record<string, unknown>) =>
  ({
    ...blankSection(type, order),
    key: `s${order}`,
    type,
    order,
    data,
  }) as PageSectionData;

export default async function HomeListing() {
  const globals = await loadGlobals();

  return (
    <SitePage
      header={globals["header-residential"]}
      footer={globals.footer}
      sections={[
        make("listings_search", 0, {
          filters: ["keyword", "region", "price", "bedrooms", "advanced"],
          sort: "newest",
          perPage: "10",
          showMap: true,
          showNew: true,
          showPdf: true,
          showBulkPrint: true,
          viewLabel: "View",
          bands: [
            { label: "Affordable", colour: "light", range: "Under $100k" },
            { label: "Moderate", colour: "amber", range: "$100k — $200k" },
            { label: "Highcost", colour: "ink", range: "Over $200k" },
          ],
        }),
        make("featured_homes", 1, {
          eyebrow: "FEATURED HOMES",
          heading: "Ready For Delivery To Your Land",
          which: "all",
          count: "6",
          showNew: true,
          showRef: true,
          buttonLabel: "VIEW HOME",
          background: "bone",
        }),
      ]}
    />
  );
}
