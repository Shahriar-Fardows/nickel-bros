"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import SectionRenderer from "@/components/site/SectionRenderer";
import { useCollection } from "@/lib/useCollection";
import { GLOBALS, GlobalKind, defaultGlobal } from "@/lib/globals";
import {
  FieldDef,
  SECTION_LIBRARY,
  SectionDef,
  sampleSection,
  sectionDef,
} from "@/lib/sections";
import { SitePage, text as localText } from "@/lib/types";

/**
 * The section library.
 *
 * Every section type the site is built from, in one place. It is drawn from
 * the same `SECTION_LIBRARY` the editor and the "Add section" dialog read,
 * and each tile is the real section rendered small — so a layout change
 * shows up here the same day it ships, which a screenshot board cannot do.
 *
 * "Used on" is counted from the live pages rather than written down. A
 * section nobody uses is worth knowing about, and a list kept by hand would
 * be wrong within a month.
 */

/** Width the tiles render at before being scaled down to fit. */
const STAGE = 1200;

/** Height of a tile. Taller sections are cropped, shorter ones centred. */
const TILE = 150;

type Tag = { label: string; className: string };

/** One card: a section type, named and placed as this screen shows it. */
type Item = {
  key: string;
  def: SectionDef;
  title: string;
  /** Null where the band heading already says what these all are. */
  tag: Tag | null;
  /** Content to draw the tile with, where something real is available. */
  data?: Record<string, unknown>;
  usedOn: React.ReactNode;
};

type Band = {
  id: string;
  title: string;
  note?: string;
  items: Item[];
};

const SCOPE_TAG: Record<
  SectionDef["scope"],
  { label: string; className: string }
> = {
  template: { label: "Content", className: "bg-slate-100 text-slate-600" },
  collection: { label: "Collection", className: "bg-violet-50 text-violet-700" },
  item: { label: "Item template", className: "bg-violet-50 text-violet-700" },
  global: { label: "Global", className: "bg-slate-800 text-white" },
};

const FORM_TAG = { label: "Form", className: "bg-rose-50 text-rose-700" };

/** A section that collects answers rather than only showing content. */
const isForm = (def: SectionDef) =>
  Boolean(def.tabs?.some((tab) => tab.id === "submissions"));

export default function SectionLibraryPage() {
  const { items: pages } = useCollection<SitePage>("/pages", {
    limit: 200,
    sort: "order path",
  });

  const [query, setQuery] = useState("");

  /** Which pages carry each section type, for the "Used on" line. */
  const usage = useMemo(() => {
    const map = new Map<string, SitePage[]>();
    pages.forEach((page) => {
      const seen = new Set<string>();
      (page.sections ?? []).forEach((section) => {
        const type = section.type;
        if (!type || seen.has(type)) return;
        seen.add(type);
        map.set(type, [...(map.get(type) ?? []), page]);
      });
    });
    return map;
  }, [pages]);

  const bands = useMemo<Band[]>(() => {
    const q = query.trim().toLowerCase();
    const matches = (def: SectionDef, title: string) =>
      !q ||
      title.toLowerCase().includes(q) ||
      def.label.toLowerCase().includes(q) ||
      def.description.toLowerCase().includes(q) ||
      def.fields.some((f) => f.label.toLowerCase().includes(q));

    const page = (def: SectionDef, tag: Tag | null): Item => {
      const used = usage.get(def.type) ?? [];
      return {
        key: def.type,
        def,
        title: def.label,
        tag,
        data: liveData(def.type, used),
        usedOn: <UsedOnPages pages={used} />,
      };
    };

    const body = SECTION_LIBRARY.filter(
      (def) => def.scope !== "global" && matches(def, def.label)
    );
    const form = body.filter(isForm);
    const formTypes = new Set(form.map((d) => d.type));

    /*
     * Three globals, two section types: the two headers are the same
     * design with different menus behind them, and the library would be
     * lying to show one card where the admin edits two things.
     */
    const globals = GLOBALS.flatMap<Item>((kind) => {
      const def = sectionDef(kind.sectionType);
      const title = globalTitle(kind);
      if (!def || !matches(def, title)) return [];

      const record = pages.find((p) => p.path === kind.path);
      const stored = record?.sections?.find((s) => s.type === kind.sectionType);

      return [
        {
          key: kind.id,
          def,
          title,
          tag: null,
          data: stored?.data ?? defaultGlobal(kind).data,
          usedOn: (
            <>
              <span className="font-semibold text-slate-500">Used on</span>{" "}
              {kind.scopeNote.replace(/^Shared by /, "")} ·{" "}
              <Link
                href={`/dashboard/website-pages/${kind.id}`}
                className="text-slate-500 underline decoration-slate-300 underline-offset-2 transition-colors hover:text-slate-900"
              >
                Edit
              </Link>
            </>
          ),
        },
      ];
    });

    return [
      {
        id: "page",
        title: "Page sections",
        note: "Added to any page, in any order",
        items: body
          .filter((d) => d.scope === "template" && !formTypes.has(d.type))
          .map((d) => page(d, null)),
      },
      {
        id: "records",
        title: "Collection, item and form sections",
        note: "Placed by the kind of page, not offered in Add section",
        items: [
          ...body.filter((d) => d.scope === "collection"),
          ...body.filter((d) => d.scope === "item"),
          ...form,
        ].map((d) => page(d, isForm(d) ? FORM_TAG : SCOPE_TAG[d.scope])),
      },
      {
        id: "global",
        title: "Global sections",
        note: "Edited once, shown on every page",
        items: globals,
      },
    ].filter((band) => band.items.length > 0);
  }, [query, usage, pages]);

  const total = useMemo(
    () => bands.reduce((sum, band) => sum + band.items.length, 0),
    [bands]
  );

  return (
    <div className="mx-auto w-full max-w-[1800px] space-y-8 pb-16">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Link
            href="/dashboard/website-pages"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Website Pages
          </Link>

          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Section library
          </h1>
          <p className="mt-1 max-w-[70ch] text-xs font-normal text-slate-500 sm:text-sm">
            Every section type the site is built from, drawn here by the same
            code that draws the site.
          </p>
        </div>

        <label className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sections and fields"
            aria-label="Search the section library"
            className="h-11 w-full rounded-xl border border-slate-200/80 bg-white pl-10 pr-3 text-sm text-slate-900 shadow-2xs placeholder:text-slate-400 focus:border-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fca311]"
          />
        </label>
      </div>

      {total === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center text-sm text-slate-500">
          No section matches &ldquo;{query.trim()}&rdquo;.
        </p>
      ) : (
        bands.map((band) => (
          <section key={band.id} className="space-y-3">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-slate-200/80 pb-2">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-900">
                {band.title}
              </h2>
              <span className="text-[11px] font-semibold tabular-nums text-slate-400">
                {band.items.length} {band.items.length === 1 ? "type" : "types"}
              </span>
              {band.note && (
                <span className="text-[11px] font-normal text-slate-400">
                  · {band.note}
                </span>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {band.items.map((item) => (
                <SectionCard key={item.key} item={item} />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function SectionCard({ item }: { item: Item }) {
  const { def } = item;
  const chips = fieldChips(def.fields);
  const shown = chips.slice(0, 6);
  const rest = chips.length - shown.length;
  const drawnBy = def.reuses ? sectionDef(def.reuses) : undefined;

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs">
      <Mini type={def.type} live={item.data} />

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
          {item.tag && (
            <span
              className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${item.tag.className}`}
            >
              {item.tag.label}
            </span>
          )}
        </div>

        <p className="text-xs leading-relaxed text-slate-500">
          {def.description}
        </p>

        {drawnBy && (
          <p className="text-[11px] font-semibold text-emerald-700">
            Drawn by the {drawnBy.label.toLowerCase()} — one design, two places
            to edit it.
          </p>
        )}

        <ul className="flex flex-wrap gap-1">
          {shown.map((chip) => (
            <li
              key={chip}
              className="rounded-md border border-slate-200/80 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600"
            >
              {chip}
            </li>
          ))}
          {rest > 0 && (
            <li className="px-1 py-0.5 text-[10px] font-semibold text-slate-400">
              +{rest} more
            </li>
          )}
        </ul>

        <p className="mt-auto border-t border-slate-100 pt-2.5 text-[11px] leading-relaxed text-slate-400">
          {item.usedOn}
        </p>
      </div>
    </article>
  );
}

/**
 * Which pages carry this section.
 *
 * Page names are links: the library is most useful when it answers "show me
 * one", and the answer is two clicks away otherwise.
 */
function UsedOnPages({ pages }: { pages: SitePage[] }) {
  if (pages.length === 0) return <>Not on any page yet</>;

  const shown = pages.slice(0, 3);

  return (
    <>
      <span className="font-semibold text-slate-500">Used on</span>{" "}
      {shown.map((page, i) => (
        <React.Fragment key={page._id}>
          {i > 0 && ", "}
          <Link
            href={`/dashboard/website-pages/${page._id}`}
            className="text-slate-500 underline decoration-slate-300 underline-offset-2 transition-colors hover:text-slate-900"
          >
            {localText(page.title)}
          </Link>
        </React.Fragment>
      ))}
      {pages.length > shown.length && ` +${pages.length - shown.length} more`}
    </>
  );
}

/**
 * What to call a global here.
 *
 * The editor calls the industrial header simply "Header", because inside it
 * there is a switch to the other one. In a list of all three that name says
 * nothing, so each is named by the site it belongs to.
 */
function globalTitle(kind: GlobalKind): string {
  if (kind.sectionType === "footer") return "Footer";
  return `${kind.surfaceLabel.replace(" Web Pages", "")} header`;
}

/**
 * The section itself, rendered at full width and scaled down to the tile.
 *
 * Scaled rather than restyled: the sections are built on container queries,
 * so a narrow tile would lay them out as a phone does and the tile would
 * show a layout the desktop site never uses.
 */
function Mini({
  type,
  live,
}: {
  type: string;
  /** Content from a page that already uses this section, if one does. */
  live?: Record<string, unknown>;
}) {
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.26);
  const [stageHeight, setStageHeight] = useState(0);
  const section = useMemo(() => {
    const base = sampleSection(type, 0);
    return live ? { ...base, data: live } : base;
  }, [type, live]);

  useEffect(() => {
    const outer = box.current;
    const inner = stage.current;
    if (!outer || !inner) return;

    const observer = new ResizeObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.target === outer) setScale(entry.contentRect.width / STAGE);
        /* The stage is transformed, so contentRect still reports the
           layout height the section would take at full width. */
        else setStageHeight(entry.contentRect.height);
      });
    });
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  /* Tiles stay one height so the grid keeps its rhythm, but a section
     shorter than the tile — a header strip, a closing band — sits in the
     middle of it rather than against the top with black underneath. */
  const drawn = stageHeight * scale;
  const top = drawn && drawn < TILE ? Math.round((TILE - drawn) / 2) : 0;

  return (
    <div
      ref={box}
      aria-hidden
      style={{ height: TILE }}
      className="relative overflow-hidden border-b border-slate-200/80 bg-[#0f1115]"
    >
      <div
        ref={stage}
        className="@container/page pointer-events-none absolute left-0 origin-top-left"
        style={{ top, width: STAGE, transform: `scale(${scale})` }}
      >
        <SectionRenderer section={section} />
      </div>
    </div>
  );
}

/**
 * The content to draw a tile with.
 *
 * The site's own words beat the library's placeholder text: "We Move Your
 * Heavy Equipment Into Place" is recognisable where "A heading for this
 * block" is not. A section still holding its template copy is passed over
 * in favour of one somebody has written, and a type nobody uses yet falls
 * back to the sample.
 */
function liveData(
  type: string,
  pages: SitePage[]
): Record<string, unknown> | undefined {
  const found: Record<string, unknown>[] = [];

  pages.forEach((page) => {
    (page.sections ?? []).forEach((section) => {
      if (section.type !== type || !section.data) return;
      if (section.sample) found.push(section.data);
      else found.unshift(section.data);
    });
  });

  return found[0];
}

/**
 * The fields of a section, named as the panel names them.
 *
 * A list a visitor can add rows to reads differently from a single value,
 * so repeaters say so — it is the one thing about a section worth knowing
 * before opening it.
 */
function fieldChips(fields: FieldDef[]): string[] {
  const seen = new Set<string>();
  const chips: string[] = [];

  fields.forEach((field) => {
    const label =
      field.kind === "repeater" ? `${field.label} (add/reorder)` : field.label;
    if (seen.has(label)) return;
    seen.add(label);
    chips.push(label);
  });

  return chips;
}
