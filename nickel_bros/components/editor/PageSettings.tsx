"use client";

import React from "react";
import {
  Calendar,
  ChevronRight,
  Clock,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Info,
  Link2,
  MapPin,
  Search,
  Share2,
  Trash2,
} from "lucide-react";
import { fileUrl } from "@/lib/api";
import {
  FileRef,
  Localized,
  PAGE_TEMPLATE_LABELS,
  PageTemplate,
  SitePage,
  text as localText,
} from "@/lib/types";

/**
 * The "Page settings" half of the editor.
 *
 * Everything about a page that is not its sections: where it lives, how it
 * reads on Google, what a shared link looks like, and who can find it. Each
 * view pairs a preview with the fields that drive it — the preview is the
 * point, because none of these surfaces are visible from the admin otherwise.
 */

export type SettingsView = "general" | "seo" | "social" | "visibility";

export const SETTINGS_VIEWS: {
  id: SettingsView;
  label: string;
  note: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "general", label: "General", note: "Title, URL and status", Icon: FileText },
  { id: "seo", label: "SEO & search", note: "How the page shows on Google", Icon: Search },
  { id: "social", label: "Social sharing", note: "Image and text for link previews", Icon: Share2 },
  { id: "visibility", label: "Visibility", note: "Menus, scheduling and access", Icon: Eye },
];

const SITE = "nickelbros.com";

const INPUT =
  "w-full rounded-[5px] border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-800 transition-colors placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/10";
const LABEL = "mb-1.5 block text-[11px] font-bold text-slate-600";

/** Patch shape: a shallow merge onto the page record. */
export type PagePatch = Partial<SitePage>;

const one = (value: Localized | undefined) => localText(value ?? { en: "" });
const loc = (value: string): Localized => ({ en: value });

/* ------------------------------------------------------------------ */
/* Left: the four views                                                */
/* ------------------------------------------------------------------ */

export function SettingsNav({
  view,
  onSelect,
}: {
  view: SettingsView;
  onSelect: (view: SettingsView) => void;
}) {
  return (
    <ul className="space-y-0.5 p-3">
      {SETTINGS_VIEWS.map(({ id, label, note, Icon }) => {
        const active = id === view;
        return (
          <li key={id}>
            <button
              type="button"
              onClick={() => onSelect(id)}
              aria-current={active ? "page" : undefined}
              className={`flex w-full items-center gap-2 rounded-[5px] px-2 py-2 text-left transition-colors cursor-pointer ${
                active
                  ? "bg-[#fff4e0] ring-1 ring-[#fca311]/40"
                  : "hover:bg-slate-100"
              }`}
            >
              <Icon
                className={`h-3.5 w-3.5 shrink-0 ${
                  active ? "text-[#b36f06]" : "text-slate-400"
                }`}
                aria-hidden
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold text-slate-800">
                  {label}
                </span>
                <span className="block truncate text-[11px] font-normal text-slate-500">
                  {note}
                </span>
              </span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Centre: the previews                                                */
/* ------------------------------------------------------------------ */

export function SettingsPreview({
  view,
  page,
  pages,
  heroImage,
  heroText,
}: {
  view: SettingsView;
  page: SitePage;
  /** Every page, for the breadcrumb and the menu preview. */
  pages: SitePage[];
  heroImage?: FileRef | null;
  /** First paragraph of the hero, which pre-fills the search snippet. */
  heroText: string;
}) {
  const title = localText(page.title) || "Untitled page";
  const metaTitle = one(page.seo?.metaTitle) || `${title} | Nickel Bros`;
  const metaDescription = one(page.seo?.metaDescription) || heroText;
  const shareImage = page.social?.image ?? heroImage ?? null;
  const useSeo = page.social?.useSeoText !== false;
  const shareTitle = useSeo ? metaTitle : page.social?.title || metaTitle;
  const shareText = useSeo
    ? metaDescription
    : page.social?.description || metaDescription;

  return (
    <div className="mx-auto max-w-[560px] rounded-lg border border-slate-200 bg-white p-6">
      {view === "general" && (
        <GeneralPreview page={page} pages={pages} heroImage={heroImage} />
      )}

      {view === "seo" && (
        <>
          <PreviewLabel>Search result preview</PreviewLabel>
          <div className="rounded-lg border border-slate-200 p-4">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 text-[8px] font-extrabold text-slate-700">
                NB
              </span>
              <span>
                <span className="block text-xs font-medium text-slate-800">
                  Nickel Bros
                </span>
                <span className="block text-[11px] text-slate-500">
                  https://{SITE} › {pathParts(page).join(" › ")}
                </span>
              </span>
            </div>
            {/* Google's own blue, because anything else would be a lie. */}
            <p className="mt-2 text-lg leading-snug text-[#1a0dab]">
              {metaTitle}
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
              {metaDescription}
            </p>
          </div>

          <Notice>
            The URL handle is edited under General. The description is
            pre-filled from the hero text and can be changed.
          </Notice>
        </>
      )}

      {view === "social" && (
        <>
          <PreviewLabel>LinkedIn / Facebook preview</PreviewLabel>
          <div className="overflow-hidden rounded-lg border border-slate-200">
            <span className="block aspect-[1200/630] bg-slate-100">
              {shareImage?.url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={fileUrl(shareImage.url)}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : null}
            </span>
            <span className="block bg-slate-50 px-4 py-3">
              <span className="block text-[11px] uppercase tracking-wide text-slate-500">
                {SITE}
              </span>
              <span className="mt-0.5 block text-sm font-bold text-slate-900">
                {shareTitle}
              </span>
              <span className="mt-0.5 block text-xs leading-relaxed text-slate-600">
                {shareText}
              </span>
            </span>
          </div>

          <PreviewLabel className="mt-6">Chat message preview</PreviewLabel>
          <div className="flex gap-3 rounded-lg bg-sky-50 p-3">
            <span className="h-12 w-16 shrink-0 overflow-hidden rounded bg-slate-200">
              {shareImage?.url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={fileUrl(shareImage.thumbnailUrl || shareImage.url)}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : null}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-semibold text-slate-900">
                {shareTitle}
              </span>
              <span className="block text-[11px] text-slate-500">{SITE}</span>
            </span>
          </div>
        </>
      )}

      {view === "visibility" && <VisibilityPreview page={page} pages={pages} />}
    </div>
  );
}

function PreviewLabel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={`mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 ${className}`}
    >
      {children}
    </p>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-3 flex items-start gap-2 rounded-[5px] border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-snug text-amber-900">
      <Info className="mt-px h-3.5 w-3.5 shrink-0 text-amber-500" />
      <span>{children}</span>
    </p>
  );
}

/** `services › heavy-lift-installation` from a stored path. */
const pathParts = (page: SitePage) =>
  (page.path ?? "/").split("/").filter(Boolean);

function GeneralPreview({
  page,
  pages,
  heroImage,
}: {
  page: SitePage;
  pages: SitePage[];
  heroImage?: FileRef | null;
}) {
  const image = page.thumbnail ?? heroImage ?? null;
  const parentId =
    typeof page.parent === "string" ? page.parent : page.parent?._id;
  const parent = pages.find((p) => p._id === parentId);
  const sections = page.sections?.length ?? 0;
  const live = page.status === "published";

  return (
    <>
      <PreviewLabel>Page summary</PreviewLabel>
      <div className="flex gap-4">
        <span className="h-[86px] w-[130px] shrink-0 overflow-hidden rounded bg-slate-100">
          {image?.url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={fileUrl(image.thumbnailUrl || image.url)}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : null}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block text-lg font-bold text-slate-900">
            {localText(page.title) || "Untitled page"}
          </span>
          <span className="mt-0.5 block truncate text-xs text-slate-500">
            {SITE}
            {page.path}
          </span>
          <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500">
            <span
              className={`inline-flex items-center gap-1 font-semibold ${
                live ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  live ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {live ? "Published" : "Draft"}
            </span>
            <span>·</span>
            <span>
              {sections} section{sections === 1 ? "" : "s"}
            </span>
            <span>·</span>
            <span>
              {PAGE_TEMPLATE_LABELS[page.template ?? "standard"]} template
            </span>
          </span>
          <span className="mt-1.5 block text-[11px] text-slate-500">
            {editedLine(page)}
          </span>
        </span>
      </div>

      <PreviewLabel className="mt-7">Breadcrumb on the site</PreviewLabel>
      <nav className="flex flex-wrap items-center gap-1.5 rounded-[5px] border border-slate-200 px-3 py-2.5 text-xs text-slate-500">
        <span>Home</span>
        {parent && (
          <>
            <ChevronRight className="h-3 w-3 text-slate-300" />
            <span>{localText(parent.title)}</span>
          </>
        )}
        <ChevronRight className="h-3 w-3 text-slate-300" />
        <span className="font-semibold text-slate-900">
          {localText(page.title) || "Untitled page"}
        </span>
      </nav>
    </>
  );
}

function editedLine(page: SitePage) {
  const who =
    typeof page.updatedBy === "object" && page.updatedBy
      ? page.updatedBy.name
      : null;
  const when = page.updatedAt
    ? new Date(page.updatedAt).toLocaleDateString("en-CA", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;
  if (!when) return "Not edited yet";
  return `Last edited ${when}${who ? ` by ${who}` : ""}`;
}

/**
 * Where the page actually appears.
 *
 * Toggling "show in header menu" is otherwise a leap of faith — this draws
 * the menu it lands in and points at the row.
 */
function VisibilityPreview({
  page,
  pages,
}: {
  page: SitePage;
  pages: SitePage[];
}) {
  const parentId =
    typeof page.parent === "string" ? page.parent : page.parent?._id;
  const parent = pages.find((p) => p._id === parentId);
  const label = page.visibility?.menuLabel || localText(page.title);

  const siblings = pages.filter((p) => {
    const id = typeof p.parent === "string" ? p.parent : p.parent?._id;
    return parentId ? id === parentId : false;
  });
  const shown = siblings.length > 0 ? siblings : [page];
  const inHeader = page.visibility?.showInHeader !== false;
  const inFooter = page.visibility?.showInFooter !== false;

  return (
    <>
      <PreviewLabel>Header menu</PreviewLabel>
      <div className="inline-flex items-center gap-4 rounded bg-[#0f1115] px-4 py-2.5 text-[11px] font-semibold text-white/70">
        <span className="text-white">
          {parent ? localText(parent.title) : "Menu"} ▾
        </span>
        <span>Our Work ▾</span>
        <span>Resources ▾</span>
        <span>News</span>
      </div>

      <div className="mt-1 inline-block min-w-[180px] rounded border border-slate-200 bg-white p-1.5 shadow-sm">
        {inHeader ? (
          shown.map((item) => {
            const self = item._id === page._id;
            return (
              <span
                key={item._id}
                className={`block rounded px-2 py-1.5 text-xs ${
                  self
                    ? "bg-[#fff4e0] font-bold text-slate-900 ring-1 ring-[#fca311]"
                    : "text-slate-600"
                }`}
              >
                {self ? label : localText(item.title)}
              </span>
            );
          })
        ) : (
          <span className="block px-2 py-1.5 text-xs italic text-slate-400">
            Not listed in this menu
          </span>
        )}
      </div>

      <PreviewLabel className="mt-7">Footer · Industrial column</PreviewLabel>
      <div className="inline-block min-w-[200px] rounded bg-[#0f1115] p-4">
        <span className="block text-[10px] font-bold uppercase tracking-wider text-[#fca311]">
          {parent ? localText(parent.title) : "Industrial"}
        </span>
        <span className="mt-2 block space-y-1">
          {inFooter ? (
            shown.map((item) => {
              const self = item._id === page._id;
              return (
                <span
                  key={item._id}
                  className={`block rounded px-1.5 py-0.5 text-xs ${
                    self
                      ? "text-white ring-1 ring-[#fca311]"
                      : "text-white/45"
                  }`}
                >
                  {self ? label : localText(item.title)}
                </span>
              );
            })
          ) : (
            <span className="block text-xs italic text-white/35">
              Not listed in the footer
            </span>
          )}
        </span>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Right: the fields                                                   */
/* ------------------------------------------------------------------ */

export function SettingsFields({
  view,
  page,
  pages,
  heroText,
  onChange,
  onDuplicate,
  onUnpublish,
  onDelete,
}: {
  view: SettingsView;
  page: SitePage;
  pages: SitePage[];
  heroText: string;
  onChange: (patch: PagePatch) => void;
  onDuplicate: () => void;
  onUnpublish: () => void;
  onDelete: () => void;
}) {
  const parentId =
    typeof page.parent === "string" ? page.parent : (page.parent?._id ?? "");
  const parent = pages.find((p) => p._id === parentId);
  const prefix = parent ? `${parent.path}/` : "/";

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-200/80 px-4 py-3">
        <h2 className="truncate text-sm font-bold text-slate-900">
          {SETTINGS_VIEWS.find((v) => v.id === view)?.label}
        </h2>
        <p className="truncate text-[11px] font-normal text-slate-500">
          Page settings · {localText(page.title) || "Untitled page"}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {view === "general" && (
          <>
            <Section title="Page details">
              <label className="block">
                <span className={LABEL}>Page title</span>
                <input
                  type="text"
                  value={localText(page.title)}
                  onChange={(e) => onChange({ title: loc(e.target.value) })}
                  className={INPUT}
                />
                <Hint>Used in the dashboard, page switcher and menus.</Hint>
              </label>

              <label className="block">
                <span className={LABEL}>URL handle</span>
                <span className="flex items-stretch overflow-hidden rounded-[5px] border border-slate-200">
                  <span className="flex shrink-0 items-center bg-slate-50 px-2 text-[11px] text-slate-500">
                    {prefix}
                  </span>
                  <input
                    type="text"
                    value={page.handle || pathParts(page).slice(-1)[0] || ""}
                    onChange={(e) => {
                      const handle = slugify(e.target.value);
                      onChange({ handle, path: `${prefix}${handle}` });
                    }}
                    className="min-w-0 flex-1 px-2 py-2 text-[13px] text-slate-800 focus:outline-none"
                  />
                </span>
                <Hint>
                  Changing it adds a redirect from the old URL automatically.
                </Hint>
              </label>

              <label className="block">
                <span className={LABEL}>Parent page</span>
                <select
                  value={parentId}
                  onChange={(e) => {
                    const next = pages.find((p) => p._id === e.target.value);
                    const handle =
                      page.handle || pathParts(page).slice(-1)[0] || "";
                    onChange({
                      parent: e.target.value || null,
                      path: `${next ? `${next.path}/` : "/"}${handle}`,
                    });
                  }}
                  className={`${INPUT} cursor-pointer`}
                >
                  <option value="">No parent — site root</option>
                  {pages
                    .filter((p) => p._id !== page._id && p.pageType !== "global")
                    .map((p) => (
                      <option key={p._id} value={p._id}>
                        {localText(p.title)}
                      </option>
                    ))}
                </select>
              </label>
            </Section>

            <Section title="Status">
              <div>
                <span className={LABEL}>Page status</span>
                <Segmented
                  value={page.status === "published" ? "published" : "draft"}
                  options={[
                    { value: "published", label: "Published" },
                    { value: "draft", label: "Draft" },
                  ]}
                  onChange={(v) =>
                    onChange({ status: v as SitePage["status"] })
                  }
                />
                <Hint>{publishedLine(page)}</Hint>
              </div>

              <label className="block">
                <span className={LABEL}>Page template</span>
                <select
                  value={page.template ?? "standard"}
                  onChange={(e) =>
                    onChange({ template: e.target.value as PageTemplate })
                  }
                  className={`${INPUT} cursor-pointer`}
                >
                  {Object.entries(PAGE_TEMPLATE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <Hint>Decides which layouts show in Add section.</Hint>
              </label>
            </Section>

            <Section title="Page actions">
              <div className="flex flex-wrap gap-2">
                <ActionButton Icon={Copy} onClick={onDuplicate}>
                  Duplicate
                </ActionButton>
                {/* Only where it means something: a draft has nothing to
                    take down, and offering it anyway makes the admin work
                    out which of three buttons is real. */}
                {page.status === "published" && (
                  <ActionButton Icon={EyeOff} onClick={onUnpublish}>
                    Unpublish
                  </ActionButton>
                )}
                <ActionButton Icon={Trash2} tone="danger" onClick={onDelete}>
                  Delete
                </ActionButton>
              </div>
            </Section>
          </>
        )}

        {view === "seo" && (
          <>
            <Section title="Search listing">
              <label className="block">
                <span className="mb-1.5 flex items-baseline justify-between">
                  <span className={`${LABEL} mb-0`}>Meta title</span>
                  <Counter
                    used={one(page.seo?.metaTitle).length}
                    max={60}
                  />
                </span>
                <input
                  type="text"
                  value={one(page.seo?.metaTitle)}
                  placeholder={`${localText(page.title)} | Nickel Bros`}
                  onChange={(e) =>
                    onChange({
                      seo: { ...page.seo, metaTitle: loc(e.target.value) },
                    })
                  }
                  className={INPUT}
                />
              </label>

              <label className="block">
                <span className="mb-1.5 flex items-baseline justify-between">
                  <span className={`${LABEL} mb-0`}>Meta description</span>
                  <Counter
                    used={(one(page.seo?.metaDescription) || heroText).length}
                    max={160}
                  />
                </span>
                <textarea
                  rows={3}
                  value={one(page.seo?.metaDescription)}
                  placeholder={heroText}
                  onChange={(e) =>
                    onChange({
                      seo: {
                        ...page.seo,
                        metaDescription: loc(e.target.value),
                      },
                    })
                  }
                  className={`${INPUT} resize-y`}
                />
              </label>
            </Section>

            <Section title="Indexing">
              <Toggle
                label="Hide page from search engines"
                note="Google won't list the page while it's on."
                on={Boolean(page.seo?.noIndex)}
                onChange={(on) =>
                  onChange({ seo: { ...page.seo, noIndex: on } })
                }
              />
            </Section>
          </>
        )}

        {view === "social" && (
          <>
            <Section title="Share image">
              <div>
                <span className={LABEL}>Image</span>
                <ShareImage
                  value={page.social?.image ?? null}
                  onChange={(image) =>
                    onChange({ social: { ...page.social, image: image ?? undefined } })
                  }
                />
                <Hint>Falls back to the hero image if left empty.</Hint>
              </div>
            </Section>

            <Section title="Share text">
              <Toggle
                label="Use the SEO title and description"
                note="Turn on to reuse the search listing text."
                on={page.social?.useSeoText !== false}
                onChange={(on) =>
                  onChange({ social: { ...page.social, useSeoText: on } })
                }
              />

              {page.social?.useSeoText === false && (
                <>
                  <label className="block">
                    <span className={LABEL}>Share title</span>
                    <input
                      type="text"
                      value={page.social?.title ?? ""}
                      onChange={(e) =>
                        onChange({
                          social: { ...page.social, title: e.target.value },
                        })
                      }
                      className={INPUT}
                    />
                  </label>

                  <label className="block">
                    <span className={LABEL}>Share description</span>
                    <textarea
                      rows={3}
                      value={page.social?.description ?? ""}
                      onChange={(e) =>
                        onChange({
                          social: {
                            ...page.social,
                            description: e.target.value,
                          },
                        })
                      }
                      className={`${INPUT} resize-y`}
                    />
                  </label>
                </>
              )}
            </Section>
          </>
        )}

        {view === "visibility" && (
          <>
            <Section title="Menus">
              <Toggle
                label="Show in header menu"
                note={
                  parent
                    ? `Listed under ${localText(parent.title)}.`
                    : "Listed in the top level."
                }
                on={page.visibility?.showInHeader !== false}
                onChange={(on) =>
                  onChange({
                    visibility: { ...page.visibility, showInHeader: on },
                  })
                }
              />

              <label className="block">
                <span className={LABEL}>Menu label</span>
                <input
                  type="text"
                  value={page.visibility?.menuLabel ?? ""}
                  placeholder={localText(page.title)}
                  onChange={(e) =>
                    onChange({
                      visibility: {
                        ...page.visibility,
                        menuLabel: e.target.value,
                      },
                    })
                  }
                  className={INPUT}
                />
              </label>

              <Toggle
                label="Show in footer"
                note={
                  parent
                    ? `Listed in the ${localText(parent.title)} column.`
                    : "Listed in the footer."
                }
                on={page.visibility?.showInFooter !== false}
                onChange={(on) =>
                  onChange({
                    visibility: { ...page.visibility, showInFooter: on },
                  })
                }
              />
            </Section>

            <Section title="Scheduled publishing">
              <div>
                <span className={LABEL}>Publish draft changes</span>
                <Segmented
                  value={page.schedule?.mode ?? "manual"}
                  options={[
                    { value: "manual", label: "Publish manually" },
                    { value: "schedule", label: "Schedule" },
                  ]}
                  onChange={(v) =>
                    onChange({
                      schedule: {
                        ...page.schedule,
                        mode: v as "manual" | "schedule",
                      },
                    })
                  }
                />
              </div>

              {page.schedule?.mode === "schedule" && (
                <>
                  <label className="block">
                    <span className={LABEL}>Date</span>
                    <span className="flex items-stretch overflow-hidden rounded-[5px] border border-slate-200">
                      <span className="flex shrink-0 items-center pl-2.5 text-slate-400">
                        <Calendar className="h-3.5 w-3.5" />
                      </span>
                      <input
                        type="date"
                        value={datePart(page.schedule?.at)}
                        onChange={(e) =>
                          onChange({
                            schedule: {
                              ...page.schedule,
                              at: combine(e.target.value, timePart(page.schedule?.at)),
                            },
                          })
                        }
                        className="min-w-0 flex-1 px-2 py-2 text-[13px] text-slate-800 focus:outline-none"
                      />
                    </span>
                  </label>

                  <label className="block">
                    <span className={LABEL}>Time</span>
                    <span className="flex items-stretch overflow-hidden rounded-[5px] border border-slate-200">
                      <span className="flex shrink-0 items-center pl-2.5 text-slate-400">
                        <Clock className="h-3.5 w-3.5" />
                      </span>
                      <input
                        type="time"
                        value={timePart(page.schedule?.at)}
                        onChange={(e) =>
                          onChange({
                            schedule: {
                              ...page.schedule,
                              at: combine(datePart(page.schedule?.at), e.target.value),
                            },
                          })
                        }
                        className="min-w-0 flex-1 px-2 py-2 text-[13px] text-slate-800 focus:outline-none"
                      />
                      <span className="flex shrink-0 items-center pr-2.5 text-[11px] text-slate-500">
                        Pacific
                      </span>
                    </span>
                  </label>
                </>
              )}
            </Section>

            <Section title="Access">
              <Toggle
                label="Unlisted"
                note="Hidden from menus and search, but still opens by direct link."
                on={Boolean(page.visibility?.unlisted)}
                onChange={(on) =>
                  onChange({
                    visibility: { ...page.visibility, unlisted: on },
                  })
                }
              />
            </Section>
          </>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small parts                                                         */
/* ------------------------------------------------------------------ */

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-b border-slate-200/70 px-4 py-3">
      <h3 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
        {title}
      </h3>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Hint({ children }: { children: React.ReactNode }) {
  return (
    <span className="mt-1 block text-[11px] font-normal leading-snug text-slate-500">
      {children}
    </span>
  );
}

function Counter({ used, max }: { used: number; max: number }) {
  const over = used > max;
  return (
    <span
      className={`text-[11px] font-semibold tabular-nums ${
        over ? "text-rose-600" : "text-slate-400"
      }`}
    >
      {used} / {max}
    </span>
  );
}

function Segmented({
  value,
  options,
  onChange,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-1.5 rounded-[5px] border border-slate-200 bg-slate-50 p-1">
      {options.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={`rounded-[4px] px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              active
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function Toggle({
  label,
  note,
  on,
  onChange,
}: {
  label: string;
  note?: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold text-slate-800">
          {label}
        </span>
        {note && (
          <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">
            {note}
          </span>
        )}
      </span>

      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={() => onChange(!on)}
        className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
          on ? "bg-sky-500" : "bg-slate-200"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
            on ? "translate-x-[18px]" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}

function ActionButton({
  Icon,
  children,
  onClick,
  tone = "default",
}: {
  Icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  onClick: () => void;
  tone?: "default" | "danger";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-8 items-center gap-1.5 rounded-[5px] border px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
        tone === "danger"
          ? "border-rose-200 bg-white text-rose-600 hover:bg-rose-50"
          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
      {children}
    </button>
  );
}

/** The share image, which has a recommended size worth naming. */
function ShareImage({
  value,
  onChange,
}: {
  value: FileRef | null;
  onChange: (value: FileRef | null) => void;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [size, setSize] = React.useState<string | null>(null);

  return (
    <div className="flex items-center gap-2.5 rounded-[5px] border border-slate-200 bg-white p-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const { uploadFiles, toFileRef } = await import("@/lib/upload");
          const [asset] = await uploadFiles([file]);
          if (asset) onChange(toFileRef(asset));
          if (inputRef.current) inputRef.current.value = "";
        }}
        className="hidden"
      />

      <span className="h-10 w-14 shrink-0 overflow-hidden rounded border border-slate-200/70 bg-slate-100">
        {value?.url ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={fileUrl(value.thumbnailUrl || value.url)}
            alt=""
            onLoad={(e) =>
              setSize(
                `${e.currentTarget.naturalWidth} × ${e.currentTarget.naturalHeight}`
              )
            }
            className="h-full w-full object-cover"
          />
        ) : null}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold text-slate-800">
          {value?.url
            ? decodeURIComponent(value.url.split("/").pop() ?? "")
            : "Nothing selected"}
        </span>
        <span className="block truncate text-[11px] text-slate-500">
          {value?.url ? (size ?? "Image") : "Recommended 1200 × 630"}
        </span>
      </span>

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="inline-flex h-8 shrink-0 items-center rounded-[5px] border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
      >
        {value?.url ? "Change" : "Choose"}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function publishedLine(page: SitePage) {
  if (page.status !== "published") return "Not published yet.";
  const who =
    typeof page.updatedBy === "object" && page.updatedBy
      ? page.updatedBy.name
      : null;
  const when = page.publishedAt
    ? new Date(page.publishedAt).toLocaleDateString("en-CA", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;
  return when
    ? `Last published ${when}${who ? ` by ${who}` : ""}`
    : "Published.";
}

/** Lower case, letters, digits and single hyphens — what a URL can carry. */
function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");
}

const datePart = (iso?: string) => (iso ? iso.slice(0, 10) : "");
const timePart = (iso?: string) => (iso ? iso.slice(11, 16) : "09:00");
const combine = (date: string, time: string) =>
  date ? new Date(`${date}T${time || "09:00"}`).toISOString() : undefined;

/* Re-exported so the editor can show the same icons in its own chrome. */
export { Globe, Link2, MapPin };
