"use client";

/**
 * The residential listings board: the search bar, the results, and the map.
 *
 * Everything here talks to /houses directly rather than being handed a list,
 * because the whole point of the board is that the visitor changes the query.
 * The search bar holds a draft; nothing is fetched until Search or Apply is
 * pressed, so a half-typed price never runs a query — the same contract the
 * drawing shows, where those two buttons are the only amber things in the row.
 *
 * Narrow and wide are one component with container queries: the editor draws
 * this inside a 390px frame on a 1440px screen, and a media query would lie
 * to it.
 */

import React from "react";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Download,
  LayoutGrid,
  MapPin as MapPinIcon,
  Printer,
  Ruler,
} from "lucide-react";
import { api, fileUrl, type ListMeta } from "@/lib/api";
import { House, formatMoney, text as localText } from "@/lib/types";
import type { MapPin } from "@/components/map/mapShared";
import HomeCard, { HOME_GRID } from "@/components/site/HomeCard";

const AMBER = "#ffaf00";
const INK = "#0f1115";

/*
 * Google Maps when a key is configured, OpenStreetMap when it is not —
 * the same choice the Map Points screen in the dashboard makes, so the
 * public map and the one the business places its pins on are never two
 * different maps.
 *
 * Both read `window` at import time, so neither may be rendered on the
 * server.
 */
const USE_GOOGLE = Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY);

const MapGround = () => <div className="h-full w-full bg-[#e8eef3]" />;

const HouseMap = USE_GOOGLE
  ? dynamic(() => import("@/components/map/GoogleHouseMap"), {
      ssr: false,
      loading: MapGround,
    })
  : dynamic(() => import("@/components/map/LeafletHouseMap"), {
      ssr: false,
      loading: MapGround,
    });

export interface ListingsBoardProps {
  /** Which controls the search bar carries, from the section's settings. */
  filters: string[];
  sort: string;
  perPage: number;
  showMap: boolean;
  bands: { label: string; colour: string; range: string }[];
  showNew: boolean;
  showPdf: boolean;
  showBulkPrint: boolean;
  viewLabel: string;
  /** Where a listing lives on the site; the slug is appended. */
  listingPath: string;
}

/** The query the board is currently showing — only ever replaced wholesale. */
interface Applied {
  keyword: string;
  region: string;
  price: string;
  bedrooms: string;
  style: string;
  baths: string;
  tag: string;
  newOnly: boolean;
  sort: string;
}

const EMPTY: Applied = {
  keyword: "",
  region: "",
  price: "",
  bedrooms: "",
  style: "",
  baths: "",
  tag: "",
  newOnly: false,
  sort: "newest",
};

/**
 * How a search-bar pill behaves as the row wraps: two to a line on a phone,
 * its own width once the row fits on one line.
 */
const PAIR =
  "min-w-0 grow basis-[calc(50%-7px)] @5xl/page:grow-0 @5xl/page:basis-auto";

const SORTS: Record<string, string> = {
  newest: "-createdAt",
  price_asc: "price",
  price_desc: "-price",
  beds: "-bedrooms",
};

const SORT_LABELS: [string, string][] = [
  ["newest", "Newest"],
  ["price_asc", "Price — low to high"],
  ["price_desc", "Price — high to low"],
  ["beds", "Most bedrooms"],
];

/** The price pill's bands, in the order the drawing lists them. */
const PRICE_BANDS: [string, string][] = [
  ["0-50000", "Under $50,000"],
  ["50000-100000", "$50,000 — $100,000"],
  ["100000-200000", "$100,000 — $200,000"],
  ["200000-", "Over $200,000"],
];

function pageNumbers(page: number, pages: number): (number | null)[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);

  const near = [page - 1, page, page + 1].filter((n) => n > 1 && n < pages);
  const shown = [1, ...near, pages];
  const out: (number | null)[] = [];

  shown.forEach((n, i) => {
    if (i > 0 && n - shown[i - 1] > 1) out.push(null);
    out.push(n);
  });

  return out;
}

const FOURTEEN_DAYS = 14 * 24 * 60 * 60 * 1000;

/**
 * Which of these listings count as new, read once when the answer lands.
 * "New" is a fact about the clock, and the clock may not be read while
 * rendering: a component that asks the time twice can draw two answers.
 */
const freshIds = (houses: House[]) => {
  const since = Date.now() - FOURTEEN_DAYS;
  return new Set(
    houses
      .filter((house) => new Date(house.createdAt ?? 0).getTime() > since)
      .map((house) => house._id)
  );
};

const where = (house: House) =>
  [house.currentLocation?.city, house.currentLocation?.province]
    .filter(Boolean)
    .join(", ");

/** Turn the applied query into what /houses expects. */
function toQuery(applied: Applied, perPage: number, page: number) {
  const query: Record<string, string | number> = {
    limit: perPage,
    page,
    sort: SORTS[applied.sort] ?? SORTS.newest,
  };
  if (applied.keyword) query.search = applied.keyword;
  if (applied.region) query.region = applied.region;
  if (applied.bedrooms) query["bedrooms[gte]"] = applied.bedrooms;
  if (applied.baths) query["bathrooms[gte]"] = applied.baths;
  if (applied.style) query.buildingType = applied.style;
  if (applied.tag) query["tags[in]"] = applied.tag;
  if (applied.price) {
    const [low, high] = applied.price.split("-");
    if (low) query["price[gte]"] = low;
    if (high) query["price[lte]"] = high;
  }
  if (applied.newOnly) {
    query["createdAt[gte]"] = new Date(Date.now() - FOURTEEN_DAYS).toISOString();
  }
  return query;
}

/* ------------------------------------------------------------------ */
/* Controls                                                            */
/* ------------------------------------------------------------------ */

/**
 * One pill of the search bar. A real <select> under an invisible skin: the
 * drawing's pill is a menu, and the platform's own menu is the one that
 * behaves on a phone.
 */
function PillSelect({
  value,
  onChange,
  placeholder,
  options,
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  options: [string, string][];
  className?: string;
}) {
  return (
    <span
      className={`relative inline-flex h-[46px] shrink-0 items-center rounded-full border border-[#121212]/50 bg-white @2xl/page:h-[52px] @5xl/page:h-14 ${PAIR} ${className}`}
    >
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={placeholder}
        className="h-full w-full cursor-pointer appearance-none bg-transparent pl-4 pr-11 text-sm text-slate-900 outline-none @2xl/page:pl-5 @2xl/page:text-base @5xl/page:text-base"
      >
        <option value="">{placeholder}</option>
        {options.map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-4 h-5 w-5 text-slate-700"
        aria-hidden
      />
    </span>
  );
}

/** A labelled menu inside the More Filters panel. */
function PanelSelect({
  label,
  value,
  onChange,
  placeholder,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  options: [string, string][];
}) {
  return (
    <div>
      <span className="block text-lg font-semibold leading-[26px] text-slate-900 @2xl/page:text-[20px] @2xl/page:leading-normal">
        {label}
      </span>
      <span className="relative mt-2 flex h-[54px] items-center rounded-full border border-slate-300 @2xl/page:mt-3.5 @2xl/page:h-[50px] @5xl/page:h-[41px]">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-label={label}
          className="h-full w-full cursor-pointer appearance-none bg-transparent pl-5 pr-11 text-base text-slate-900 outline-none"
        >
          <option value="">{placeholder}</option>
          {options.map(([key, text]) => (
            <option key={key} value={key}>
              {text}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-4 h-5 w-5 text-slate-500"
          aria-hidden
        />
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* One listing                                                         */
/* ------------------------------------------------------------------ */

function ListingRow({
  house,
  href,
  picked,
  onPick,
  fresh,
  showPdf,
  viewLabel,
}: {
  house: House;
  href: string;
  picked: boolean;
  onPick: () => void;
  fresh: boolean;
  showPdf: boolean;
  viewLabel: string;
}) {
  const photo = fileUrl(house.thumbnail?.thumbnailUrl || house.thumbnail?.url);
  const place = where(house);

  return (
    <div
      className={`mb-3 border-y border-[#92918c]/50 p-4 last:mb-0 @md/rows:mb-0 @md/rows:border-x-0 @md/rows:border-b @md/rows:border-t-0 @md/rows:border-[#92918c]/50 @md/rows:p-6 ${
        picked ? "bg-[#fdf8ec]" : "bg-[#ffaf00]/10 @md/rows:bg-white"
      }`}
    >
      <div className="@md/rows:flex @md/rows:items-center @md/rows:gap-4">
        <div className="relative h-[240px] overflow-hidden rounded-lg @md/rows:h-auto @md/rows:min-h-[146px] @md/rows:w-[170px] @md/rows:shrink-0 @md/rows:self-stretch">
          {photo ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={photo}
              alt=""
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <span className="block h-full w-full bg-slate-200" />
          )}

          <button
            type="button"
            role="checkbox"
            aria-checked={picked}
            aria-label={`Select ${localText(house.title)} to download`}
            onClick={onPick}
            className={`absolute left-2.5 top-2.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border transition-colors @md/rows:h-5 @md/rows:w-5 ${
              picked
                ? "border-transparent"
                : "border-white/80 bg-white/70 backdrop-blur-sm"
            }`}
            style={picked ? { background: AMBER } : undefined}
          >
            {picked && <Check className="h-4 w-4" strokeWidth={3} aria-hidden />}
          </button>

          {fresh && (
            <span
              className="absolute bottom-2.5 left-2.5 rounded-md px-3 py-1.5 text-[15px] font-semibold text-slate-900 @md/rows:bottom-0 @md/rows:left-0 @md/rows:flex @md/rows:h-[30px] @md/rows:items-center @md/rows:rounded-none @md/rows:rounded-bl-lg @md/rows:rounded-tr-lg @md/rows:py-0 @md/rows:text-base @md/rows:font-medium"
              style={{ background: AMBER }}
            >
              New
            </span>
          )}
        </div>

        <div className="mt-4 min-w-0 flex-1 @md/rows:mt-0">
          <h3
            title={localText(house.title)}
            className="line-clamp-2 text-lg font-bold leading-[26px] text-slate-900 @md/rows:text-[20px] @md/rows:font-semibold @md/rows:leading-7"
          >
            {localText(house.title)}
          </h3>
          <p className="mt-2 text-base leading-6 text-slate-800 @md/rows:mt-1 @md/rows:text-base @md/rows:leading-[22px]">
            {formatMoney(house.price, house.currency)}
          </p>

          {place && (
            <p className="mt-2 flex items-start gap-2 text-sm leading-5 text-slate-600 @md/rows:mt-1 @md/rows:text-xs @md/rows:leading-[22px] @md/rows:opacity-70">
              <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {place}
            </p>
          )}
          {house.squareFeet > 0 && (
            <p className="mt-2 flex items-center gap-2 text-sm leading-5 text-slate-600 @md/rows:mt-0 @md/rows:text-xs @md/rows:leading-[22px] @md/rows:opacity-70">
              <Ruler className="h-4 w-4 shrink-0" aria-hidden />
              {house.squareFeet.toLocaleString("en-CA")} sq. ft.
            </p>
          )}

          {/* The phone sets the two actions side by side; the measure stacks
              them, because there the card is only 266 wide beside its photo. */}
          <div className="mt-4 flex items-center gap-4 @md/rows:mt-2 @md/rows:h-[31px] @md/rows:flex-row-reverse @md/rows:gap-1">
            <a
              href={href}
              className="flex h-11 flex-1 items-center justify-center rounded-full text-base font-semibold text-slate-900 @md/rows:h-full @md/rows:font-medium"
              style={{ background: AMBER }}
            >
              {viewLabel}
            </a>

            {showPdf && (
              <a
                href={`${href}?download=1`}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-slate-800 text-base font-medium text-slate-900 @md/rows:h-full @md/rows:border-[#121212]/50 @md/rows:font-medium"
              >
                <Download className="h-4 w-4 @md/rows:order-first" aria-hidden />
                <span className="@md/rows:hidden">Download</span>
                <span className="hidden @md/rows:inline">PDF</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The board                                                           */
/* ------------------------------------------------------------------ */

export default function ListingsBoard({
  filters,
  sort,
  perPage,
  showMap,
  bands,
  showNew,
  showPdf,
  showBulkPrint,
  viewLabel,
  listingPath,
}: ListingsBoardProps) {
  const has = (key: string) => filters.includes(key);

  const [draft, setDraft] = React.useState<Applied>({ ...EMPTY, sort });
  const [applied, setApplied] = React.useState<Applied>({ ...EMPTY, sort });
  const [page, setPage] = React.useState(1);
  const [panel, setPanel] = React.useState(false);

  /*
   * The answer carries the query it answers. Deriving "still loading" from
   * that comparison is what keeps the fetch effect free of a synchronous
   * setState, which would cost a second render of the whole board on every
   * keystroke-free search.
   */
  /**
   * Beside the map, or on their own.
   *
   * Beside the map the column is narrow and holds three homes, which is
   * what the map is sized to stand next to. Switched over, the map goes
   * and the same homes spread across the full measure, three to a row.
   */
  const [view, setView] = React.useState<"map" | "list">("map");

  /*
   * Switching views.
   *
   * The knob slides across the switch under the reader's own finger,
   * which says which side was chosen before anything else moves. The
   * listings then leave the way the knob went and the other view comes
   * in behind them, so the change has a direction rather than being a
   * cut.
   *
   * The switch itself does not fly between its two homes. It sits on
   * the map in one view and on the heading line in the other, and the
   * swap happens while both views are out of sight.
   */
  const [going, setGoing] = React.useState<"map" | "list" | null>(null);

  /** Which side the knob is on — where it is going, if it is going. */
  const knobOn = going ?? view;

  const pill = React.useRef<HTMLDivElement | null>(null);
  const column = React.useRef<HTMLDivElement | null>(null);
  const mapColumn = React.useRef<HTMLDivElement | null>(null);
  const arriving = React.useRef<"map" | "list" | null>(null);
  /*
   * The leaving animation holds its last frame, or the columns would
   * flash back at full strength for the moment between it ending and
   * the swap. Held means held, though: the columns keep the same nodes
   * across the swap, so it has to be called off by hand once the new
   * view is in, or the listings stay invisible.
   */
  const leaving = React.useRef<Animation[]>([]);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
  /*
   * The knob has the thread to itself; the swap that follows does not.
   * Tearing the map down and drawing the cards blocks painting for a
   * few hundred milliseconds, so the knob is given its full travel
   * before any of that starts — otherwise it slides behind a frozen
   * screen and the reader sees it jump.
   */
  const LEAVE = 260;
  const ARRIVE = 300;

  const hushed = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  React.useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const changeView = (which: "map" | "list") => {
    if (which === view || going) return;

    const land = () => {
      timer.current = null;
      setPage(1);
      setGoing(null);
      setView(which);
    };

    if (hushed()) {
      land();
      return;
    }

    /* List sits to the right of Map on the switch, so going to it sends
       the page leftward and brings the new view in from the right. */
    const away = which === "list" ? -24 : 24;
    arriving.current = which;
    setGoing(which);

    leaving.current = [column.current, mapColumn.current]
      .map((held) =>
        held?.animate(
          [
            { opacity: 1, transform: "none" },
            { opacity: 0, transform: `translateX(${away}px)` },
          ],
          { duration: LEAVE, easing: "ease-in", fill: "forwards" }
        )
      )
      .filter((run): run is Animation => Boolean(run));

    timer.current = setTimeout(land, LEAVE);
  };

  React.useLayoutEffect(() => {
    for (const run of leaving.current) run.cancel();
    leaving.current = [];

    const came = arriving.current;
    arriving.current = null;
    if (!came || hushed()) return;

    const from = came === "list" ? 24 : -24;

    for (const held of [column.current, mapColumn.current]) {
      held?.animate(
        [
          { opacity: 0, transform: `translateX(${from}px)` },
          { opacity: 1, transform: "none" },
        ],
        { duration: ARRIVE, easing: EASE }
      );
    }

    /* The switch has just been rebuilt in its other home. Fading it up
       covers the move without throwing it across the page. */
    pill.current?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: LEAVE,
      easing: "ease-out",
    });
  }, [view]);
  const beside = showMap && view === "map";

  /* Three beside the map, always: the map is built to match that column,
     so a fourth card would leave it short. Read as a grid the page
     grows instead, so nothing is behind a page number. */
  const [extra, setExtra] = React.useState(0);
  const pageSize = beside ? 3 : perPage + extra;

  const asked = JSON.stringify([applied, pageSize, page]);
  const [answer, setAnswer] = React.useState<{
    for: string;
    houses: House[];
    meta: ListMeta | null;
    fresh: Set<string>;
    failed: boolean;
  }>({ for: "", houses: [], meta: null, fresh: new Set(), failed: false });

  const busy = answer.for !== asked;
  const houses = answer.houses;
  const meta = answer.meta;
  const failed = answer.failed;

  const [regions, setRegions] = React.useState<string[]>([]);
  const [styles, setStyles] = React.useState<string[]>([]);
  const [pins, setPins] = React.useState<MapPin[]>([]);
  const [selectedPin, setSelectedPin] = React.useState<string | null>(null);

  const [picked, setPicked] = React.useState<Set<string>>(() => new Set());


  const set = (patch: Partial<Applied>) =>
    setDraft((was) => ({ ...was, ...patch }));

  /* The facets and the pins are the same whatever the query, so once each. */
  React.useEffect(() => {
    let live = true;

    api
      .get<{ regions: string[]; buildingTypes: string[] }>("/houses/filters")
      .then((data) => {
        if (!live) return;
        setRegions(data.regions ?? []);
        setStyles(data.buildingTypes ?? []);
      })
      .catch(() => undefined);

    api
      .get<(MapPin & { _id: string })[]>("/houses/map")
      .then((data) => {
        if (!live) return;
        setPins(
          (data ?? []).map((pin) => ({ ...pin, id: pin._id ?? pin.id }))
        );
      })
      .catch(() => undefined);

    return () => {
      live = false;
    };
  }, []);

  /* The results. Aborted on change, so a slow query cannot land last. */
  React.useEffect(() => {
    const controller = new AbortController();

    api
      .list<House>("/houses", toQuery(applied, pageSize, page), controller.signal)
      .then((reply) => {
        const list = reply.data ?? [];
        setAnswer({
          for: asked,
          houses: list,
          meta: reply.meta ?? null,
          fresh: freshIds(list),
          failed: false,
        });
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setAnswer({
          for: asked,
          houses: [],
          meta: null,
          fresh: new Set(),
          failed: true,
        });
      });

    return () => controller.abort();
  }, [applied, pageSize, page, asked]);

  const search = () => {
    setPage(1);
    setApplied(draft);
    setPanel(false);
  };

  const togglePick = (id: string) =>
    setPicked((was) => {
      const next = new Set(was);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const total = meta?.total ?? houses.length;
  const pages = meta?.totalPages ?? 1;
  const chosen = [...picked];

  const amber = {
    background: AMBER,
  } as React.CSSProperties;

  /* ----------------------------- search bar ---------------------------- */
  const bar = (
    <div className="relative bg-white px-4 py-6 nb-measure @5xl/page:border-b @5xl/page:border-[#0000001f] @5xl/page:px-20">
      <div className="flex flex-wrap items-center gap-3 @5xl/page:flex-nowrap @5xl/page:gap-4">
        {has("keyword") && (
          <label className="flex h-[46px] w-full min-w-0 items-center rounded-full border border-[#121212]/50 px-4 @2xl/page:h-[52px] @2xl/page:px-5 @5xl/page:h-14 @5xl/page:flex-1">
            <span className="sr-only">Search listings</span>
            <input
              value={draft.keyword}
              onChange={(event) => set({ keyword: event.target.value })}
              onKeyDown={(event) => event.key === "Enter" && search()}
              placeholder="Type keyword"
              className="w-full bg-transparent text-xs text-slate-900 outline-none placeholder:text-[#121212]/40 @2xl/page:text-base @5xl/page:text-base"
            />
          </label>
        )}

        {has("region") && regions.length > 0 && (
          <PillSelect
            value={draft.region}
            onChange={(region) => set({ region })}
            placeholder="Region"
            options={regions.map((name) => [name, name])}
            className="@max-2xl/page:hidden @5xl/page:w-[129px]"
          />
        )}

        {has("price") && (
          <PillSelect
            value={draft.price}
            onChange={(price) => set({ price })}
            placeholder="Price"
            options={PRICE_BANDS}
            className="@max-2xl/page:hidden @5xl/page:w-[115px]"
          />
        )}

        {has("bedrooms") && (
          <PillSelect
            value={draft.bedrooms}
            onChange={(bedrooms) => set({ bedrooms })}
            placeholder="Bedrooms"
            options={["1", "2", "3", "4", "5"].map((n) => [
              n,
              `${n}+ bedrooms`,
            ])}
            className="@max-2xl/page:hidden @5xl/page:w-[154px]"
          />
        )}

        {(has("advanced") || has("region") || has("price") || has("bedrooms")) && (
          <button
            type="button"
            aria-expanded={panel}
            onClick={() => setPanel((was) => !was)}
            className="flex h-[46px] w-full items-center gap-2 rounded-full border border-[#121212]/50 px-4 text-left text-sm text-[#121212] @2xl/page:hidden"
          >
            <span className="flex-1">Set Filters</span>
            <ChevronDown
              className={`h-[18px] w-[18px] transition-transform duration-300 ${
                panel ? "-rotate-180" : ""
              }`}
              aria-hidden
            />
          </button>
        )}

        {has("advanced") && (
          <button
            type="button"
            aria-expanded={panel}
            onClick={() => setPanel((was) => !was)}
            data-flow
            className={`hidden h-[52px] @2xl/page:inline-flex shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-full px-6 text-base font-medium text-white @5xl/page:h-14 @5xl/page:justify-start @5xl/page:text-base ${PAIR}`}
            style={
              {
                background: INK,
                "--nb-flood": AMBER,
                "--nb-flood-ink": INK,
              } as React.CSSProperties
            }
          >
            Advanced Filter
            <ChevronDown
              className={`h-5 w-5 transition-transform duration-300 ${
                panel ? "-rotate-180" : ""
              }`}
              aria-hidden
            />
          </button>
        )}

        <button
          type="button"
          onClick={search}
          data-flow
          className="inline-flex h-[52px] w-full shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-full px-7 text-base font-medium text-slate-900 @5xl/page:h-14 @5xl/page:w-auto @5xl/page:text-base"
          style={
            {
              ...amber,
              "--nb-flood": INK,
              "--nb-flood-ink": "#ffffff",
            } as React.CSSProperties
          }
        >
          Search
          <ArrowRight className="h-5 w-5" aria-hidden />
        </button>
      </div>

      {panel && (
        <div
          className="absolute left-4 right-4 top-full z-30 -mt-1 bg-white px-4 py-6 shadow-[0_18px_40px_rgba(15,17,21,0.18)] @5xl/page:left-auto @5xl/page:right-[150px] @5xl/page:w-[344px] @5xl/page:px-[22px] @5xl/page:py-7"
          /* Anchored to the bar rather than the pill: at the measure the
             drawing hangs it under More Filters, and on a phone the row
             has wrapped, so under the whole bar is the only honest place. */
        >
          <div className="space-y-5 @2xl/page:space-y-6">
            {has("region") && regions.length > 0 && (
              <div className="@2xl/page:hidden">
                <PanelSelect
                  label="Region"
                  value={draft.region}
                  onChange={(region) => set({ region })}
                  placeholder="Any"
                  options={regions.map((name) => [name, name])}
                />
              </div>
            )}
            {has("price") && (
              <div className="@2xl/page:hidden">
                <PanelSelect
                  label="Price"
                  value={draft.price}
                  onChange={(price) => set({ price })}
                  placeholder="Any"
                  options={PRICE_BANDS}
                />
              </div>
            )}
            {has("bedrooms") && (
              <div className="@2xl/page:hidden">
                <PanelSelect
                  label="Bedrooms"
                  value={draft.bedrooms}
                  onChange={(bedrooms) => set({ bedrooms })}
                  placeholder="Any"
                  options={["1", "2", "3", "4", "5"].map((n) => [
                    n,
                    `${n}+ bedrooms`,
                  ])}
                />
              </div>
            )}
            <PanelSelect
              label="Home Style"
              value={draft.style}
              onChange={(style) => set({ style })}
              placeholder="Any"
              options={styles.map((name) => [
                name,
                name.charAt(0).toUpperCase() + name.slice(1),
              ])}
            />
            <PanelSelect
              label="Baths"
              value={draft.baths}
              onChange={(baths) => set({ baths })}
              placeholder="Any"
              options={["1", "2", "3", "4"].map((n) => [n, `${n}+`])}
            />
            <PanelSelect
              label="Move Tags"
              value={draft.tag}
              onChange={(tag) => set({ tag })}
              placeholder="City Approved"
              options={[
                ["city-approved", "City Approved"],
                ["ready-to-move", "Ready To Move"],
                ["heritage", "Heritage"],
              ]}
            />

            <div className="flex items-center justify-between">
              <span className="text-lg font-semibold leading-[26px] text-slate-900 @2xl/page:text-[20px] @2xl/page:leading-normal">
                New Listings Only
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={draft.newOnly}
                onClick={() => set({ newOnly: !draft.newOnly })}
                className={`relative h-11 w-[76px] shrink-0 cursor-pointer rounded-full transition-colors @2xl/page:h-8 @2xl/page:w-[74px] ${
                  draft.newOnly ? "bg-[#ffe3a0]" : "bg-slate-200"
                }`}
              >
                {/* The knob travels rather than being redrawn 40 further
                    along, and travels the way everything else on the page
                    that moves does. */}
                <span
                  className={`absolute left-1.5 top-1.5 h-8 w-8 rounded-full motion-reduce:transition-none @2xl/page:left-1 @2xl/page:top-1 @2xl/page:h-6 @2xl/page:w-6 ${
                    draft.newOnly
                      ? "translate-x-[30px] @2xl/page:translate-x-[40px]"
                      : ""
                  }`}
                  style={{
                    background: draft.newOnly ? AMBER : "#ffffff",
                    transition:
                      "translate 260ms cubic-bezier(0.22, 1, 0.36, 1), background-color 260ms ease",
                  }}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={search}
              className="inline-flex h-[52px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-full text-[17px] font-medium text-slate-900"
              style={amber}
            >
              Apply
              <ArrowRight className="h-5 w-5" aria-hidden />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  /* The switch that stands on the map. */
  const viewSwitch = showMap && (
    <div
      ref={pill}
      className="relative inline-flex h-[42px] w-[180px] items-center rounded-full border border-slate-300 bg-white p-1 shadow-[0_2px_10px_rgba(15,17,21,0.12)]"
    >
      {/*
        The knob is one thing that moves, not a colour that jumps from
        one label to the other.

        The two sides share the width equally, so the knob is simply
        half of it and travels its own width. That takes no measuring,
        which matters: the switch is not on the page until the
        section's settings say whether it carries a map at all, and
        anything read before then reads nothing.
      */}
      <span
        aria-hidden
        className="absolute bottom-1 left-1 top-1 w-[calc(50%-4px)] rounded-full transition-transform duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        style={{
          background: AMBER,
          transform: knobOn === "list" ? "translateX(100%)" : "none",
        }}
      />

      {(["map", "list"] as const).map((which) => {
        const on = knobOn === which;
        return (
          <button
            key={which}
            type="button"
            aria-pressed={view === which}
            onClick={() => changeView(which)}
            className={`relative inline-flex h-full flex-1 basis-0 cursor-pointer items-center justify-center gap-2 rounded-full text-[15px] font-semibold transition-colors ${
              on ? "text-slate-900" : "text-slate-500 hover:text-slate-900"
            }`}
          >
            {which === "map" ? (
              <MapPinIcon className="h-4 w-4" aria-hidden />
            ) : (
              <LayoutGrid className="h-4 w-4" aria-hidden />
            )}
            {which === "map" ? "Map" : "List"}
          </button>
        );
      })}
    </div>
  );

  /* ------------------------------ results ------------------------------ */
  const heading = (
    <div className="flex flex-col gap-5 @5xl/page:flex-row @5xl/page:items-start @5xl/page:justify-between">
      <div className="min-w-0">
        <h2 className="text-lg font-semibold leading-[26px] text-slate-900 @2xl/page:text-[22px] @2xl/page:leading-normal @5xl/page:text-2xl @5xl/page:font-medium @5xl/page:tracking-[-1px]">
          Results: {total} {total === 1 ? "Listing" : "Listings"}
        </h2>

        <div className="mt-4 flex items-center gap-4 @5xl/page:mt-5">
          <span className="shrink-0 text-lg font-semibold leading-[26px] text-slate-900 @2xl/page:text-[22px] @2xl/page:leading-normal @5xl/page:text-xl">
            Sort By:
          </span>
          <span className="relative flex h-[54px] flex-1 items-center rounded-full border border-[#121212]/50 @2xl/page:h-14">
            <select
              value={applied.sort}
              aria-label="Sort listings"
              onChange={(event) => {
                setPage(1);
                setDraft((was) => ({ ...was, sort: event.target.value }));
                setApplied((was) => ({ ...was, sort: event.target.value }));
              }}
              className="h-full w-full cursor-pointer appearance-none bg-transparent pl-5 pr-11 text-base text-slate-900 outline-none"
            >
              {SORT_LABELS.map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-4 h-5 w-5 text-slate-700"
              aria-hidden
            />
          </span>
        </div>
      </div>

      {!beside && viewSwitch}
    </div>
  );

  /*
   * The listings read their own column, not the page. A row turns
   * from a stack into a photograph beside its words once the column
   * can hold both: 266 of picture, a gap, and enough left for an
   * address. Below that it stays a stack, which is why asking the
   * page was wrong — beside the map the column is a third of it.
   */
  const results = (
    <div className="@container/rows">
      <div
        className={
          beside
            ? "overflow-hidden @2xl/page:rounded-lg @2xl/page:border @2xl/page:border-slate-200 @5xl/page:rounded-none @5xl/page:border-0"
            : HOME_GRID
        }
      >
        {failed ? (
          <p className="bg-white px-5 py-10 text-center text-base text-slate-500">
            The listings could not be loaded. Please try again.
          </p>
        ) : busy && houses.length === 0 ? (
          <div className="bg-white">
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                className="flex animate-pulse gap-5 border-b border-slate-200 p-5 last:border-b-0"
              >
                <span className="h-[200px] w-[266px] shrink-0 rounded-lg bg-slate-200" />
                <span className="flex-1 space-y-3 py-2">
                  <span className="block h-5 w-2/3 rounded bg-slate-200" />
                  <span className="block h-4 w-1/3 rounded bg-slate-200" />
                </span>
              </div>
            ))}
          </div>
        ) : houses.length === 0 ? (
          <p className="bg-white px-5 py-10 text-center text-base text-slate-500">
            No homes match this search yet. Widen it and try again.
          </p>
        ) : (
          houses.map((house) =>
            beside ? (
              <ListingRow
                key={house._id}
                house={house}
                href={`${listingPath}/${house.slug}`}
                picked={picked.has(house._id)}
                onPick={() => togglePick(house._id)}
                fresh={showNew && answer.fresh.has(house._id)}
                showPdf={showPdf}
                viewLabel={viewLabel}
              />
            ) : (
              <HomeCard
                key={house._id}
                home={house}
                href={`${listingPath}/${house.slug}`}
                badge={
                  showNew && answer.fresh.has(house._id) ? "New" : undefined
                }
                picked={picked.has(house._id)}
                onPick={showPdf ? () => togglePick(house._id) : undefined}
              />
            )
          )
        )}
      </div>

      {beside && pages > 1 && (
        <nav
          aria-label="Listing pages"
          className="mt-7 flex flex-wrap items-center justify-center gap-2"
        >
          <button
            type="button"
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => setPage((was) => Math.max(1, was - 1))}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-slate-300 text-slate-900 transition-colors hover:border-slate-900 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-slate-300"
          >
            <ChevronDown className="h-4 w-4 rotate-90" aria-hidden />
          </button>

          {pageNumbers(page, pages).map((entry, index) =>
            entry === null ? (
              <span
                key={`gap-${index}`}
                aria-hidden
                className="px-1 text-slate-400"
              >
                …
              </span>
            ) : (
              <button
                key={entry}
                type="button"
                aria-current={entry === page ? "page" : undefined}
                onClick={() => setPage(entry)}
                className={`inline-flex h-10 min-w-10 cursor-pointer items-center justify-center rounded-full px-3 text-base font-medium transition-colors ${
                  entry === page
                    ? "text-white"
                    : "border border-slate-300 text-slate-900 hover:border-slate-900"
                }`}
                style={entry === page ? { background: INK } : undefined}
              >
                {entry}
              </button>
            ),
          )}

          <button
            type="button"
            aria-label="Next page"
            disabled={page >= pages}
            onClick={() => setPage((was) => Math.min(pages, was + 1))}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-slate-300 text-slate-900 transition-colors hover:border-slate-900 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-slate-300"
          >
            <ChevronDown className="h-4 w-4 -rotate-90" aria-hidden />
          </button>
        </nav>
      )}

      {!beside && houses.length < total && (
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => setExtra((was) => was + perPage)}
            className="inline-flex h-[56px] w-[220px] cursor-pointer items-center justify-center rounded-full text-[17px] font-semibold text-slate-900"
            style={amber}
          >
            Load More Moves
          </button>
        </div>
      )}

      {showBulkPrint && houses.length > 0 && (
        <div className="mt-6 border-t border-[#92918c] pt-6 @5xl/page:mt-0 @5xl/page:p-6">
          <a
            href={`${listingPath}?download=${(chosen.length
              ? chosen
              : houses.map((house) => house._id)
            ).join(",")}`}
            className="flex h-14 w-full items-center justify-center gap-4 rounded-full text-base font-medium text-[#121212]"
            style={amber}
          >
            <Printer className="h-6 w-6" aria-hidden />
            {chosen.length
              ? `Bulk Print Listing (${chosen.length})`
              : "Bulk Print Listing"}
          </a>
        </div>
      )}
    </div>
  );

  /* -------------------------------- map -------------------------------- */
  const legend = bands.length > 0 && (
    <div className="mt-4 grid grid-cols-3 gap-2 @5xl/page:absolute @5xl/page:left-6 @5xl/page:right-[210px] @5xl/page:top-6 @5xl/page:z-[500] @5xl/page:mt-0 @5xl/page:flex @5xl/page:flex-wrap @5xl/page:gap-2.5">
      {bands.map((band, index) => (
        <span
          key={index}
          title={band.range}
          className="inline-flex h-[30px] items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-3 text-[15px] text-slate-800 @5xl/page:h-10 @5xl/page:border-black/20 @5xl/page:bg-white/70 @5xl/page:px-4 @5xl/page:text-base @5xl/page:backdrop-blur-[2.5px]"
        >
          <span
            className={`h-3 w-3 shrink-0 rounded-full ${
              band.colour === "light" ? "border border-slate-400" : ""
            }`}
            style={{
              background:
                band.colour === "amber"
                  ? AMBER
                  : band.colour === "ink"
                    ? "#171813"
                    : "#ffffff",
            }}
          />
          {band.label}
        </span>
      ))}
    </div>
  );

  const map = showMap && (
    <div className="relative isolate flex min-h-0 flex-1 flex-col">
      {/* On a phone the map is a band of its own height; beside the
          listings it takes whatever height they do. */}
      <div className="nb-site-map h-[404px] overflow-hidden rounded-lg @5xl/page:h-auto @5xl/page:min-h-0 @5xl/page:flex-1 @5xl/page:rounded-none">
        {pins.length === 0 ? (
          /* Not every listing has been put on the map yet, and a map of
             the whole world with nothing on it reads as broken rather
             than as empty. It says which it is instead. */
          <div className="flex h-full flex-col items-center justify-center gap-2 bg-[#f2efe9] px-8 text-center">
            <p className="text-[17px] font-medium text-[#171813]">
              No homes on the map yet
            </p>
            <p className="max-w-[34ch] text-sm text-[#4c4940]">
              These homes are listed by region. Once an address is on a
              listing it appears here.
            </p>
          </div>
        ) : (
        <HouseMap
          plain
          pins={pins}
          selectedId={selectedPin}
          placing={false}
          onSelect={setSelectedPin}
          onPlace={() => undefined}
          onMove={() => undefined}
          hrefFor={(house) => `${listingPath}/${house.slug}`}
        />
        )}
      </div>
      {pins.length > 0 && legend}

      {/* The far corner of the map, opposite the price key. */}
      <div className="absolute right-4 top-4 z-[500] @5xl/page:right-6 @5xl/page:top-7">
        {viewSwitch}
      </div>
    </div>
  );

  return (
    /* The switch travels across the section on its way between the
       map and the heading line, and on a narrow page part of that
       journey lies outside it. Clipped sideways only, so the More
       Filters panel can still hang below the bar. */
    <section data-nb="listings" className="overflow-x-clip bg-white">
      {bar}

      {/*
        Beside the map the count and the sort belong to the column of
        listings they describe, and the map rises to meet them rather
        than starting level with the first card. Read as a grid there
        is no second column for them to belong to, so they take the
        full measure.
      */}
      {!beside && (
        <div className="nb-measure px-4 pb-6 pt-6 @5xl/page:px-10">{heading}</div>
      )}

      <div
        className={`nb-measure @5xl/page:px-10 ${
          beside
            ? "@5xl/page:grid @5xl/page:grid-cols-[474px_minmax(0,1fr)] @5xl/page:items-stretch @5xl/page:gap-x-4"
            : ""
        }`}
      >
        <div
          ref={column}
          className={`px-4 pb-10 @5xl/page:px-0 @5xl/page:pb-20 ${
            beside ? "pt-6 @5xl/page:pt-4" : ""
          }`}
        >
          {beside && (
            <div className="pb-6 @5xl/page:border-b @5xl/page:border-[#92918c]/50 @5xl/page:p-6">
              {heading}
            </div>
          )}
          {results}
        </div>
        {beside && map && (
          <div
            ref={mapColumn}
            className="flex flex-col px-4 pb-10 pt-6 @5xl/page:px-0 @5xl/page:pb-20 @5xl/page:pt-4"
          >
            {map}
          </div>
        )}
      </div>
    </section>
  );
}
