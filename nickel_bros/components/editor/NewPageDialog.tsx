"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Info,
  Loader2,
  Plus,
  X,
} from "lucide-react";
import { ApiError, api } from "@/lib/api";
import {
  PAGE_TEMPLATES,
  PageTemplateDef,
  pageTemplate,
  templateSections,
  templateSlots,
} from "@/lib/pageTemplates";
import { PageSectionData, sectionDef } from "@/lib/sections";
import {
  PageSurface,
  PageTemplate,
  PageType,
  SitePage,
  text as localText,
} from "@/lib/types";

/**
 * Making a page.
 *
 * The question an admin actually arrives with is not "what shall I call it"
 * but "like which one" — a new service page is the fifth service page. So
 * the flow asks for a starting point first and the name second, and the
 * starting point is what the right-hand summary keeps in view while the
 * name is typed.
 *
 * Everything decided here is editable afterwards under Page settings, which
 * is why the dialog stays two short questions rather than growing into the
 * settings screen in advance.
 */

const INPUT =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 transition-colors placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/10";

const LABEL = "mb-1.5 block text-xs font-bold text-slate-700";

const HINT = "mt-1.5 block text-[11px] font-normal leading-snug text-slate-500";

/** The two starting points that are not one of the library's templates. */
const DUPLICATE = "duplicate";
const BLANK = "blank";

/** Same order as the Website Pages tabs, so the choice reads the same way. */
const SURFACES: { key: PageSurface; label: string }[] = [
  { key: "main", label: "Main" },
  { key: "industrial", label: "Industrial" },
  { key: "residential", label: "Residential" },
];

const SURFACE_LABEL: Record<PageSurface, string> = {
  main: "Main",
  industrial: "Industrial",
  residential: "Residential",
};

/** Lower case, dashes, nothing a URL would have to escape. */
export function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Which part of the site a path belongs to.
 *
 * Read from the path rather than copied from the parent record: the admin
 * has just been shown the URL, and a page at /industrial/… appearing under
 * the Residential tab because of a field they cannot see would be the
 * screen disagreeing with itself.
 */
function surfaceOf(path: string): PageSurface {
  if (path.startsWith("/industrial")) return "industrial";
  if (path.startsWith("/residential")) return "residential";
  return "main";
}

export default function NewPageDialog({
  pages,
  defaultSurface,
  onClose,
  onCreated,
}: {
  /** Every existing page: the parent list, and what a clash is checked against. */
  pages: SitePage[];
  /** The tab the admin is looking at, which is where they probably mean. */
  defaultSurface: PageSurface;
  onClose: () => void;
  onCreated: (page: SitePage) => void;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  const [surface, setSurface] = useState<PageSurface>(defaultSurface);
  /** A template id, or one of the two starting points that is not one. */
  const [start, setStart] = useState<string>(PAGE_TEMPLATES[0].id);
  const [copyFrom, setCopyFrom] = useState("");

  const [title, setTitle] = useState("");
  const [handle, setHandle] = useState("");
  /* Once the handle has been edited by hand the name stops driving it: an
     admin who shortened the URL did not ask for it back. */
  const [handleEdited, setHandleEdited] = useState(false);
  const [parentId, setParentId] = useState("");
  /** Whether the finished page is listed in the menus it belongs to. */
  const [inMenu, setInMenu] = useState(true);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const content = useMemo(
    () => pages.filter((page) => page.pageType !== "global"),
    [pages]
  );
  /* A parent has to sit on the same part of the site, or the new page would
     take a path the chosen tab does not contain. */
  const parents = useMemo(
    () => content.filter((page) => page.surface === surface),
    [content, surface]
  );

  /* Escape closes it, as it does every other dialog the browser offers. */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  /* The site root the chosen tab implies, which is where a page with no
     parent lands. The main site has no prefix. */
  const root = surface === "main" ? "" : `/${surface}`;
  const parent = parents.find((page) => page._id === parentId);
  const prefix = parent ? `${parent.path}/` : `${root}/`;

  const template = pageTemplate(start);

  /*
   * A side's front page is the side itself.
   *
   * /industrial, not /industrial/something — the one address on that
   * half of the site the handle cannot spell, because the handle is
   * always a segment under the prefix. The template says whether this
   * is that page, so the dialog never has to guess it from a name
   * somebody typed.
   */
  const landing = Boolean(template?.landing) && surface !== "main" && !parent;
  const slug = landing ? surface : handle;
  const path = landing ? root : `${prefix}${handle}`;

  const clash = slug ? pages.find((page) => page.path === path) : undefined;
  const source = content.find((page) => page._id === copyFrom);

  /* What the page will be built from, whichever starting point was picked. */
  const slotNames: string[] = template
    ? templateSlots(template, surface).map((slot) => slot.name)
    : start === DUPLICATE && source
      ? (source.sections ?? []).map(
          (section, index) =>
            section.name?.trim() ||
            sectionDef(section.type ?? "")?.label ||
            `Section ${index + 1}`
        )
      : [];

  const ready =
    Boolean(title.trim()) &&
    Boolean(slug) &&
    !clash &&
    (start !== DUPLICATE || Boolean(source));

  const menuLabel = parent
    ? `Add to the ${localText(parent.title)} menu`
    : "Add to the main menu";
  const menuNote = parent
    ? `Appears in the ${SURFACE_LABEL[surface]} header under ${localText(
        parent.title
      )}, and in the footer.`
    : `Appears in the ${SURFACE_LABEL[surface]} header and in the footer.`;

  const create = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    try {
      const sections: PageSectionData[] =
        start === BLANK
          ? []
          : start === DUPLICATE
            ? ((source?.sections ?? []) as unknown as PageSectionData[])
            : templateSections(start, title.trim(), surface);

      const pageType: PageType =
        template?.pageType ?? source?.pageType ?? "content";

      const page = await api.post<SitePage>("/pages", {
        title: { en: title.trim() },
        /* The page keeps its own name. A slug is one segment and has to
           be unique across the whole site, so the long form — the path
           flattened — is held back for the day a name is already taken,
           which is how /industrial/news and /residential/news can both
           exist without either being called something it is not. */
        slug: pages.some((other) => other.slug === slug)
          ? slugify(path.replace(/^\//, "").replace(/\//g, "-"))
          : slug,
        path,
        handle: slug,
        parent: parent?._id ?? null,
        surface: surfaceOf(path),
        group: parent?.group ?? "",
        pageType,
        template: templateField(start, source),
        sections,
        /* Whether a page belongs in a menu is a decision, not a default to
           discover later — and it is the same pair of switches Page
           settings keeps, so nothing new is being introduced here. */
        visibility: { showInHeader: inMenu, showInFooter: inMenu },
        status: "draft",
      });
      onCreated(page);
    } catch (err) {
      setBusy(false);
      setError(
        err instanceof ApiError ? err.message : "Could not create the page."
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs animate-in fade-in duration-150">
      <form
        role="dialog"
        aria-modal="true"
        aria-label="New page"
        onSubmit={(e) => {
          e.preventDefault();
          if (step === 1) setStep(2);
          else void create();
        }}
        className={`flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150 ${
          step === 1 ? "max-w-[840px]" : "max-w-[760px]"
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div>
            <Steps step={step} />
            <h2 className="mt-2 text-base font-bold text-slate-900">
              {step === 1 ? "Choose a starting point" : "Page details"}
            </h2>
            <p className="mt-0.5 text-xs font-normal text-slate-500">
              {step === 1
                ? "Start from a template, copy an existing page, or start blank. Everything can be changed later."
                : "Name the page and choose where it lives. You can change these later in Page settings."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar">
          {step === 1 ? (
            <StartingPoints
              surface={surface}
              onSurface={(next) => {
                setSurface(next);
                /* The parent list is rebuilt for the new tab, so a parent
                   from the old one would quietly stay behind and build a
                   path that tab does not contain. */
                setParentId("");
              }}
              start={start}
              onStart={setStart}
              copyable={content}
            />
          ) : (
            <div className="grid gap-5 px-5 py-4 md:grid-cols-[1fr_250px]">
              <div className="space-y-4">
                <label className="block">
                  <span className={LABEL}>Page title</span>
                  <input
                    type="text"
                    value={title}
                    autoFocus
                    placeholder="Project Cargo"
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (!handleEdited) setHandle(slugify(e.target.value));
                    }}
                    className={INPUT}
                  />
                  <span className={HINT}>
                    Shown in the dashboard, the page switcher and the menus.
                  </span>
                </label>

                <label className="block">
                  <span className={LABEL}>URL</span>
                  {landing ? (
                    /* The front page of a side has one address and it is
                       not a choice, so it is shown rather than asked for. */
                    <span className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2.5 text-sm text-slate-500">
                      nickelbros.com{path}
                    </span>
                  ) : (
                    <span className="flex items-stretch overflow-hidden rounded-xl border border-slate-200 focus-within:border-slate-400">
                      <span className="flex shrink-0 items-center bg-slate-50 px-2.5 text-xs text-slate-500">
                        nickelbros.com{prefix}
                      </span>
                      <input
                        type="text"
                        value={handle}
                        placeholder="project-cargo"
                        onChange={(e) => {
                          setHandleEdited(true);
                          setHandle(slugify(e.target.value));
                        }}
                        className="min-w-0 flex-1 px-2.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
                      />
                    </span>
                  )}
                  {clash ? (
                    <span className="mt-1.5 block text-[11px] font-semibold leading-snug text-rose-600">
                      {localText(clash.title)} already uses that address. Pick
                      another.
                    </span>
                  ) : landing ? (
                    <span className={HINT}>
                      The front page of {SURFACE_LABEL[surface]}, which the
                      header&rsquo;s switch points at.
                    </span>
                  ) : (
                    <span className={HINT}>
                      Filled in from the title. Edit it if you need a
                      different address.
                    </span>
                  )}
                </label>

                <label className="block">
                  <span className={LABEL}>Parent page</span>
                  <select
                    value={parentId}
                    onChange={(e) => setParentId(e.target.value)}
                    className={`${INPUT} cursor-pointer`}
                  >
                    <option value="">
                      No parent — {SURFACE_LABEL[surface]} root
                    </option>
                    {parents.map((page) => (
                      <option key={page._id} value={page._id}>
                        {localText(page.title)}
                      </option>
                    ))}
                  </select>
                  <span className={HINT}>
                    Sets the breadcrumb and the URL folder.
                  </span>
                </label>

                <Switch
                  label={menuLabel}
                  note={menuNote}
                  on={inMenu}
                  onChange={setInMenu}
                />

                <p className="flex gap-2 rounded-xl border-l-2 border-l-amber-400 border-y border-r border-amber-200/70 bg-amber-50/70 px-3 py-2.5 text-[11px] font-medium leading-snug text-amber-900">
                  <Info className="mt-px h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <span>
                    New pages start as a draft. Nothing goes live until you
                    publish.
                  </span>
                </p>

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
                  >
                    {error}
                  </p>
                )}
              </div>

              <StartingFrom
                template={template}
                surface={surface}
                start={start}
                source={source}
                pages={content}
                onCopyFrom={setCopyFrom}
                slotNames={slotNames}
                onChange={() => setStep(1)}
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/60 px-5 py-3.5">
          {step === 1 ? (
            <p className="max-w-[48ch] text-[11px] font-normal leading-snug text-slate-500">
              Templates are made from the section library. Sections can be
              added, removed or reordered after.
            </p>
          ) : (
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
          )}

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={step === 2 && (!ready || busy)}
              aria-busy={busy}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#fca311] px-4 text-xs font-bold text-slate-900 transition-colors hover:bg-[#e8950c] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>
                {step === 1 ? "Continue" : busy ? "Creating…" : "Create page"}
              </span>
              {step === 1 && <ArrowRight className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ */

/** Which `template` value the page record carries, for Page settings. */
function templateField(start: string, source?: SitePage): PageTemplate {
  if (start === DUPLICATE) return source?.template ?? "standard";
  if (start === BLANK) return "standard";
  const template = pageTemplate(start);
  return ((template?.stored ?? template?.id) as PageTemplate) ?? "standard";
}

function Steps({ step }: { step: 1 | 2 }) {
  return (
    <ol className="flex items-center gap-1.5">
      {([1, 2] as const).map((n) => (
        <li
          key={n}
          aria-current={step === n ? "step" : undefined}
          className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
            step === n
              ? "bg-[#fca311] text-slate-900"
              : "bg-slate-100 text-slate-500"
          }`}
        >
          Step {n}
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------ */
/* Step 1                                                              */
/* ------------------------------------------------------------------ */

function StartingPoints({
  surface,
  onSurface,
  start,
  onStart,
  copyable,
}: {
  surface: PageSurface;
  onSurface: (next: PageSurface) => void;
  start: string;
  onStart: (id: string) => void;
  copyable: SitePage[];
}) {
  const available = PAGE_TEMPLATES.filter(
    (t) => t.surfaces === null || t.surfaces.includes(surface)
  );

  return (
    <div className="space-y-4 px-5 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-bold text-slate-700">Site</span>
        <div className="flex items-center gap-1 rounded-xl border border-slate-200/60 bg-slate-100/80 p-1">
          {SURFACES.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => onSurface(key)}
              aria-pressed={surface === key}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 cursor-pointer ${
                surface === key
                  ? "border border-slate-200/60 bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:bg-white/60 hover:text-slate-800"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="text-[11px] font-normal text-slate-500">
          Sets which header the page wears, and where it is listed.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {available.map((t) => (
          <StartCard
            key={t.id}
            picked={start === t.id}
            onPick={() => onStart(t.id)}
            title={t.label}
            badge={`${t.slots.length} sections`}
            description={t.description}
            art={
              <TemplateThumb
                slots={templateSlots(t, surface).map((s) => s.type)}
              />
            }
          />
        ))}

        <StartCard
          picked={start === DUPLICATE}
          onPick={() => onStart(DUPLICATE)}
          title="Duplicate a page"
          badge={`${copyable.length} pages`}
          description="Copy any existing page, then change the content."
          art={<PlainThumb icon={Copy} />}
        />

        <StartCard
          picked={start === BLANK}
          onPick={() => onStart(BLANK)}
          title="Blank page"
          badge="0 sections"
          description="Start empty and add sections from the library."
          art={<PlainThumb icon={Plus} />}
        />
      </div>
    </div>
  );
}

function StartCard({
  picked,
  onPick,
  title,
  badge,
  description,
  art,
}: {
  picked: boolean;
  onPick: () => void;
  title: string;
  badge: string;
  description: string;
  art: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={picked}
      className={`flex flex-col gap-2 rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
        picked
          ? "border-[#fca311] bg-[#fffaf1] ring-1 ring-[#fca311]/40"
          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
      }`}
    >
      <span className="relative block h-[118px] w-full overflow-hidden rounded-lg">
        {art}
        {picked && (
          <span className="absolute right-1.5 top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#fca311] text-slate-900 shadow">
            <Check className="h-3 w-3 stroke-[3]" />
          </span>
        )}
      </span>

      <span className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] font-bold text-slate-900">{title}</span>
        <span className="shrink-0 text-[11px] font-semibold text-slate-500">
          {badge}
        </span>
      </span>
      <span className="block text-[11px] font-normal leading-snug text-slate-500">
        {description}
      </span>
    </button>
  );
}

function PlainThumb({
  icon: Icon,
}: {
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <span className="flex h-full w-full items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-400">
      <Icon className="h-5 w-5" />
    </span>
  );
}

/**
 * The template, drawn.
 *
 * A wireframe rather than a screenshot, for the same reason the section
 * library uses one: it is generated from the slot list, so a template that
 * gains or loses a section cannot go on showing a picture of the old one.
 *
 * Each slot draws its own shape rather than a generic bar — four templates
 * that differ only in how many grey stripes they have tell the admin
 * nothing, and the whole point of a thumbnail is telling them apart.
 */
function TemplateThumb({ slots }: { slots: string[] }) {
  const total = slots.reduce((sum, type) => sum + WEIGHT(type), 0) || 1;

  return (
    <span className="flex h-full w-full flex-col gap-[2px] overflow-hidden rounded-lg bg-[#0f1115] p-1.5">
      {slots.map((type, index) => (
        <span
          key={index}
          style={{ flexGrow: WEIGHT(type) / total }}
          className={`flex min-h-[5px] items-center gap-[3px] overflow-hidden rounded-[2px] px-1.5 ${
            type === "cta_banner" || type === "logo_strip"
              ? "bg-[#fca311]"
              : type === "hero"
                ? "bg-linear-to-br from-slate-600 to-slate-800"
                : "bg-[#1b1f28]"
          }`}
        >
          <Wireframe type={type} />
        </span>
      ))}
    </span>
  );
}

/** How much of the thumbnail a slot takes, roughly as it renders live. */
const WEIGHT = (type: string) =>
  type === "hero"
    ? 3
    : type === "cta_banner" || type === "logo_strip" || type === "tag_list"
      ? 1
      : 2;

/** The marks inside one band: enough shape to recognise the layout. */
function Wireframe({ type }: { type: string }) {
  const bar = (w: string, tone = "bg-white/35") => (
    <span className={`block h-[3px] rounded-full ${tone}`} style={{ width: w }} />
  );

  switch (type) {
    case "hero":
      return (
        <span className="flex w-full flex-col gap-[3px]">
          {bar("58%", "bg-white/70")}
          {bar("40%")}
          <span className="mt-[2px] block h-[5px] w-[22%] rounded-[2px] bg-[#fca311]" />
        </span>
      );

    case "logo_strip":
      return (
        <span className="flex w-full items-center gap-[4px]">
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className="h-[4px] flex-1 rounded-full bg-slate-900/40"
            />
          ))}
        </span>
      );

    case "cta_banner":
      return (
        <span className="flex w-full items-center justify-between gap-2">
          {bar("46%", "bg-slate-900/45")}
          <span className="block h-[5px] w-[18%] shrink-0 rounded-[2px] bg-slate-900/70" />
        </span>
      );

    /* Numbers side by side — the one layout that is nothing but columns. */
    case "stats_band":
      return (
        <span className="flex w-full items-center gap-[4px]">
          {[0, 1, 2].map((i) => (
            <span key={i} className="flex flex-1 flex-col gap-[2px]">
              <span className="block h-[4px] w-[70%] rounded-[1px] bg-[#fca311]/80" />
              <span className="block h-[2px] w-full rounded-full bg-white/25" />
            </span>
          ))}
        </span>
      );

    case "case_studies":
      return (
        <span className="flex w-full items-stretch gap-[4px]">
          <span className="h-[70%] flex-1 self-center rounded-[2px] bg-white/25" />
          <span className="h-[70%] flex-1 self-center rounded-[2px] bg-[#fca311]/55" />
        </span>
      );

    case "feature_grid":
      return (
        <span className="flex w-full items-center gap-[3px]">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="h-[8px] flex-1 rounded-[2px] border border-white/20"
            />
          ))}
        </span>
      );

    case "tag_list":
      return (
        <span className="flex w-full items-center gap-[3px]">
          {["22%", "16%", "26%", "18%"].map((w, i) => (
            <span
              key={i}
              style={{ width: w }}
              className="block h-[4px] rounded-full border border-white/30"
            />
          ))}
        </span>
      );

    /* Heading on the left, the list it introduces on the right. */
    case "bullet_list":
    case "service_links":
      return (
        <span className="flex w-full items-center gap-2">
          <span className="flex-1">{bar("80%", "bg-white/55")}</span>
          <span className="flex flex-1 flex-col gap-[2px]">
            {bar("100%", "bg-white/25")}
            {bar("85%", "bg-white/25")}
            {bar("92%", "bg-white/25")}
          </span>
        </span>
      );

    default:
      return (
        <span className="flex w-full flex-col gap-[2px]">
          {bar("70%", "bg-white/45")}
          {bar("90%", "bg-white/25")}
        </span>
      );
  }
}

/* ------------------------------------------------------------------ */
/* Step 2                                                              */
/* ------------------------------------------------------------------ */

/** What the page is being built from, kept in view while it is named. */
function StartingFrom({
  template,
  surface,
  start,
  source,
  pages,
  onCopyFrom,
  slotNames,
  onChange,
}: {
  template?: PageTemplateDef;
  surface: PageSurface;
  start: string;
  source?: SitePage;
  pages: SitePage[];
  onCopyFrom: (id: string) => void;
  slotNames: string[];
  onChange: () => void;
}) {
  return (
    <aside className="h-fit space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
      <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
        Starting from
      </h3>

      {template && (
        <span className="block h-[92px] w-full">
          <TemplateThumb
            slots={templateSlots(template, surface).map((s) => s.type)}
          />
        </span>
      )}

      <p className="text-[13px] font-bold text-slate-900">
        {template
          ? `${template.label} template`
          : start === DUPLICATE
            ? "A copy of another page"
            : "Blank page"}
      </p>

      {start === DUPLICATE && (
        <label className="block">
          <span className="mb-1 block text-[11px] font-bold text-slate-600">
            Page to copy
          </span>
          <select
            value={source?._id ?? ""}
            onChange={(e) => onCopyFrom(e.target.value)}
            className="w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-800 focus:border-slate-400 focus:outline-none"
          >
            <option value="">Choose a page…</option>
            {pages.map((page) => (
              <option key={page._id} value={page._id}>
                {localText(page.title)} · {page.sections?.length ?? 0}
              </option>
            ))}
          </select>
        </label>
      )}

      {start === BLANK ? (
        <p className="text-[11px] font-normal leading-snug text-slate-500">
          The page opens empty, with only the shared header and footer. You
          pick its first section in the editor.
        </p>
      ) : slotNames.length > 0 ? (
        <ul className="space-y-1">
          {slotNames.map((name, index) => (
            <li
              key={index}
              className="flex items-center gap-1.5 text-[11px] font-medium text-slate-700"
            >
              <Check className="h-3 w-3 shrink-0 text-emerald-600" />
              <span className="truncate">{name}</span>
            </li>
          ))}
        </ul>
      ) : start === DUPLICATE ? (
        <p className="text-[11px] font-normal leading-snug text-slate-500">
          Choose the page to copy. Its sections and their content come
          across; its URL and menu entries do not.
        </p>
      ) : null}

      <button
        type="button"
        onClick={onChange}
        className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
      >
        Change template
      </button>
    </aside>
  );
}

function Switch({
  label,
  note,
  on,
  onChange,
}: {
  label: string;
  note: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold text-slate-800">
          {label}
        </span>
        <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">
          {note}
        </span>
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
