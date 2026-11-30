"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  formatDate,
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

export default function WebsitePagesPage() {
  const {
    items: pages,
    loading,
    error,
  } = useCollection<SitePage>("/pages", { limit: 200, sort: "order path" });

  const [activeSurface, setActiveSurface] = useState<PageSurface>("main");
  const [typeFilter, setTypeFilter] = useState<PageType | "all">("all");
  const [search, setSearch] = useState("");
  const [showTypes, setShowTypes] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [newPage, setNewPage] = useState(false);
  const router = useRouter();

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
                onClick={() => setActiveSurface(key)}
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
              <thead>
                <tr className="border-b border-slate-100 bg-[#f8fafc]">
                  <th className="px-5 py-4 text-sm font-bold text-slate-900">Page</th>
                  <th className="px-3 py-4 text-sm font-bold text-slate-900">Type</th>
                  <th className="px-3 py-4 text-sm font-bold text-slate-900">Sections</th>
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
                          className="transition-colors duration-150 hover:bg-slate-50/60"
                        >
                          <td className="px-5 py-2.5">
                            <PageIdentity page={page} />
                          </td>

                          <td className="px-3 py-2.5">
                            <TypeCell page={page} />
                          </td>

                          <td className="px-3 py-2.5 text-sm font-normal tabular-nums text-slate-800">
                            {page.sections?.length ?? 0}
                          </td>

                          <td className="px-3 py-2.5">
                            <StatusPill status={page.status} />
                          </td>

                          <td className="px-3 py-2.5">
                            <span className="block whitespace-nowrap text-sm font-normal tabular-nums text-slate-800">
                              {formatDate(page.updatedAt)}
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
                    thumbnail={page.thumbnail ?? page.heroImage}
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
                <thead>
                  <tr className="border-b border-slate-100 bg-[#f8fafc]">
                    <th className="px-5 py-4 text-sm font-bold text-slate-900">Page</th>
                    <th className="px-3 py-4 text-sm font-bold text-slate-900">Type</th>
                    <th className="px-3 py-4 text-sm font-bold text-slate-900">Sections</th>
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

                        <td className="px-3 py-2.5 text-sm font-normal tabular-nums text-slate-800">
                          {page.sections?.length ?? 0} blocks
                        </td>

                        <td className="px-3 py-2.5">
                          <StatusPill status={page.status} />
                        </td>

                        <td className="px-3 py-2.5">
                          <span className="block whitespace-nowrap text-sm font-normal tabular-nums text-slate-800">
                            {formatDate(page.updatedAt)}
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

function PageIdentity({ page }: { page: SitePage }) {
  const image = page.thumbnail ?? page.heroImage;

  return (
    <Link
      href={`/dashboard/website-pages/${page._id}`}
      className="group flex items-center gap-3"
    >
      <span className="relative h-9 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200/60 bg-slate-100">
        {image?.url ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={fileUrl(image.thumbnailUrl || image.url)}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : null}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-bold text-slate-900 transition-colors group-hover:text-[#fca311]">
          {localText(page.title)}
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

      <div className="relative" ref={open ? menuRef : undefined}>
        <button
          onClick={onToggle}
          aria-label={`More actions for ${localText(page.title)}`}
          aria-expanded={open}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>

        {open && (
          <div className="absolute right-0 z-50 mt-1 w-44 space-y-0.5 rounded-xl border border-slate-100 bg-white p-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-100">
            <a
              href={page.path}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              View live page
            </a>
            <Link
              href={`/dashboard/website-pages/${page._id}?tab=seo`}
              className="block rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Edit SEO
            </Link>
          </div>
        )}
      </div>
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
