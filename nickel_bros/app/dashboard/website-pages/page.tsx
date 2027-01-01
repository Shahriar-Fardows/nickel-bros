"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronDown,
  FileText,
  Globe,
  Info,
  Layout,
  Mail,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  CheckCircle2,
  ExternalLink,
  X,
} from "lucide-react";
import { fileUrl } from "@/lib/api";
import { useCollection } from "@/lib/useCollection";
import NewPageDialog from "@/components/editor/NewPageDialog";
import {
  RECORD_ACTION,
  RecordList,
  RecordRow,
  TableFrame,
  WideOnly,
} from "@/components/ui/RecordList";
import {
  PAGE_TYPE_LABELS,
  PageSurface,
  PageType,
  SitePage,
  formatEdited,
  text as localText,
} from "@/lib/types";

const SURFACES: { key: PageSurface; label: string }[] = [
  { key: "main", label: "Main" },
  { key: "industrial", label: "Industrial" },
  { key: "residential", label: "Residential" },
];

const TYPE_FILTERS: { value: PageType | "all"; label: string }[] = [
  { value: "all", label: "All types" },
  { value: "content", label: "Content" },
  { value: "collection", label: "Collection" },
  { value: "item_template", label: "Item template" },
  { value: "form", label: "Form" },
];

/** Each page type reads at a glance from its own mark, not from colour alone. */
const TYPE_ICON: Record<PageType, React.ComponentType<{ className?: string }>> =
  {
    content: FileText,
    collection: Layout,
    item_template: Layout,
    form: Mail,
    global: Globe,
  };

/**
 * The picture a page shows of itself.
 *
 * Nothing sets a thumbnail on a page, so the column was a row of empty
 * grey boxes. A page already holds its pictures, though — the hero it
 * opens with, the photograph in its first panel — so the list borrows
 * the first one rather than asking anybody to upload a second copy of
 * it.
 *
 * Sections are read in the order they are drawn, and each section's own
 * fields before anything nested inside it: a page that opens on a
 * photograph is shown by that photograph rather than by the fourth logo
 * in a row of partners further down.
 */
type Picture = { url: string; thumbnailUrl?: string };

/** The first file reference anywhere inside a value. */
const pick = (value: unknown, deep: boolean): Picture | null => {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (typeof record.url === "string" && record.url) return record as Picture;
  if (!deep) return null;
  for (const nested of Object.values(record)) {
    const found = Array.isArray(nested)
      ? nested.reduce<Picture | null>((hit, item) => hit ?? pick(item, true), null)
      : pick(nested, true);
    if (found) return found;
  }
  return null;
};

/** The first picture on a record of any kind — a project, a house. */
function firstPicture(record: unknown): Picture | null {
  return pick(record, true);
}

function pagePicture(page: SitePage): Picture | null {
  const set = page.thumbnail ?? page.heroImage;
  if (set?.url) return set;

  const sections = page.sections ?? [];

  for (const deep of [false, true]) {
    for (const section of sections) {
      const data = (section?.data ?? {}) as Record<string, unknown>;
      for (const value of Object.values(data)) {
        const found = pick(value, deep);
        if (found) return found;
      }
    }
  }

  return null;
}

/**
 * What a page draws its pictures from, when it holds none.
 *
 * Two pages were showing an empty grey box, and neither is missing
 * anything: the project template and the listings board are drawn
 * against records, so the photographs arrive with the record and are
 * not stored on the page at all. The list borrows one from the first
 * record of the right kind rather than leaving the column blank.
 */
function borrowsFrom(page: SitePage): "project" | "house" | null {
  for (const section of page.sections ?? []) {
    const type = String(section?.type ?? "");
    if (type.startsWith("project_")) return "project";
    if (
      type.startsWith("home_") ||
      type === "listings_search" ||
      type === "featured_homes"
    ) {
      return "house";
    }
  }
  return null;
}

/*
 * `useSearchParams` needs a Suspense boundary above it, so the screen is
 * wrapped rather than reading the query string off `window` by hand.
 */
export default function WebsitePagesPage() {
  return (
    <Suspense fallback={null}>
      <PagesScreen />
    </Suspense>
  );
}

function PagesScreen() {
  const {
    items: pages,
    loading,
    error,
  } = useCollection<SitePage>("/pages", { limit: 200, sort: "order path" });

  /* One of each, only so the two record-driven pages have a picture. */
  const { items: firstProject } = useCollection<{ _id: string } & Record<string, unknown>>(
    "/projects",
    { limit: 1, sort: "-createdAt" }
  );
  const { items: firstHouse } = useCollection<{ _id: string } & Record<string, unknown>>(
    "/houses",
    { limit: 1, sort: "-createdAt" }
  );
  const borrowed = useMemo(
    () => ({
      project: firstPicture(firstProject[0]),
      house: firstPicture(firstHouse[0]),
    }),
    [firstProject, firstHouse]
  );

  /* Null until the admin picks a tab themselves: a page that has just been
     published decides the tab until then, so the row they were sent here to
     see is not behind one. */
  const [surfaceChoice, setSurfaceChoice] = useState<PageSurface | null>(null);
  const [typeFilter, setTypeFilter] = useState<PageType | "all">("all");
  const [search, setSearch] = useState("");
  const [showTypes, setShowTypes] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [newPage, setNewPage] = useState(false);
  const router = useRouter();

  /*
   * The editor sends an admin back here after a page's first publish, with
   * the id in the URL. The confirmation lives on this screen rather than in
   * the editor because what it confirms is the thing this screen shows: the
   * page is now a live row, in its group, with a link that works.
   */
  const params = useSearchParams();
  const justPublishedId = params.get("published");
  const [dismissed, setDismissed] = useState(false);
  const justPublished =
    !dismissed && justPublishedId
      ? pages.find((page) => page._id === justPublishedId)
      : undefined;

  const activeSurface: PageSurface =
    surfaceChoice ?? justPublished?.surface ?? "main";

  const typeRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (typeRef.current && !typeRef.current.contains(event.target as Node)) {
        setShowTypes(false);
      }
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  /* ---------------------------------------------------------------- */
  /* Headers and footers are shared, so they get their own table below  */
  /* rather than a row inside whichever surface they happen to serve.   */
  /* ---------------------------------------------------------------- */
  const sitePages = useMemo(
    () => pages.filter((p) => p.pageType !== "global"),
    [pages]
  );
  const sharedPages = useMemo(
    () => pages.filter((p) => p.pageType === "global"),
    [pages]
  );

  const surfaceCounts = useMemo(
    () =>
      SURFACES.reduce<Record<string, number>>((counts, { key }) => {
        counts[key] = sitePages.filter((p) => p.surface === key).length;
        return counts;
      }, {}),
    [sitePages]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sitePages.filter((page) => {
      if (page.surface !== activeSurface) return false;
      if (typeFilter !== "all" && page.pageType !== typeFilter) return false;
      if (!q) return true;
      return (
        localText(page.title).toLowerCase().includes(q) ||
        page.path.toLowerCase().includes(q)
      );
    });
  }, [sitePages, activeSurface, typeFilter, search]);

  /**
   * Rows are grouped under the heading the page carries. Pages without one
   * fall into a single trailing group so nothing silently disappears.
   */
  const groups = useMemo(() => {
    const order: string[] = [];
    const byGroup = new Map<string, SitePage[]>();
    visible.forEach((page) => {
      const key = page.group?.trim() || "Other pages";
      if (!byGroup.has(key)) {
        byGroup.set(key, []);
        order.push(key);
      }
      byGroup.get(key)!.push(page);
    });
    return order.map((key) => ({ key, pages: byGroup.get(key)! }));
  }, [visible]);

  const editedBy = (page: SitePage) =>
    typeof page.updatedBy === "object" && page.updatedBy
      ? page.updatedBy.name
      : "";

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Website Pages
          </h1>
          <p className="mt-1 max-w-[70ch] text-xs sm:text-sm font-normal text-slate-500">
            Every page on nickelbros.com. Edit content, layout and SEO, or add a
            new page.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/dashboard/website-pages/library"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-4 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fca311] sm:text-sm"
          >
            <Layout className="h-4 w-4 text-slate-500" />
            <span>Section library</span>
          </Link>

          <Link
            href="/dashboard/website-pages?shared=1"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-4 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fca311] sm:text-sm"
          >
            <Globe className="h-4 w-4 text-slate-500" />
            <span>Headers &amp; Footer</span>
          </Link>

          <button
            type="button"
            onClick={() => setNewPage(true)}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#fca311] px-5 text-xs font-bold text-slate-900 shadow-xs transition-colors hover:bg-[#e8950c] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25 cursor-pointer sm:text-sm"
          >
            <Plus className="h-4 w-4 stroke-[3]" />
            <span>New page</span>
          </button>
        </div>
      </div>

      {/* Surface tabs + filters */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-1 overflow-x-auto rounded-2xl border border-slate-200/60 bg-slate-100/80 p-1.5 custom-scrollbar">
          {SURFACES.map(({ key, label }) => {
            const active = activeSurface === key;
            return (
              <button
                key={key}
                onClick={() => setSurfaceChoice(key)}
                aria-pressed={active}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all duration-200 cursor-pointer sm:text-sm ${
                  active
                    ? "border border-slate-200/60 bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:bg-white/50 hover:text-slate-800"
                }`}
              >
                <span>{label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                    active
                      ? "bg-slate-100 text-slate-700"
                      : "bg-slate-200/60 text-slate-600"
                  }`}
                >
                  {surfaceCounts[key] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Type filter */}
          <div className="relative" ref={typeRef}>
            <button
              onClick={() => setShowTypes((open) => !open)}
              aria-expanded={showTypes}
              className="flex h-11 items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-4 text-xs font-medium text-slate-600 shadow-2xs transition-colors hover:bg-slate-50 cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
              <span>
                {TYPE_FILTERS.find((t) => t.value === typeFilter)?.label}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {showTypes && (
              <div className="absolute right-0 z-50 mt-2 w-48 space-y-0.5 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl animate-in fade-in zoom-in-95 duration-100">
                {TYPE_FILTERS.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => {
                      setTypeFilter(option.value);
                      setShowTypes(false);
                    }}
                    className={`w-full rounded-xl px-3.5 py-2 text-left text-sm font-semibold transition cursor-pointer ${
                      typeFilter === option.value
                        ? "bg-slate-100 text-slate-900"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search pages"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search pages"
              className="h-11 w-full rounded-xl border border-slate-200/80 bg-white pl-9 pr-4 text-xs font-medium text-slate-800 shadow-2xs transition placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Pages table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/60 bg-white shadow-2xs">
        <TableFrame>
          <WideOnly>
            <table className="w-full min-w-[860px] border-collapse text-left">
            {/*
              Set widths, so the columns stand in the same place in both tables
              and do not shift as a group's longest name changes. Only the
              page's own column is elastic — it holds a name and a path, and it
              is the one worth the room.
            */}
            <colgroup>
              <col />
              <col className="w-[150px]" />
              <col className="w-[104px]" />
              <col className="w-[124px]" />
              <col className="w-[172px]" />
              <col className="w-[184px]" />
            </colgroup>

              <thead>
                <tr className="border-b border-slate-100 bg-[#f8fafc]">
                  <th className="px-5 py-4 text-sm font-bold text-slate-900">Page</th>
                  <th className="px-3 py-4 text-sm font-bold text-slate-900">Type</th>
                  <th className="px-3 py-4 text-center text-sm font-bold text-slate-900">Sections</th>
                  <th className="px-3 py-4 text-sm font-bold text-slate-900">Status</th>
                  <th className="px-3 py-4 text-sm font-bold text-slate-900">Last edited</th>
                  <th className="px-5 py-4 text-sm font-bold text-slate-900">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-sm font-medium text-slate-400">
                      Loading pages…
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-sm font-semibold text-rose-600">
                      {error}
                    </td>
                  </tr>
                ) : groups.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center">
                      <EmptyState
                        hasPages={sitePages.length > 0}
                        onNew={() => setNewPage(true)}
                      />
                    </td>
                  </tr>
                ) : (
                  groups.map((group) => (
                    <React.Fragment key={group.key}>
                      <tr className="bg-[#fbfcfe]">
                        <td
                          colSpan={6}
                          className="px-5 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500"
                        >
                          {group.key}
                          <span className="ml-2 font-bold tabular-nums text-slate-400">
                            {group.pages.length}
                          </span>
                        </td>
                      </tr>

                      {group.pages.map((page) => (
                        <tr
                          key={page._id}
                          className={`transition-colors duration-150 ${
                            page._id === justPublishedId
                              ? "bg-[#fffaf1]"
                              : "hover:bg-slate-50/60"
                          }`}
                        >
                          <td className="px-5 py-2.5">
                            <PageIdentity
                              page={page}
                              borrowed={borrowed}
                              isNew={page._id === justPublishedId}
                            />
                          </td>

                          <td className="px-3 py-2.5">
                            <TypeCell page={page} />
                          </td>

                          <td className="px-3 py-2.5 text-center text-sm font-normal tabular-nums text-slate-800">
                            {page.sections?.length ?? 0}
                          </td>

                          <td className="px-3 py-2.5">
                            <StatusPill status={page.status} />
                          </td>

                          <td className="px-3 py-2.5">
                            <span className="block whitespace-nowrap text-sm font-normal tabular-nums text-slate-800">
                              {formatEdited(page.updatedAt)}
                            </span>
                            {editedBy(page) && (
                              <span className="block text-xs font-normal text-slate-500">
                                by {editedBy(page)}
                              </span>
                            )}
                          </td>

                          <td className="px-5 py-2.5">
                            <RowActions
                              page={page}
                              open={openMenuId === page._id}
                              onToggle={() =>
                                setOpenMenuId(
                                  openMenuId === page._id ? null : page._id
                                )
                              }
                              menuRef={menuRef}
                            />
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))
                )}
              </tbody>
            </table>
          </WideOnly>

          <RecordList
            empty={
              sitePages.length > 0
                ? "No pages match these filters."
                : "No pages yet."
            }
          >
            {!loading &&
              !error &&
              groups.flatMap((group) => [
                // The grouping carries meaning, so it survives the narrow
                // layout as a heading rather than being folded into the meta.
                <li
                  key={`${group.key}-heading`}
                  className="px-1 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-slate-500"
                >
                  {group.key}
                  <span className="ml-2 tabular-nums text-slate-400">
                    {group.pages.length}
                  </span>
                </li>,
                ...group.pages.map((page) => (
                  <RecordRow
                    key={page._id}
                    href={`/dashboard/website-pages/${page._id}`}
                    thumbnail={shownPicture(page, borrowed) ?? undefined}
                    title={localText(page.title)}
                    value={`${page.sections?.length ?? 0} sections`}
                    meta={[
                      page.path,
                      PAGE_TYPE_LABELS[page.pageType],
                      page.status === "published" ? "Published" : page.status,
                    ]}
                    actions={
                      <Link
                        href={`/dashboard/website-pages/${page._id}`}
                        title="Customize page"
                        className={`${RECORD_ACTION} text-slate-500 hover:bg-slate-100 hover:text-slate-900`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                    }
                  />
                )),
              ])}
          </RecordList>
        </TableFrame>
      </div>

      {/* What each page type means — the screen is not self-evident */}
      <div className="flex gap-3 rounded-xl border-l-2 border-l-[#4ba3ff] border-y border-r border-slate-200/70 bg-[#f6f9fd] px-4 py-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4ba3ff]" />
        <p className="max-w-[80ch] text-xs font-normal leading-relaxed text-slate-600">
          Content pages are built in the page editor. Collection pages and item
          templates get their items from Industrial Portfolio, Residential
          Listing or Blog Management; here you edit their layout, headings and
          SEO. Form pages also let you edit form fields and where submissions
          go.
        </p>
      </div>

      {/* Shared across pages */}
      <div className="space-y-4 pt-2">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
          <Globe className="h-4 w-4 text-slate-500" />
          <span>Shared across pages</span>
        </h2>

        <div className="overflow-hidden rounded-2xl border border-slate-200/60 bg-white shadow-2xs">
          <TableFrame>
            <WideOnly>
              <table className="w-full min-w-[860px] border-collapse text-left">
              {/*
                Set widths, so the columns stand in the same place in both tables
                and do not shift as a group's longest name changes. Only the
                page's own column is elastic — it holds a name and a path, and it
                is the one worth the room.
              */}
              <colgroup>
                <col />
                <col className="w-[150px]" />
                <col className="w-[104px]" />
                <col className="w-[124px]" />
                <col className="w-[172px]" />
                <col className="w-[184px]" />
              </colgroup>

                <thead>
                  <tr className="border-b border-slate-100 bg-[#f8fafc]">
                    <th className="px-5 py-4 text-sm font-bold text-slate-900">Page</th>
                    <th className="px-3 py-4 text-sm font-bold text-slate-900">Type</th>
                    <th className="px-3 py-4 text-center text-sm font-bold text-slate-900">Sections</th>
                    <th className="px-3 py-4 text-sm font-bold text-slate-900">Status</th>
                    <th className="px-3 py-4 text-sm font-bold text-slate-900">Last edited</th>
                    <th className="px-5 py-4 text-sm font-bold text-slate-900">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 text-sm">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-sm font-medium text-slate-400">
                        Loading…
                      </td>
                    </tr>
                  ) : sharedPages.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-sm font-medium text-slate-500">
                        No headers or footer defined yet.
                      </td>
                    </tr>
                  ) : (
                    sharedPages.map((page) => (
                      <tr
                        key={page._id}
                        className="transition-colors duration-150 hover:bg-slate-50/60"
                      >
                        <td className="px-5 py-2.5">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200/60 bg-slate-50 text-slate-500">
                              <Layout className="h-4 w-4" />
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-bold text-slate-900">
                                {localText(page.title)}
                              </span>
                              <span className="block truncate text-xs font-normal text-slate-500">
                                {localText(page.usageNote)}
                              </span>
                            </span>
                          </div>
                        </td>

                        <td className="px-3 py-2.5">
                          <TypeCell page={page} />
                        </td>

                        <td className="px-3 py-2.5 text-center text-sm font-normal tabular-nums text-slate-800">
                          {page.sections?.length ?? 0} blocks
                        </td>

                        <td className="px-3 py-2.5">
                          <StatusPill status={page.status} />
                        </td>

                        <td className="px-3 py-2.5">
                          <span className="block whitespace-nowrap text-sm font-normal tabular-nums text-slate-800">
                            {formatEdited(page.updatedAt)}
                          </span>
                          {editedBy(page) && (
                            <span className="block text-xs font-normal text-slate-500">
                              by {editedBy(page)}
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-2.5">
                          <RowActions
                            page={page}
                            open={openMenuId === page._id}
                            onToggle={() =>
                              setOpenMenuId(
                                openMenuId === page._id ? null : page._id
                              )
                            }
                            menuRef={menuRef}
                            secondary
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </WideOnly>

            <RecordList empty="No headers or footer defined yet.">
              {!loading &&
                sharedPages.map((page) => (
                  <RecordRow
                    key={page._id}
                    href={`/dashboard/website-pages/${page._id}`}
                    title={localText(page.title)}
                    value={`${page.sections?.length ?? 0} blocks`}
                    meta={[localText(page.usageNote), "Global"]}
                    actions={
                      <Link
                        href={`/dashboard/website-pages/${page._id}`}
                        title="Customize"
                        className={`${RECORD_ACTION} text-slate-500 hover:bg-slate-100 hover:text-slate-900`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                    }
                  />
                ))}
            </RecordList>
          </TableFrame>
        </div>
      </div>

      {justPublished && (
        <LiveToast page={justPublished} onClose={() => setDismissed(true)} />
      )}

      {/* Mounted only while open, so each visit starts with empty fields. */}
      {newPage && (
        <NewPageDialog
          /* Every page, globals included: the dialog drops them from the
             parent list itself, and a clash has to be checked against all
             of them, not only the ones this screen lists. */
          pages={pages}
          defaultSurface={activeSurface}
          onClose={() => setNewPage(false)}
          onCreated={(page) =>
            router.push(`/dashboard/website-pages/${page._id}`)
          }
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Cells                                                               */
/* ------------------------------------------------------------------ */

type Borrowed = { project: Picture | null; house: Picture | null };

/** The page's own picture, or the one its records lend it. */
function shownPicture(page: SitePage, borrowed: Borrowed): Picture | null {
  const own = pagePicture(page);
  if (own) return own;
  const from = borrowsFrom(page);
  return from ? borrowed[from] : null;
}

function PageIdentity({
  page,
  borrowed,
  isNew = false,
}: {
  page: SitePage;
  borrowed: Borrowed;
  /** Just published from the editor: worth a mark until the next load. */
  isNew?: boolean;
}) {
  const image = shownPicture(page, borrowed);

  return (
    <Link
      href={`/dashboard/website-pages/${page._id}`}
      className="group flex items-center gap-3"
    >
      <span
        className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200/60 ${
          image && image.url.toLowerCase().endsWith(".svg")
            ? "bg-white p-1.5"
            : "bg-slate-100"
        }`}
      >
        {image?.url ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={fileUrl(image.thumbnailUrl || image.url)}
            alt=""
            loading="lazy"
            className={`h-full w-full ${
              image.url.toLowerCase().endsWith(".svg")
                ? "object-contain"
                : "object-cover"
            }`}
          />
        ) : null}
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-sm font-bold text-slate-900 transition-colors group-hover:text-[#fca311]">
            {localText(page.title)}
          </span>
          {isNew && (
            <span className="shrink-0 rounded bg-[#fca311] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-900">
              New
            </span>
          )}
        </span>
        <span className="block truncate font-mono text-xs font-normal text-slate-500">
          {page.path}
        </span>
      </span>
    </Link>
  );
}

function TypeCell({ page }: { page: SitePage }) {
  const Icon = TYPE_ICON[page.pageType];
  const note =
    page.pageType === "form" ? page.formTarget : undefined;

  return (
    <span className="min-w-0">
      <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200/80 bg-white px-2 py-1 text-xs font-semibold text-slate-700">
        <Icon className="h-3.5 w-3.5 text-slate-500" />
        <span>{PAGE_TYPE_LABELS[page.pageType]}</span>
      </span>
      {note && (
        <span className="mt-1 block truncate text-xs font-normal text-slate-500">
          {note}
        </span>
      )}
    </span>
  );
}

/** Dot + text, compact — status is never carried by colour alone. */
function StatusPill({ status }: { status: SitePage["status"] }) {
  const tone =
    status === "published"
      ? { dot: "bg-emerald-500", text: "text-emerald-700", label: "Published" }
      : status === "archived"
        ? { dot: "bg-slate-400", text: "text-slate-600", label: "Archived" }
        : { dot: "bg-amber-500", text: "text-amber-700", label: "Draft" };

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${tone.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
      {tone.label}
    </span>
  );
}

function RowActions({
  page,
  open,
  onToggle,
  menuRef,
  secondary = false,
}: {
  page: SitePage;
  open: boolean;
  onToggle: () => void;
  menuRef: React.RefObject<HTMLDivElement | null>;
  secondary?: boolean;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const [at, setAt] = useState<{ top: number; left: number } | null>(null);

  /* Measured when it is asked for, which is the one moment the button
     is certainly where it looks. Under the button and tucked to its
     right edge, with the menu's own 176px taken off so it never hangs
     over the edge of the window. */
  const place = () => {
    const box = button.current?.getBoundingClientRect();
    if (box) setAt({ top: box.bottom + 4, left: Math.max(8, box.right - 176) });
  };

  /* A fixed box does not follow the page, so it leaves rather than
     lying about which row it belongs to. */
  useEffect(() => {
    if (!open) return;
    const close = () => setAt(null);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  return (
    <div className="flex items-center justify-start gap-1.5">
      <Link
        href={`/dashboard/website-pages/${page._id}`}
        className={
          secondary
            ? "inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            : "inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#fca311] px-3 text-xs font-bold text-slate-900 transition-colors hover:bg-[#e8950c]"
        }
      >
        <Pencil className="h-3.5 w-3.5" />
        <span>Customize</span>
      </Link>

      <div ref={open ? menuRef : undefined}>
        <button
          ref={button}
          onClick={() => {
            place();
            onToggle();
          }}
          aria-label={`More actions for ${localText(page.title)}`}
          aria-expanded={open}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>

        {/*
         * On the page rather than in the row.
         *
         * The table scrolls sideways on a narrow screen, and a box that
         * scrolls on one axis scrolls on both — so a menu hung off the
         * row was clipped by the table and left scrolling about inside
         * it. Hung off the document instead, nothing can cut it off; it
         * is placed under its own button and closes if the page moves
         * beneath it.
         */}
        {open &&
          at &&
          createPortal(
            <div
              style={{ top: at.top, left: at.left }}
              className="fixed z-[100] w-44 space-y-0.5 rounded-xl border border-slate-100 bg-white p-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-100">
            <a
              href={page.path}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>View live page</span>
            </a>
            <Link
              href={`/dashboard/website-pages/${page._id}?tab=seo`}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>Edit SEO</span>
            </Link>
            </div>,
            document.body
          )}
      </div>
    </div>
  );
}

/**
 * "It is live", said once, where the page now is.
 *
 * Not a modal: the admin has already confirmed the publish a screen ago,
 * and a second dialog would make them dismiss the same news twice. It sits
 * over the table it is talking about, carries the live link, and goes when
 * they close it or leave.
 */
function LiveToast({
  page,
  onClose,
}: {
  page: SitePage;
  onClose: () => void;
}) {
  const where =
    page.visibility?.showInHeader !== false
      ? `Listed in the ${
          page.surface === "residential" ? "Residential" : "Industrial"
        } header`
      : "Reachable by its link";

  return (
    <div
      role="status"
      className="fixed right-5 top-5 z-50 flex max-w-[360px] items-start gap-2.5 rounded-xl border border-slate-700 bg-[#141b2d] px-3.5 py-3 shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200"
    >
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />

      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-white">
          {localText(page.title)} is live
        </p>
        <p className="mt-0.5 text-[11px] font-normal leading-snug text-gray-400">
          {where}. {page.path}
        </p>
        <a
          href={page.path}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#fca311] transition-colors hover:text-[#ffb940]"
        >
          <span>View page</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss"
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

/** Operational empty state: small mark, one sentence, one action. */
function EmptyState({
  hasPages,
  onNew,
}: {
  hasPages: boolean;
  onNew: () => void;
}) {
  if (hasPages) {
    return (
      <p className="text-sm font-medium text-slate-500">
        No pages match these filters.
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-sm space-y-3">
      <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/70 bg-slate-50 text-slate-400">
        <FileText className="h-5 w-5" />
      </span>
      <p className="text-sm font-medium text-slate-600">
        No pages yet. Add the first one and it will appear here with its live
        path.
      </p>
      <button
        type="button"
        onClick={onNew}
        className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#fca311] px-4 text-xs font-bold text-slate-900 transition-colors hover:bg-[#e8950c] cursor-pointer"
      >
        <Plus className="h-3.5 w-3.5 stroke-[3]" />
        <span>New page</span>
      </button>
    </div>
  );
}
