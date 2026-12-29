import { headers } from "next/headers";
import type { Metadata } from "next";

import NotFoundBoard from "@/components/site/NotFoundBoard";
import SitePage from "@/components/site/SitePage";
import { PATH_HEADER } from "@/lib/hosts";
import { loadGlobals, surfaceOf } from "@/lib/siteLoad";

/**
 * An address the site does not hold.
 *
 * It is framed like any other page — the same header and the same
 * footer — because a visitor who mistyped one letter should still be
 * standing in the website, with the way out in the usual place.
 *
 * Which header depends on where they were trying to go: somebody who
 * asked for a residential page gets the residential navigation, so the
 * switch in the corner still says which half of the business they are
 * in. The path comes from the middleware, since a not-found page is
 * rendered without parameters of its own.
 */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Page not found — Nickel Bros",
};

export default async function NotFound() {
  const path = (await headers()).get(PATH_HEADER) ?? "/";
  const side = surfaceOf(path);
  const globals = await loadGlobals();

  return (
    <SitePage
      sections={[]}
      header={
        side === "residential"
          ? globals["header-residential"]
          : globals["header-industrial"]
      }
      footer={globals.footer}
    >
      <NotFoundBoard side={side} />
    </SitePage>
  );
}
