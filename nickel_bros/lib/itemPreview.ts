"use client";

import { useEffect, useState } from "react";
import { api } from "./api";
import { House, Project, SitePage, text as localText } from "./types";

/**
 * Previewing an item template with a real record.
 *
 * An item template is one page design used by every project or every home,
 * so on its own it has nothing to show: empty headings and a grey box where
 * the cover photo goes. Picking a real record to draw it with is the only
 * way to find the title that wraps to three lines or the project with no
 * photos — which is the entire reason to look at a template at all.
 */

export type ItemKind = "project" | "house";

/** A record, flattened to what the template needs. */
export interface ItemRecord {
  _id: string;
  kind: ItemKind;
  title: string;
  raw: Project | House;
}

export const ITEM_SOURCE: Record<
  ItemKind,
  { label: string; href: string; noun: string }
> = {
  project: {
    label: "Industrial Portfolio",
    href: "/dashboard/industrial-portfolio",
    noun: "project",
  },
  house: {
    label: "Residential Listing",
    href: "/dashboard/residential-listing",
    noun: "home",
  },
};

/**
 * Which collection an item template belongs to.
 *
 * Read from the part of the site the page sits on. The two item templates
 * Nickel Bros has are the portfolio project page and the home details page,
 * and they are on different halves of the site — so this is the honest
 * answer rather than a field nobody would remember to set.
 */
export function itemKindFor(page: SitePage): ItemKind {
  return page.surface === "residential" ? "house" : "project";
}

/** Records to preview an item template with. */
export function useItemRecords(kind: ItemKind | null) {
  const [records, setRecords] = useState<ItemRecord[]>([]);

  useEffect(() => {
    if (!kind) return;
    let cancelled = false;

    api
      .list<Project | House>(kind === "project" ? "/projects" : "/houses", {
        limit: 50,
        sort: "-createdAt",
      })
      .then((result) => {
        if (cancelled) return;
        setRecords(
          (result.data ?? []).map((raw) => ({
            _id: raw._id,
            kind,
            title: localText(raw.title),
            raw,
          }))
        );
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [kind]);

  return records;
}

const count = (list: unknown[] | undefined, noun: string) =>
  list?.length ? `${list.length} ${noun}${list.length === 1 ? "" : "s"}` : "";

const money = (amount?: number, currency = "CAD") =>
  typeof amount === "number"
    ? `${new Intl.NumberFormat("en-CA", {
        style: "currency",
        currency,
        maximumFractionDigits: 0,
      }).format(amount)} ${currency}`
    : "";

/**
 * What the panel shows beside each linked field.
 *
 * Strings, not the values themselves: the panel's job here is to let the
 * admin recognise which record field feeds which slot, and "14 photos ·
 * cover first" does that where fourteen thumbnails would not.
 */
export function linkedValues(
  type: string,
  record?: ItemRecord
): Record<string, string> {
  if (!record) return {};

  if (record.kind === "project") {
    const p = record.raw as Project;
    const details = [
      p.client,
      p.location,
      p.durationText || (p.year ? String(p.year) : ""),
    ]
      .filter(Boolean)
      .join(" | ");

    switch (type) {
      case "project_hero":
        return {
          eyebrow: p.sector ?? "",
          heading: localText(p.title),
          detailsLine: details,
          backgroundImage:
            p.heroImage?.url?.split("/").pop() ??
            p.thumbnail?.url?.split("/").pop() ??
            "",
        };
      case "project_overview":
        return {
          heading: plain(localText(p.excerpt)),
          body: plain(localText(p.body)),
        };
      case "project_challenge":
        return {
          challenge: plain(localText(p.challenge)),
          solution: plain(localText(p.solution)),
        };
      case "project_stats":
        /* The portfolio form writes the pairs as custom fields; the
           stats array is the older shape, and a record may carry
           either one. */
        return {
          stats: count(p.customFields, "figure") || count(p.stats, "stat"),
        };
      case "project_gallery":
        return { photos: count(p.gallery, "photo") };
      default:
        return {};
    }
  }

  const h = record.raw as House;
  switch (type) {
    case "home_summary":
      return {
        photos: h.gallery?.length
          ? `${h.gallery.length} photos · cover first`
          : "",
        title: localText(h.title),
        price: money(h.price, h.currency),
        details: "Reference, sq ft, status, region, office, build year",
      };
    case "home_video":
      return { video: h.videoUrl ?? "" };
    case "home_about":
      return {
        body: plain(localText(h.description)),
        specs: h.specs ? Object.values(h.specs).filter(Boolean).join(" · ") : "",
      };
    case "home_location":
      return {
        location: [h.currentLocation?.city, h.currentLocation?.province]
          .filter(Boolean)
          .join(", "),
      };
    default:
      return {};
  }
}

const plain = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
