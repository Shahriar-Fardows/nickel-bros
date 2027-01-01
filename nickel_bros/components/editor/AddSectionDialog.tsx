"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Info, Search, X } from "lucide-react";
import {
  SECTION_CATEGORIES,
  SectionDef,
  addableSections,
} from "@/lib/sections";
import { SectionMini, liveData } from "@/components/editor/SectionMini";
import { useCollection } from "@/lib/useCollection";
import { SitePage } from "@/lib/types";

/**
 * The section library.
 *
 * Each tile is the section itself, drawn small by the same code that draws
 * the site and filled with the site's own words where a page already uses
 * that section. A wireframe stands in until the tile is scrolled to, so
 * opening the dialog does not wait on forty sections at once.
 */
/*
 * Mounted only while open, so every visit starts with no search text and
 * nothing selected. Keeping it mounted behind an `open` flag quietly kept the
 * last search, and the admin would reopen the library to a filtered grid.
 */
export default function AddSectionDialog({
  belowLabel,
  onClose,
  onAdd,
}: {
  /** The section the new one lands under, named in the footer. */
  belowLabel?: string;
  onClose: () => void;
  onAdd: (type: string) => void;
}) {
  const [category, setCategory] = useState<string>("All sections");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);

  const all = useMemo(() => addableSections(), []);

  /* The site's own content, so a tile shows the section as the visitor
     meets it rather than as a page of placeholder text. */
  const { items: pages } = useCollection<SitePage>("/pages", {
    limit: 200,
    sort: "order path",
  });

  const counts = useMemo(() => {
    const map: Record<string, number> = { "All sections": all.length };
    SECTION_CATEGORIES.forEach((name) => {
      map[name] = all.filter((s) => s.category === name).length;
    });
    return map;
  }, [all]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((section) => {
      if (category !== "All sections" && section.category !== category)
        return false;
      if (!q) return true;
      return (
        section.label.toLowerCase().includes(q) ||
        section.description.toLowerCase().includes(q)
      );
    });
  }, [all, category, query]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Add section"
        className="flex max-h-[88vh] w-full max-w-[1180px] flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Add section</h2>
            <p className="mt-0.5 text-xs font-normal text-slate-500">
              Pick a layout. Every text, image, button and list in it can be
              edited once it&apos;s added.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[5px] text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1">
          {/* Categories */}
          <div className="w-[216px] shrink-0 border-r border-slate-200 p-3">
            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search sections"
                aria-label="Search sections"
                className="h-8 w-full rounded-[5px] border border-slate-200 bg-white pl-8 pr-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
              />
            </div>

            <ul className="space-y-0.5">
              {["All sections", ...SECTION_CATEGORIES].map((name) => (
                <li key={name}>
                  <button
                    type="button"
                    onClick={() => setCategory(name)}
                    aria-pressed={category === name}
                    className={`flex w-full items-center justify-between gap-2 rounded-[5px] px-2 py-1.5 text-left text-xs font-semibold transition-colors cursor-pointer ${
                      category === name
                        ? "bg-slate-100 text-slate-900"
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span className="truncate">{name}</span>
                    <span className="shrink-0 tabular-nums text-[11px] text-slate-400">
                      {counts[name] ?? 0}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Tiles */}
          <div className="min-h-0 flex-1 overflow-y-auto p-4 custom-scrollbar">
            {visible.length === 0 ? (
              <p className="py-12 text-center text-xs font-medium text-slate-500">
                No layout matches “{query}”.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visible.map((section) => (
                  <div
                    key={section.type}
                    role="button"
                    tabIndex={0}
                    onClick={() => setPicked(section.type)}
                    onDoubleClick={() => onAdd(section.type)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") onAdd(section.type);
                      else if (event.key === " ") {
                        event.preventDefault();
                        setPicked(section.type);
                      }
                    }}
                    aria-pressed={picked === section.type}
                    className={`cursor-pointer overflow-hidden rounded-[6px] border bg-white text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fca311] ${
                      picked === section.type
                        ? "border-[#fca311] ring-1 ring-[#fca311]"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <Preview
                      type={section.type}
                      thumb={section.thumb}
                      live={liveData(section.type, pages)}
                    />
                    <span className="block px-3 py-2.5">
                      <span className="block text-xs font-bold text-slate-900">
                        {section.label}
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">
                        {section.description}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 border-t border-slate-200 px-5 py-3">
          <p className="flex items-center gap-1.5 text-[11px] font-normal text-slate-500">
            <Info className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>
              {belowLabel
                ? `New section will be added below “${belowLabel}”`
                : "New section will be added at the end"}
            </span>
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 items-center rounded-[5px] border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            {/*
              Stays live with nothing picked: clicking it points at the grid
              instead of going grey and saying nothing.
            */}
            <button
              type="button"
              onClick={() => picked && onAdd(picked)}
              className="inline-flex h-8 items-center rounded-[5px] bg-[#fca311] px-3 text-xs font-bold text-slate-900 transition-colors hover:bg-[#e8950c] cursor-pointer"
            >
              Add section
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Height of a tile in the grid. */
const TILE = 124;

/**
 * The section, drawn once the tile is near the screen.
 *
 * Forty-odd live sections mounted at once is a slow dialog and a lot of
 * pictures fetched for rows nobody scrolls to, so each tile waits its
 * turn behind the wireframe that used to be all there was.
 */
function Preview({
  type,
  thumb,
  live,
}: {
  type: string;
  thumb?: SectionDef["thumb"];
  live?: Record<string, unknown>;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const node = box.current;
    if (!node || near) return;
    const watch = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          watch.disconnect();
        }
      },
      { root: null, rootMargin: "300px" },
    );
    watch.observe(node);
    return () => watch.disconnect();
  }, [near]);

  return (
    <div ref={box} style={{ height: TILE }} className="bg-[#0f1115]">
      {near ? (
        <SectionMini type={type} live={live} height={TILE} />
      ) : (
        <Thumb kind={thumb} />
      )}
    </div>
  );
}

/** Wireframe of each layout — shape only, in the site's own two tones. */
function Thumb({ kind }: { kind?: SectionDef["thumb"] }) {
  const bar = "rounded-[1px] bg-white/80";
  const dim = "rounded-[1px] bg-white/35";

  const body = () => {
    switch (kind) {
      case "hero":
        return (
          <div className="flex h-full flex-col justify-end gap-1.5 p-3">
            <span className={`h-1.5 w-1/3 ${bar}`} />
            <span className={`h-3 w-3/4 ${bar}`} />
            <span className={`h-1 w-2/3 ${dim}`} />
            <span className="mt-1 h-3 w-20 rounded-[1px] bg-[#fca311]" />
          </div>
        );
      case "split":
        return (
          <div className="grid h-full grid-cols-2">
            <div className="flex flex-col justify-center gap-1.5 bg-[#fca311] p-3">
              <span className="h-1.5 w-2/3 rounded-[1px] bg-slate-900/70" />
              <span className="h-1 w-full rounded-[1px] bg-slate-900/40" />
              <span className="h-1 w-3/4 rounded-[1px] bg-slate-900/40" />
            </div>
            <div className="bg-slate-300" />
          </div>
        );
      case "cards":
        return (
          <div className="flex h-full flex-col gap-2 p-3">
            <span className={`h-2 w-1/2 ${bar}`} />
            <div className="grid flex-1 grid-cols-4 gap-1.5">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className="flex flex-col gap-1 border border-white/15 p-1">
                  <span className="h-2 w-2 bg-[#fca311]" />
                  <span className={`h-1 w-full ${dim}`} />
                </span>
              ))}
            </div>
          </div>
        );
      case "checklist":
        return (
          <div className="grid h-full grid-cols-3 gap-1.5 p-3">
            {[0, 1, 2].map((c) => (
              <span key={c} className="flex flex-col gap-1">
                <span className="h-1.5 w-full bg-[#fca311]" />
                {[0, 1, 2].map((r) => (
                  <span key={r} className={`h-1 w-full ${dim}`} />
                ))}
              </span>
            ))}
          </div>
        );
      case "logos":
        return (
          <div className="flex h-full flex-col gap-2 p-3">
            <span className={`h-2 w-1/2 ${bar}`} />
            <div className="grid flex-1 grid-cols-5 items-center gap-1.5">
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} className={`h-3 w-full ${dim}`} />
              ))}
            </div>
          </div>
        );
      case "studies":
        return (
          <div className="flex h-full flex-col gap-2 p-3">
            <span className={`h-2 w-2/5 ${bar}`} />
            <div className="grid flex-1 grid-cols-3 gap-1.5">
              {[0, 1, 2].map((i) => (
                <span key={i} className="flex flex-col gap-1">
                  <span className="h-6 w-full bg-white/25" />
                  <span className={`h-1 w-3/4 ${dim}`} />
                </span>
              ))}
            </div>
          </div>
        );
      case "tags":
        return (
          <div className="flex h-full flex-col gap-2 p-3">
            <span className={`h-2 w-1/3 ${bar}`} />
            <div className="flex flex-wrap gap-1">
              {[10, 14, 8, 12, 9, 11].map((w, i) => (
                <span
                  key={i}
                  className="h-2 rounded-full bg-white/30"
                  style={{ width: `${w * 4}px` }}
                />
              ))}
            </div>
          </div>
        );
      case "bullets":
        return (
          <div className="grid h-full grid-cols-2 gap-2 p-3">
            <span className={`h-2 w-3/4 self-start ${bar}`} />
            <span className="flex flex-col gap-1.5">
              {[0, 1, 2].map((i) => (
                <span key={i} className="flex items-center gap-1">
                  <span className="h-1 w-1 rounded-full bg-[#fca311]" />
                  <span className={`h-1 flex-1 ${dim}`} />
                </span>
              ))}
            </span>
          </div>
        );
      case "photolist":
        return (
          <div className="grid h-full grid-cols-2">
            <div className="bg-slate-300" />
            <div className="flex flex-col justify-center gap-1.5 p-3">
              <span className={`h-2 w-3/4 ${bar}`} />
              {[0, 1, 2].map((i) => (
                <span key={i} className="flex items-center gap-1">
                  <span className="h-1 w-1 rounded-full bg-[#fca311]" />
                  <span className={`h-1 flex-1 ${dim}`} />
                </span>
              ))}
            </div>
          </div>
        );
      case "stats":
        return (
          <div className="flex h-full flex-col gap-2 p-3">
            <span className={`h-2 w-1/2 ${bar}`} />
            <div className="grid flex-1 grid-cols-3 items-center gap-2 border-t border-white/15 pt-2">
              {[0, 1, 2].map((i) => (
                <span key={i} className="flex flex-col gap-1">
                  <span className={`h-2.5 w-3/4 ${bar}`} />
                  <span className={`h-1 w-full ${dim}`} />
                </span>
              ))}
            </div>
          </div>
        );
      case "links":
        return (
          <div className="grid h-full grid-cols-2 gap-2 p-3">
            <span className={`h-2 w-3/4 self-start ${bar}`} />
            <span className="flex flex-col justify-center gap-2">
              {[0, 1, 2].map((i) => (
                <span key={i} className={`h-1 w-full ${dim}`} />
              ))}
            </span>
          </div>
        );
      case "statement":
        return (
          <div className="grid h-full grid-cols-2 gap-2 p-3">
            <span className={`h-2 w-3/4 self-start ${bar}`} />
            <span className="flex flex-col justify-center gap-1.5">
              <span className={`h-1 w-full ${dim}`} />
              <span className={`h-1 w-4/5 ${dim}`} />
              <span className={`mt-1 h-2.5 w-full ${bar}`} />
            </span>
          </div>
        );
      case "map":
        return (
          <div className="grid h-full grid-cols-2">
            <div className="flex flex-col justify-center gap-1.5 bg-[#e9edf1] p-3">
              <span className="h-2 w-3/4 rounded-[1px] bg-slate-900/70" />
              <span className="h-1 w-full rounded-[1px] bg-slate-900/30" />
              <span className="mt-1 h-3 w-14 rounded-[1px] bg-slate-900" />
            </div>
            <div className="bg-slate-400" />
          </div>
        );
      case "band":
        return (
          <div className="flex h-full items-center justify-between gap-2 bg-[#fca311] px-3">
            <span className="flex flex-col gap-1.5">
              <span className="h-1 w-10 rounded-[1px] bg-slate-900/40" />
              <span className="h-2.5 w-24 rounded-[1px] bg-slate-900/70" />
            </span>
            <span className="h-3 w-14 shrink-0 rounded-[1px] bg-slate-900" />
          </div>
        );
      case "cta":
        return (
          <div className="grid h-full grid-cols-2">
            <div className="flex flex-col justify-center gap-1.5 bg-[#fca311] p-3">
              <span className="h-2.5 w-3/4 rounded-[1px] bg-slate-900/70" />
              <span className="mt-1 h-3 w-16 rounded-[1px] bg-slate-900" />
            </div>
            <div className="bg-slate-300" />
          </div>
        );
      case "form":
        return (
          <div className="grid h-full grid-cols-2 content-center gap-x-2 gap-y-2 p-3">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="space-y-1">
                <span className={`block h-1 w-2/3 ${dim}`} />
                <span className="block h-px w-full bg-white/25" />
              </span>
            ))}
            <span className="col-span-2 mt-1 h-3 w-20 rounded-full bg-[#fca311]" />
          </div>
        );

      case "gateway":
        return (
          <div className="flex h-full flex-col justify-end gap-1.5 p-3">
            <span className={`h-3 w-4/5 ${bar}`} />
            <span className={`h-3 w-3/5 ${bar}`} />
            <span className="mt-1 flex gap-1.5">
              <span className="h-3 w-14 rounded-full bg-[#fca311]" />
              <span className="h-3 w-14 rounded-full border border-white/45" />
            </span>
          </div>
        );

      case "timeline":
        return (
          <div className="flex h-full items-center gap-2 p-3">
            {[0, 1, 2].map((i) => (
              <span key={i} className="flex-1 space-y-1.5">
                <span className={`block h-7 w-full ${dim}`} />
                <span className="flex items-center gap-1">
                  <span className="h-1 w-1 rounded-full bg-[#fca311]" />
                  <span className="h-px flex-1 bg-white/30" />
                </span>
                <span className={`block h-2 w-2/3 ${bar}`} />
              </span>
            ))}
          </div>
        );

      case "duo":
        return (
          <div className="grid h-full grid-cols-2 gap-1.5 p-2">
            {[0, 1].map((i) => (
              <span
                key={i}
                className="flex flex-col justify-end bg-white/20 p-2"
              >
                <span className={`block h-2.5 w-3/4 ${bar}`} />
                <span className={`mt-1 block h-1 w-full ${dim}`} />
              </span>
            ))}
          </div>
        );

      case "quote":
        return (
          <div className="grid h-full grid-cols-[1fr_1.4fr] items-center gap-3 p-3">
            <span className="space-y-1.5">
              <span className={`block h-2.5 w-full ${bar}`} />
              <span className={`block h-2.5 w-3/4 ${bar}`} />
              <span className="mt-1 block h-3 w-16 rounded-full border border-white/45" />
            </span>
            <span className="space-y-1 border-t border-white/25 pt-2">
              {[1, 0.95, 0.6].map((w, i) => (
                <span
                  key={i}
                  className={`block h-1.5 ${dim}`}
                  style={{ width: `${w * 100}%` }}
                />
              ))}
              <span className="mt-1.5 flex gap-1">
                <span className="h-1 w-5 rounded-full bg-[#fca311]" />
                <span className="h-1 w-3.5 rounded-full bg-white/30" />
                <span className="h-1 w-3.5 rounded-full bg-white/30" />
              </span>
            </span>
          </div>
        );

      case "carousel":
        return (
          <div className="flex h-full flex-col justify-center gap-2 p-3">
            <span className="flex gap-1.5">
              <span className={`h-12 flex-[3] ${dim}`} />
              <span className={`h-12 flex-[1] ${dim}`} />
            </span>
            <span className="flex gap-1.5">
              <span className="h-3 w-3 rounded-full bg-[#fca311]" />
              <span className="h-3 w-3 rounded-full bg-[#fca311]" />
            </span>
          </div>
        );

      case "faq":
        return (
          <div className="grid h-full grid-cols-[1fr_1.6fr] items-center gap-3 p-3">
            <span className="space-y-1.5">
              <span className={`block h-2.5 w-full ${bar}`} />
              <span className={`block h-2.5 w-2/3 ${bar}`} />
            </span>
            <span className="space-y-1.5">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="flex items-center justify-between border-t border-white/25 pt-1.5"
                >
                  <span className={`h-1.5 w-2/3 ${dim}`} />
                  <span className="text-[8px] leading-none text-white/50">
                    {i === 0 ? "−" : "+"}
                  </span>
                </span>
              ))}
            </span>
          </div>
        );

      case "mail":
        return (
          <div className="grid h-full grid-cols-2 items-center gap-3 bg-[#fca311] p-3">
            <span className="space-y-1.5">
              <span className="block h-2.5 w-full rounded-[1px] bg-slate-900/80" />
              <span className="block h-2.5 w-2/3 rounded-[1px] bg-slate-900/80" />
            </span>
            <span className="space-y-2">
              <span className="block h-px w-full bg-slate-900/40" />
              <span className="ml-auto block h-3 w-16 rounded-full bg-slate-900" />
            </span>
          </div>
        );

      case "richtext":
      default:
        return (
          <div className="flex h-full flex-col justify-center gap-1.5 p-3">
            <span className={`h-2 w-1/2 ${bar}`} />
            {[1, 0.9, 1, 0.7].map((w, i) => (
              <span
                key={i}
                className={`h-1 ${dim}`}
                style={{ width: `${w * 100}%` }}
              />
            ))}
          </div>
        );
    }
  };

  return (
    <span className="block h-full w-full">{body()}</span>
  );
}
