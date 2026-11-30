"use client";

import { useEffect, useState } from "react";
import { api } from "./api";
import { SitePage, text as localText } from "./types";

/**
 * Every page on the site, for the link pickers.
 *
 * A button that links to a page should offer the pages that exist rather than
 * ask an admin to remember a path and type it without a typo. The editor
 * already loads this list for its page switcher, so it seeds this cache on
 * the way past and the pickers cost no second request.
 */

let cache: SitePage[] | null = null;
let inflight: Promise<SitePage[]> | null = null;
const listeners = new Set<(pages: SitePage[]) => void>();

function publish(pages: SitePage[]) {
  cache = pages;
  listeners.forEach((notify) => notify(pages));
}

function load(): Promise<SitePage[]> {
  if (cache) return Promise.resolve(cache);
  if (!inflight) {
    inflight = api
      .list<SitePage>("/pages", { limit: 200, sort: "path" })
      .then(({ data }) => {
        publish(data ?? []);
        return cache!;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

/** Hand the cache a list the caller has already fetched. */
export function primeSitePages(pages: SitePage[]) {
  publish(pages);
}

export function useSitePages() {
  const [pages, setPages] = useState<SitePage[]>(cache ?? []);

  useEffect(() => {
    let live = true;
    listeners.add(setPages);
    load()
      .then((data) => live && setPages(data))
      .catch(() => undefined);
    return () => {
      live = false;
      listeners.delete(setPages);
    };
  }, []);

  /* The globals are pages in the database but not destinations on the site. */
  return pages.filter((page) => page.pageType !== "global");
}

/** The name an admin would recognise for a stored path. */
export function pageTitleFor(pages: SitePage[], href: string): string {
  const match = pages.find((page) => page.path === href);
  return match ? localText(match.title) : "";
}
