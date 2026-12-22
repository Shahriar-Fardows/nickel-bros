"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { fileUrl } from "@/lib/api";
import { House, formatMoney, text as localText } from "@/lib/types";

/**
 * One home, as the design draws it.
 *
 * The same card stands in two places — the featured row on a page, and
 * the listings read as a grid rather than beside the map — so it lives
 * here rather than twice, where the two would drift apart.
 *
 * Its measurements come from the Figma file: the card is 442.667 wide
 * with a 442.667 × 400 photograph above 263 of writing, 24 in from
 * every edge, the parts 16 apart.
 */

/** The listings grid stands its cards on the design's cream. */
export const CARD_GROUND = "#f4f1e9";
const CARD_EDGE = "#92918c33";
const RULE = "#0000001f";
const INK = "#171813";
const TITLE_INK = "#171714";
const ACTION_INK = "#252723";
const AMBER = "#ffaf00";

/** The reference the business files a home under, if it carries one. */
export const reference = (home: House): string =>
  home.customFields?.find((field) => /^ref/i.test(field.label))?.value ?? "";

/** Where the home stands today, as the card says it. */
export const placeOf = (home: House): string =>
  [home.currentLocation?.city, home.currentLocation?.province]
    .filter(Boolean)
    .join(", ");

export default function HomeCard({
  home,
  href,
  badge,
  showRef = true,
  label = "View Home",
  ground = CARD_GROUND,
  picked,
  onPick,
}: {
  home: House;
  href: string;
  /** "New", "Fire Sale" — the amber tab over the photograph's top corner. */
  badge?: string;
  showRef?: boolean;
  label?: string;
  /** What the card stands on. The featured row wants white. */
  ground?: string;
  /** Given both, the card can be marked for the download basket. */
  picked?: boolean;
  onPick?: () => void;
}) {
  const photo = fileUrl(home.thumbnail?.thumbnailUrl || home.thumbnail?.url);
  const place = placeOf(home);
  const ref = reference(home);

  return (
    <Link
      href={href}
      className="group flex h-full flex-col overflow-hidden border"
      style={{ background: ground, borderColor: CARD_EDGE }}
    >
      <span className="relative block aspect-[442.667/400] w-full overflow-hidden">
        {photo ? (
          /* Filling the frame, as the file has it. Shown whole instead,
             a photograph wider than the frame leaves a band of card
             above and below it, and a row of cards then begins at a
             different height in each column. */
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={photo}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        ) : (
          <span className="block h-full w-full bg-slate-200" />
        )}

        {onPick && (
          /* The badge has the left corner, so the basket takes the
             right one. */
          <span
            role="checkbox"
            tabIndex={0}
            aria-checked={Boolean(picked)}
            aria-label={`Select ${localText(home.title)} to download`}
            onClick={(event) => {
              event.preventDefault();
              onPick();
            }}
            onKeyDown={(event) => {
              if (event.key !== " " && event.key !== "Enter") return;
              event.preventDefault();
              onPick();
            }}
            className={`absolute right-3 top-3 flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border transition-colors ${
              picked
                ? "border-transparent"
                : "border-white/80 bg-white/70 backdrop-blur-sm"
            }`}
            style={picked ? { background: AMBER } : undefined}
          >
            {picked && <Check className="h-4 w-4" strokeWidth={3} aria-hidden />}
          </span>
        )}

        {badge && (
          <span
            className="absolute left-0 top-[13px] flex h-[30px] items-center rounded-r-lg px-3 text-base font-medium capitalize text-[#121212]"
            style={{ background: AMBER }}
          >
            {badge}
          </span>
        )}
      </span>

      <span className="flex min-h-[263px] flex-1 flex-col gap-4 p-6">
        {showRef && ref && (
          <span
            className="block text-base leading-[22px]"
            style={{ color: INK }}
          >
            Ref# {ref}
          </span>
        )}

        <span
          className="block border-b pb-4"
          style={{ borderColor: RULE }}
        >
          <span
            className="block text-2xl font-semibold leading-[28px]"
            style={{ color: TITLE_INK }}
          >
            {localText(home.title)}
          </span>
        </span>

        <span
          className="flex flex-col gap-[10px] text-base"
          style={{ color: INK }}
        >
          {home.squareFeet > 0 && (
            <span className="block italic leading-[22px]">
              {home.squareFeet.toLocaleString("en-CA")} sq. ft.
            </span>
          )}

          <span className="flex flex-col gap-[7px]">
            {place && (
              <span className="block uppercase leading-[22px]">{place}</span>
            )}
            <span className="block font-bold leading-[22px]">
              {formatMoney(home.price, home.currency, true)}
            </span>
          </span>
        </span>

        {/* Pushed to the foot so cards in a row end on the same line
            however long their names run. */}
        <span className="mt-auto flex items-center gap-2 pt-0.5">
          <span
            className="text-base font-bold uppercase tracking-[3px]"
            style={{ color: ACTION_INK }}
          >
            {label}
          </span>
          <ArrowRight
            className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
            style={{ color: ACTION_INK }}
            aria-hidden
          />
        </span>
      </span>
    </Link>
  );
}

/** The grid the cards stand in: 20 apart across, 40 down, three to a row. */
export const HOME_GRID =
  "grid gap-x-5 gap-y-10 @2xl/page:grid-cols-2 @5xl/page:grid-cols-3";
