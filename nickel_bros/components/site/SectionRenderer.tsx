"use client";

import React from "react";
import { ArrowRight, Check, ChevronDown, Download } from "lucide-react";
import { fileUrl } from "@/lib/api";
import { FileRef, House, Project } from "@/lib/types";
import { ItemRecord } from "@/lib/itemPreview";
import { LinkValue, PageSectionData } from "@/lib/sections";
import { ICONS, IconValue, isUploadedIcon } from "@/lib/icons";
import { projectsByIds, useProjects } from "@/lib/portfolio";
import { text as localText } from "@/lib/types";

/**
 * How the public site renders each section.
 *
 * These live in the admin for now because nickelbros.com has no front end
 * yet; the editor's preview is only honest if it draws the same components
 * the site will. When the site is built, this is the module both import.
 *
 * Nickel Bros runs dark: near-black ground, one amber accent, heavy
 * condensed headings over wide photography. Grouping is done with hairline
 * borders rather than shadows, and every breakpoint here is a container
 * query so the editor's 390px frame tells the truth inside a 1440px screen.
 */

const INK = "#0f1115";
const AMBER = "#fca311";

const str = (value: unknown): string =>
  typeof value === "string" ? value : "";

const ref = (value: unknown): FileRef | null =>
  value && typeof value === "object" && "url" in (value as FileRef)
    ? (value as FileRef)
    : null;

const link = (value: unknown): LinkValue =>
  value && typeof value === "object" ? (value as LinkValue) : { mode: "page" };

const rows = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? (value as Record<string, unknown>[]) : [];

/**
 * The dashed outline on the row being edited.
 *
 * Blue, where section selection is amber: two different things are being
 * pointed at, and one accent for both would make the card look like another
 * selected section.
 */
const itemOutline = (index: number, active: number | null) =>
  index === active
    ? "outline-2 outline-dashed outline-offset-2 outline-sky-400"
    : "";

/**
 * Image left or image right, as one rule.
 *
 * Every split section offers the same switch, so the order lives here rather
 * than in each renderer — otherwise "left" would drift into meaning something
 * slightly different in each one.
 */
const imageFirst = (data: Record<string, unknown>) =>
  str(data.imagePosition) === "left";

interface SectionProps {
  data: Record<string, unknown>;
  /** Which repeater row the panel has open, if this section is selected. */
  activeItem?: number | null;
  /**
   * The record an item template is being previewed with. Only item-scoped
   * sections read it; everything else is page content and ignores it.
   */
  record?: ItemRecord | null;
}

/** Section headings use the brand display face, like the rest of the site. */
const Display = ({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <h2 className={`font-display leading-[1.08] tracking-tight ${className}`}>
    {children}
  </h2>
);

const Eyebrow = ({ children }: { children: React.ReactNode }) =>
  children ? (
    <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-white/55">
      {children}
    </span>
  ) : null;

function ActionButton({
  label,
  action,
  tone = "amber",
}: {
  label: string;
  action: LinkValue;
  tone?: "amber" | "ink";
}) {
  if (!label) return null;
  const downloads = action.mode === "file";

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-[5px] px-5 py-3 text-sm font-bold ${
        tone === "amber"
          ? "bg-[#fca311] text-slate-900"
          : "bg-slate-900 text-white"
      }`}
    >
      <span>{label}</span>
      {downloads ? (
        <Download className="h-4 w-4" />
      ) : (
        <ArrowRight className="h-4 w-4" />
      )}
    </span>
  );
}

/**
 * An icon as the site draws it: glyph on the amber tile.
 *
 * The tile is fixed, not a per-card setting. Letting each card pick its own
 * tile colour is the fastest route to a page that looks assembled.
 */
function CardIcon({ value }: { value: IconValue }) {
  const Icon = !isUploadedIcon(value) && value ? ICONS[String(value)] : undefined;

  /*
   * Nothing chosen draws nothing. A solid amber square with no glyph in it
   * reads as a deliberate mark rather than an empty slot, and this component
   * is what the live site will use — the panel is where the slot belongs.
   */
  if (!value) return null;

  return (
    <span
      className="mb-3 inline-flex h-9 w-9 items-center justify-center"
      style={{ background: AMBER }}
    >
      {isUploadedIcon(value) ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={fileUrl(value.url)}
          alt=""
          className="h-[18px] w-[18px] object-contain"
        />
      ) : Icon ? (
        <Icon className="h-[18px] w-[18px] text-slate-900" />
      ) : null}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Sections                                                            */
/* ------------------------------------------------------------------ */

function Hero({ data }: SectionProps) {
  const image = ref(data.backgroundImage);
  const overlay = typeof data.overlay === "number" ? data.overlay : 40;

  return (
    <section className="relative isolate overflow-hidden" style={{ background: INK }}>
      {image?.url ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={fileUrl(image.url)}
          alt={image.alt ?? ""}
          className="absolute inset-0 -z-10 h-full w-full object-cover"
        />
      ) : null}

      {/* The overlay is what keeps the headline readable over any photo. */}
      <div
        className="absolute inset-0 -z-10 bg-black"
        style={{ opacity: overlay / 100 }}
      />

      <div className="px-6 py-14 @2xl/page:px-10 @2xl/page:py-20">
        <div className="max-w-[34ch] space-y-4">
          <Eyebrow>{str(data.eyebrow)}</Eyebrow>
          <Display className="text-3xl font-extrabold text-white @2xl/page:text-4xl">
            {str(data.heading) || "Untitled heading"}
          </Display>
          {str(data.body) && (
            <div
              className="max-w-[52ch] text-sm leading-relaxed text-white/70 [&_a]:text-[#fca311]"
              dangerouslySetInnerHTML={{ __html: str(data.body) }}
            />
          )}
          <div className="pt-2">
            <ActionButton
              label={str(data.buttonLabel)}
              action={link(data.buttonAction)}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function FeatureGrid({ data, activeItem = null }: SectionProps) {
  const items = rows(data.items);
  const solid = str(data.cardStyle) === "solid";

  return (
    <section
      className="px-6 py-12 @2xl/page:px-10 @2xl/page:py-16"
      style={{ background: INK }}
    >
      <Eyebrow>{str(data.eyebrow)}</Eyebrow>
      <Display className="mt-3 text-3xl font-extrabold text-white">
        {str(data.heading) || "Untitled heading"}
      </Display>

      {items.length > 0 && (
        <div className="mt-8 grid gap-4 @md/page:grid-cols-2 @3xl/page:grid-cols-4">
          {items.map((item, index) => (
            <div
              key={index}
              /* A hairline, not a shadow — the site groups with borders. */
              className={`p-5 ${
                solid
                  ? "bg-white/[0.07]"
                  : "border border-white/10 bg-white/[0.03]"
              } ${itemOutline(index, activeItem)}`}
            >
              <CardIcon value={item.icon as IconValue} />
              <span className="block text-sm font-bold text-white">
                {str(item.title) || "Card title"}
              </span>
              <span className="mt-1.5 block text-xs leading-relaxed text-white/55">
                {str(item.body)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function TextImage({ data }: SectionProps) {
  const image = ref(data.image);
  const first = imageFirst(data);

  return (
    <section className="grid @2xl/page:grid-cols-2" style={{ background: INK }}>
      <div
        className={`flex flex-col justify-center gap-3 px-6 py-12 @2xl/page:px-10 @2xl/page:py-16 ${
          first ? "@2xl/page:order-2" : ""
        }`}
      >
        <Eyebrow>{str(data.eyebrow)}</Eyebrow>
        <Display className="text-2xl font-extrabold text-white @2xl/page:text-3xl">
          {str(data.heading) || "Untitled heading"}
        </Display>
        {str(data.body) && (
          <div
            className="max-w-[48ch] text-sm leading-relaxed text-white/65 [&_a]:text-[#fca311]"
            dangerouslySetInnerHTML={{ __html: str(data.body) }}
          />
        )}
      </div>

      <Photo image={image} className={first ? "@2xl/page:order-1" : ""} />
    </section>
  );
}

/** The photo half of a split section. */
function Photo({
  image,
  className = "",
  minHeight = "min-h-[240px]",
}: {
  image: FileRef | null;
  className?: string;
  minHeight?: string;
}) {
  return (
    <div className={`relative ${minHeight} bg-white/[0.06] ${className}`}>
      {image?.url ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={fileUrl(image.url)}
          alt={image.alt ?? ""}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : null}
    </div>
  );
}

function RichTextBlock({ data }: SectionProps) {
  return (
    <section
      className="px-6 py-12 @2xl/page:px-10 @2xl/page:py-16"
      style={{ background: INK }}
    >
      {str(data.heading) && (
        <Display className="text-2xl font-extrabold text-white @2xl/page:text-3xl">
          {str(data.heading)}
        </Display>
      )}
      {/* 68ch keeps the measure readable; full-width body copy does not. */}
      <div
        className="mt-4 max-w-[68ch] text-sm leading-relaxed text-white/70 [&_a]:text-[#fca311] [&_h3]:mt-6 [&_h3]:font-bold [&_h3]:text-white [&_li]:ml-4 [&_li]:list-disc [&_p]:mb-3"
        dangerouslySetInnerHTML={{ __html: str(data.body) }}
      />
    </section>
  );
}

function ChecklistColumns({ data, activeItem = null }: SectionProps) {
  const columns = rows(data.columns);
  const image = ref(data.image);

  return (
    <section style={{ background: INK }}>
      {/* The intro sits on amber beside the photo; the columns below on ink. */}
      <div className="grid @2xl/page:grid-cols-2">
        <div
          className={`flex flex-col justify-center gap-3 px-6 py-10 @2xl/page:px-10 @2xl/page:py-12 ${
            imageFirst(data) ? "@2xl/page:order-2" : ""
          }`}
          style={{ background: AMBER }}
        >
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-900/60">
            {str(data.eyebrow)}
          </span>
          <Display className="text-2xl font-extrabold text-slate-900 @2xl/page:text-3xl">
            {str(data.heading) || "Untitled heading"}
          </Display>
          {str(data.body) && (
            <div
              className="max-w-[46ch] text-sm leading-relaxed text-slate-900/70 [&_a]:underline"
              dangerouslySetInnerHTML={{ __html: str(data.body) }}
            />
          )}
        </div>

        <Photo
          image={image}
          minHeight="min-h-[200px]"
          className={imageFirst(data) ? "@2xl/page:order-1" : ""}
        />
      </div>

      {columns.length > 0 && (
        <div className="grid gap-4 px-6 py-10 @md/page:grid-cols-2 @3xl/page:grid-cols-3 @2xl/page:px-10 @2xl/page:py-12">
          {columns.map((column, index) => {
            const items = rows(column.items);
            return (
              <div
                key={index}
                className={`border border-white/10 bg-white/[0.03] p-5 ${itemOutline(
                  index,
                  activeItem
                )}`}
              >
                <CardIcon value={column.icon as IconValue} />
                <span className="block text-xs font-bold uppercase tracking-[0.14em] text-white">
                  {str(column.title) || "Column"}
                </span>

                <ul className="mt-3 space-y-2">
                  {items.map((item, i) => (
                    <li
                      key={i}
                      className="flex gap-2 text-xs leading-relaxed text-white/65"
                    >
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#fca311]" />
                      <span>{str(item.text)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function TagList({ data, activeItem = null }: SectionProps) {
  const tags = rows(data.tags);

  return (
    <section
      className="px-6 py-10 @2xl/page:px-10 @2xl/page:py-14"
      style={{ background: INK }}
    >
      <Display className="text-2xl font-extrabold text-white">
        {str(data.heading) || "Untitled heading"}
      </Display>

      <div className="mt-5 flex flex-wrap gap-2">
        {tags.map((tag, index) => (
          <span
            key={index}
            className={`border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/75 ${itemOutline(
              index,
              activeItem
            )}`}
          >
            {str(tag.label) || "Tag"}
          </span>
        ))}
      </div>
    </section>
  );
}

/**
 * The proof band.
 *
 * It is one strip rather than a section with its own heading block: the
 * logos are the claim, and anything else competing with them makes the
 * claim weaker. The ground is a choice because partner logos arrive on
 * white and some pages need the strip to sit back rather than shout.
 */
function LogoStrip({ data, activeItem = null }: SectionProps) {
  const logos = rows(data.logos);
  const tone = str(data.background) || "amber";
  const dark = tone === "ink";

  const ground =
    tone === "amber" ? AMBER : tone === "ink" ? "#141b2d" : "#e9edf1";

  return (
    <section
      className="flex flex-wrap items-center gap-x-10 gap-y-5 px-6 py-5 @2xl/page:px-10"
      style={{ background: ground }}
    >
      <div className="shrink-0">
        <span
          className={`block text-[10px] font-bold uppercase tracking-[0.18em] ${
            dark ? "text-white/50" : "text-slate-900/55"
          }`}
        >
          {str(data.eyebrow)}
        </span>
        <span
          className={`block text-sm font-bold ${
            dark ? "text-white" : "text-slate-900"
          }`}
        >
          {str(data.heading)}
        </span>
      </div>

      {logos.length > 0 && (
        <div className="flex flex-1 flex-wrap items-center justify-end gap-x-7 gap-y-4">
          {logos.map((logo, index) => {
            const file = ref(logo.image);
            return (
              <span
                key={index}
                className={`inline-flex h-6 items-center ${itemOutline(
                  index,
                  activeItem
                )}`}
              >
                {file?.url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={fileUrl(file.url)}
                    alt={str(logo.alt) || str(logo.name)}
                    className="h-full w-auto object-contain"
                  />
                ) : (
                  <span
                    className={`text-xs font-bold uppercase tracking-wider ${
                      dark ? "text-white/45" : "text-slate-900/45"
                    }`}
                  >
                    {str(logo.name) || "Logo"}
                  </span>
                )}
              </span>
            );
          })}
        </div>
      )}
    </section>
  );
}

/**
 * Case studies, either linked to Industrial Portfolio or typed in by hand.
 *
 * Linked is the default and the point: the image, title and summary are read
 * live from the project, so renaming it there renames it here.
 */
function CaseStudies({ data, activeItem = null }: SectionProps) {
  const { projects } = useProjects();
  const manual = str(data.cardSource) === "manual";
  const linkText = str(data.linkText) || "READ MORE";
  const side = str(data.imageSide) || "alternate";
  const allDark = str(data.cardColours) === "dark";

  const cards = manual
    ? rows(data.cards).map((card) => ({
        eyebrow: "",
        title: str(card.title),
        challenge: str(card.summary),
        solution: "",
        image: ref(card.image),
      }))
    : projectsByIds(projects, data.projects).map((project) => ({
        eyebrow: [project.client, project.year].filter(Boolean).join(" · "),
        title: localText(project.title),
        challenge: localText(project.challenge) || localText(project.excerpt),
        solution: localText(project.solution),
        image: project.thumbnail ?? null,
      }));

  return (
    <section style={{ background: INK }}>
      {(str(data.eyebrow) || str(data.heading)) && (
        <div className="px-6 pb-2 pt-12 @2xl/page:px-10 @2xl/page:pt-16">
          <Eyebrow>{str(data.eyebrow)}</Eyebrow>
          <Display className="mt-3 text-2xl font-extrabold text-white @2xl/page:text-3xl">
            {str(data.heading) || "Untitled heading"}
          </Display>
        </div>
      )}

      {cards.length === 0 ? (
        <p className="mx-6 my-8 border border-dashed border-white/15 px-6 py-8 text-center text-xs font-medium text-white/40 @2xl/page:mx-10">
          {manual
            ? "No cards yet."
            : "No projects linked yet. Pick them from Industrial Portfolio."}
        </p>
      ) : (
        /*
         * A project is a photo and a story, so each one takes two cells of a
         * two-column grid. Alternating which cell the photo lands in is what
         * keeps a run of them from reading as a list of identical tiles.
         */
        <div className="mt-6 grid @2xl/page:grid-cols-2">
          {cards.map((card, index) => {
            const photoFirst =
              side === "left" ||
              (side === "alternate" && index % 2 === 0);
            const amber = !allDark && index % 2 === 1;

            return (
              <React.Fragment key={index}>
                <Photo
                  image={card.image}
                  minHeight="min-h-[220px]"
                  className={photoFirst ? "" : "@2xl/page:order-2"}
                />
                <div
                  className={`flex flex-col justify-center gap-3 px-6 py-10 @2xl/page:px-9 ${
                    photoFirst ? "" : "@2xl/page:order-1"
                  } ${itemOutline(index, activeItem)}`}
                  style={{ background: amber ? AMBER : "#15181d" }}
                >
                  {card.eyebrow && (
                    <span
                      className={`block text-[10px] font-bold uppercase tracking-[0.16em] ${
                        amber ? "text-slate-900/55" : "text-white/45"
                      }`}
                    >
                      {card.eyebrow}
                    </span>
                  )}

                  <Display
                    className={`text-xl font-extrabold @2xl/page:text-2xl ${
                      amber ? "text-slate-900" : "text-white"
                    }`}
                  >
                    {card.title || "Untitled project"}
                  </Display>

                  {card.challenge && (
                    <CardNote
                      label="Challenge:"
                      text={card.challenge}
                      amber={amber}
                    />
                  )}
                  {card.solution && (
                    <CardNote
                      label="Solution:"
                      text={card.solution}
                      amber={amber}
                    />
                  )}

                  <span
                    className={`mt-1 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
                      amber ? "text-slate-900" : "text-[#fca311]"
                    }`}
                  >
                    {linkText}
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      )}
    </section>
  );
}

/** A labelled paragraph on a case-study card. */
function CardNote({
  label,
  text,
  amber,
}: {
  label: string;
  text: string;
  amber: boolean;
}) {
  return (
    <p
      className={`text-xs leading-relaxed ${
        amber ? "text-slate-900/75" : "text-white/55"
      }`}
    >
      <span className="font-bold">{label} </span>
      {text}
    </p>
  );
}

function SplitCta({ data }: SectionProps) {
  const image = ref(data.image);

  const first = imageFirst(data);

  return (
    <section className="grid @2xl/page:grid-cols-2">
      <div
        className={`flex flex-col justify-center gap-4 px-6 py-12 @2xl/page:px-10 @2xl/page:py-14 ${
          first ? "@2xl/page:order-2" : ""
        }`}
        style={{ background: AMBER }}
      >
        <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-900/60">
          {str(data.eyebrow)}
        </span>
        <Display className="text-3xl font-extrabold text-slate-900">
          {str(data.heading) || "Untitled heading"}
        </Display>
        {str(data.body) && (
          <p className="max-w-[46ch] text-sm leading-relaxed text-slate-900/70">
            {str(data.body)}
          </p>
        )}
        <div className="pt-1">
          <ActionButton
            label={str(data.buttonLabel)}
            action={link(data.buttonAction)}
            tone="ink"
          />
        </div>
      </div>

      <Photo
        image={image}
        minHeight="min-h-[260px]"
        className={first ? "@2xl/page:order-1" : ""}
      />
    </section>
  );
}

/**
 * The site header.
 *
 * Two rows, because the navigation carries two different jobs: who you are
 * and where you are (logo, tagline, surface switch) above what you can do
 * (the menu and the call to action).
 */
function SiteHeader({ data, activeItem = null }: SectionProps) {
  const logo = ref(data.logo);
  const menu = rows(data.menu);
  const topLinks = rows(data.topLinks);

  return (
    <header style={{ background: INK }}>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 pt-3">
        <span className="flex h-9 shrink-0 items-center bg-white px-2.5">
          {logo?.url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={fileUrl(logo.url)} alt="" className="h-6 w-auto" />
          ) : (
            <span className="text-[11px] font-extrabold leading-tight text-slate-900">
              NICKEL
              <br />
              BROS
            </span>
          )}
        </span>

        {str(data.tagline) && (
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/55">
            {str(data.tagline)}
          </span>
        )}

        <span className="ml-auto flex flex-wrap items-center gap-4">
          {topLinks.map((link, index) => (
            <span
              key={index}
              className={`text-[11px] font-medium text-white/60 ${itemOutline(
                index,
                activeItem
              )}`}
            >
              {str(link.label) || "Link"}
            </span>
          ))}

          {/* The surface switch: one side lit, so the current one is obvious. */}
          {(str(data.switchIndustrial) || str(data.switchResidential)) && (
            <span className="inline-flex overflow-hidden rounded-[3px]">
              <span className="bg-[#fca311] px-3 py-1 text-[11px] font-bold text-slate-900">
                {str(data.switchIndustrial) || "Industrial"}
              </span>
              <span className="bg-white px-3 py-1 text-[11px] font-bold text-slate-900">
                {str(data.switchResidential) || "Residential"}
              </span>
            </span>
          )}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 pb-3 pt-2">
        <nav className="flex flex-wrap items-center gap-x-5 gap-y-1">
          {menu.map((item, index) => {
            const dropdown = str(item.kind) !== "link";
            return (
              <span
                key={index}
                className={`inline-flex items-center gap-1 text-xs font-semibold text-white/75 ${itemOutline(
                  index,
                  activeItem
                )}`}
              >
                {str(item.label) || "Menu item"}
                {dropdown && (
                  <ChevronDown className="h-3 w-3 text-white/45" aria-hidden />
                )}
              </span>
            );
          })}
        </nav>

        <span className="ml-auto">
          <ActionButton
            label={str(data.ctaLabel)}
            action={link(data.ctaAction)}
          />
        </span>
      </div>
    </header>
  );
}

/**
 * The site footer.
 *
 * Contact first, because that is what a visitor who scrolled this far is
 * after; the link columns and offices below it; the legal line last.
 */
function SiteFooter({ data, activeItem = null }: SectionProps) {
  const columns = rows(data.columns);
  const offices = rows(data.offices);
  const social = rows(data.social);

  return (
    <footer
      className="px-6 py-10 @2xl/page:px-10 @2xl/page:py-12"
      style={{ background: "#0a0c0f" }}
    >
      <div className="flex flex-wrap items-start justify-between gap-6 border-b border-white/10 pb-6">
        <div>
          <span className="block font-display text-xl font-extrabold tracking-tight text-white">
            NICKEL BROS
          </span>
          <p className="mt-1 max-w-[40ch] text-[11px] leading-relaxed text-white/50">
            {str(data.tagline)}
          </p>
        </div>

        <div className="text-right">
          <span className="block text-sm font-bold text-white">
            {str(data.phone)}
          </span>
          <span className="mt-0.5 block text-[11px] font-semibold text-[#fca311]">
            {str(data.email)}
          </span>
        </div>
      </div>

      <div className="mt-7 grid gap-8 @md/page:grid-cols-2 @3xl/page:grid-cols-4">
        {columns.map((column, index) => (
          <div key={index} className={itemOutline(index, activeItem)}>
            <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#fca311]">
              {str(column.title) || "Column"}
            </span>
            <ul className="mt-3 space-y-1.5">
              {rows(column.links).map((entry, i) => (
                <li key={i} className="text-[11px] leading-relaxed text-white/50">
                  {str(entry.label) || "Link"}
                </li>
              ))}
            </ul>
          </div>
        ))}

        {offices.length > 0 && (
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#fca311]">
              Office locations
            </span>
            <ul className="mt-3 space-y-2.5">
              {offices.map((office, index) => (
                <li
                  key={index}
                  className="text-[11px] leading-relaxed text-white/50"
                >
                  <span className="block font-semibold text-white/80">
                    {str(office.name) || "Location"}
                  </span>
                  <span className="block whitespace-pre-line">
                    {str(office.address)}
                  </span>
                  {str(office.phone) && (
                    <span className="block">{str(office.phone)}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
        <p className="text-[11px] text-white/40">{str(data.legal)}</p>
        <p className="flex flex-wrap items-center gap-5">
          {social.map((item, index) => (
            <span
              key={index}
              className="text-[10px] font-bold uppercase tracking-wider text-white/45"
            >
              {str(item.network) || "Network"}
            </span>
          ))}
        </p>
      </div>
    </footer>
  );
}

/**
 * The amber-dotted list every page uses for its "what this covers" block.
 *
 * It is one component rather than two copies because the list appears with a
 * photo and without one, and a tick that sat differently in each would be a
 * second list style nobody chose.
 */
function Bullets({
  items,
  activeItem,
  tone = "dark",
}: {
  items: Record<string, unknown>[];
  activeItem: number | null;
  tone?: "dark" | "light";
}) {
  if (items.length === 0) return null;

  return (
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li
          key={index}
          className={`flex items-start gap-2.5 text-sm leading-relaxed ${
            tone === "dark" ? "text-white/80" : "text-slate-700"
          } ${itemOutline(index, activeItem)}`}
        >
          <span
            className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ background: AMBER }}
            aria-hidden
          />
          <span>{str(item.text) || "Bullet point"}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Heading on one side, the detail on the other.
 *
 * The split is the point: a heading this size above a paragraph would push
 * the list below the fold, and the two columns let the claim and its proof
 * be read in one look.
 */
function BulletList({ data, activeItem = null }: SectionProps) {
  return (
    <section
      className="grid gap-6 px-6 py-12 @2xl/page:grid-cols-2 @2xl/page:gap-12 @2xl/page:px-10 @2xl/page:py-16"
      style={{ background: INK }}
    >
      <div>
        <Eyebrow>{str(data.eyebrow)}</Eyebrow>
        <Display className="mt-3 text-2xl font-extrabold text-white @2xl/page:text-3xl">
          {str(data.heading) || "Untitled heading"}
        </Display>
      </div>

      <div className="space-y-5">
        {str(data.body) && (
          <div
            className="max-w-[52ch] text-sm leading-relaxed text-white/60 [&_a]:text-[#fca311]"
            dangerouslySetInnerHTML={{ __html: str(data.body) }}
          />
        )}
        <Bullets items={rows(data.bullets)} activeItem={activeItem} />
      </div>
    </section>
  );
}

function ImageBullets({ data, activeItem = null }: SectionProps) {
  const first = imageFirst(data);

  return (
    <section className="grid @2xl/page:grid-cols-2" style={{ background: INK }}>
      <Photo
        image={ref(data.image)}
        minHeight="min-h-[260px]"
        className={first ? "" : "@2xl/page:order-2"}
      />

      <div
        className={`flex flex-col justify-center gap-4 px-6 py-12 @2xl/page:px-10 @2xl/page:py-14 ${
          first ? "" : "@2xl/page:order-1"
        }`}
      >
        <Eyebrow>{str(data.eyebrow)}</Eyebrow>
        <Display className="text-2xl font-extrabold text-white @2xl/page:text-3xl">
          {str(data.heading) || "Untitled heading"}
        </Display>
        {str(data.body) && (
          <div
            className="max-w-[52ch] text-sm leading-relaxed text-white/60 [&_a]:text-[#fca311]"
            dangerouslySetInnerHTML={{ __html: str(data.body) }}
          />
        )}
        <Bullets items={rows(data.bullets)} activeItem={activeItem} />
      </div>
    </section>
  );
}

/**
 * A heading, a way through to the full list, and the numbers from one job.
 *
 * The numbers are the section: they are set on one row with hairlines
 * between so they read as a set of measurements rather than three sentences
 * that happen to start with a figure.
 */
function StatsBand({ data, activeItem = null }: SectionProps) {
  const stats = rows(data.stats);

  return (
    <section
      className="px-6 py-12 @2xl/page:px-10 @2xl/page:py-14"
      style={{ background: INK }}
    >
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <Eyebrow>{str(data.eyebrow)}</Eyebrow>
          <Display className="mt-3 max-w-[22ch] text-2xl font-extrabold text-white @2xl/page:text-3xl">
            {str(data.heading) || "Untitled heading"}
          </Display>
        </div>

        {str(data.buttonLabel) && (
          <span className="inline-flex items-center gap-2 rounded-[5px] border border-white/20 px-4 py-2.5 text-xs font-bold text-white">
            {str(data.buttonLabel)}
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        )}
      </div>

      {stats.length > 0 && (
        <div className="mt-8 grid gap-px border-t border-white/10 pt-6 @md/page:grid-cols-2 @3xl/page:grid-cols-4">
          {stats.map((stat, index) => (
            <div
              key={index}
              className={`px-0 @md/page:px-5 @md/page:first:pl-0 ${
                index > 0 ? "@md/page:border-l @md/page:border-white/10" : ""
              } ${itemOutline(index, activeItem)}`}
            >
              <span className="block font-display text-2xl font-extrabold tracking-tight text-white @2xl/page:text-3xl">
                {str(stat.value) || "0"}
              </span>
              <span className="mt-1 block max-w-[24ch] text-[11px] leading-relaxed text-white/45">
                {str(stat.label)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/**
 * Where to go next.
 *
 * Each link is a full-width row with a rule under it rather than a button:
 * these are three equal destinations, and three buttons in a column would
 * ask the reader to choose before they have read them.
 */
function ServiceLinks({ data, activeItem = null }: SectionProps) {
  const links = rows(data.links);

  return (
    <section
      className="grid gap-6 px-6 py-12 @2xl/page:grid-cols-2 @2xl/page:gap-12 @2xl/page:px-10 @2xl/page:py-16"
      style={{ background: INK }}
    >
      <div>
        <Eyebrow>{str(data.eyebrow)}</Eyebrow>
        <Display className="mt-3 text-2xl font-extrabold text-white @2xl/page:text-3xl">
          {str(data.heading) || "Untitled heading"}
        </Display>
      </div>

      <ul className="self-center">
        {links.length === 0 && (
          <li className="border border-dashed border-white/15 px-5 py-6 text-center text-xs font-medium text-white/40">
            No links yet.
          </li>
        )}
        {links.map((item, index) => (
          <li
            key={index}
            className={`flex items-center justify-between gap-4 border-b border-white/15 py-3.5 ${itemOutline(
              index,
              activeItem
            )}`}
          >
            <span className="text-sm font-semibold text-white">
              {str(item.label) || str(item.page) || "Untitled link"}
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-white/50" />
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * One line, set larger than the paragraph it came out of.
 *
 * The statement is optional because not every block has a line worth
 * pulling; a pull-quote that is only there to fill the slot reads as
 * decoration and the reader learns to skip the next one.
 */
function HighlightStatement({ data }: SectionProps) {
  const show = data.showHighlight !== false;
  const statement = str(data.statement);

  return (
    <section
      className="grid gap-6 px-6 py-12 @2xl/page:grid-cols-2 @2xl/page:gap-12 @2xl/page:px-10 @2xl/page:py-16"
      style={{ background: INK }}
    >
      <div>
        <Eyebrow>{str(data.eyebrow)}</Eyebrow>
        <Display className="mt-3 text-2xl font-extrabold text-white @2xl/page:text-3xl">
          {str(data.heading) || "Untitled heading"}
        </Display>
      </div>

      <div className="space-y-6">
        {str(data.body) && (
          <div
            className="max-w-[54ch] text-sm leading-relaxed text-white/60 [&_a]:text-[#fca311]"
            dangerouslySetInnerHTML={{ __html: str(data.body) }}
          />
        )}

        {show && statement && (
          <p className="max-w-[40ch] text-lg font-semibold leading-snug text-white @2xl/page:text-xl">
            {statement}
          </p>
        )}
      </div>
    </section>
  );
}

/**
 * The closing band.
 *
 * One question and one button, full width, so the page ends on a decision
 * rather than trailing off.
 */
function CtaBanner({ data }: SectionProps) {
  const dark = str(data.background) === "ink";

  return (
    <section
      className="flex flex-wrap items-center justify-between gap-6 px-6 py-10 @2xl/page:px-10 @2xl/page:py-12"
      style={{ background: dark ? "#141b2d" : AMBER }}
    >
      <div>
        <span
          className={`block text-[10px] font-bold uppercase tracking-[0.18em] ${
            dark ? "text-white/50" : "text-slate-900/55"
          }`}
        >
          {str(data.eyebrow)}
        </span>
        <Display
          className={`mt-2 max-w-[26ch] text-2xl font-extrabold @2xl/page:text-3xl ${
            dark ? "text-white" : "text-slate-900"
          }`}
        >
          {str(data.heading) || "Untitled heading"}
        </Display>
        {str(data.subtext) && (
          <p
            className={`mt-2 text-sm ${
              dark ? "text-white/60" : "text-slate-900/65"
            }`}
          >
            {str(data.subtext)}
          </p>
        )}
      </div>

      <ActionButton
        label={str(data.buttonLabel)}
        action={{ mode: "page", href: str(data.buttonLink) }}
        tone={dark ? "amber" : "ink"}
      />
    </section>
  );
}

/**
 * Coverage: what it says, beside where it is.
 *
 * The notes sit on a light panel rather than the page's ink, because a map
 * is already a light image and running the text dark beside it would make
 * the section read as two unrelated halves.
 */
function MapCoverage({ data, activeItem = null }: SectionProps) {
  const blocks = rows(data.blocks);
  const map = ref(data.map);

  return (
    <section className="grid @2xl/page:grid-cols-2">
      <div className="flex flex-col justify-center gap-5 bg-[#e9edf1] px-6 py-12 @2xl/page:px-10 @2xl/page:py-14">
        <div>
          <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
            {str(data.eyebrow)}
          </span>
          <Display className="mt-2 text-2xl font-extrabold text-slate-900 @2xl/page:text-3xl">
            {str(data.heading) || "Untitled heading"}
          </Display>
        </div>

        {blocks.map((block, index) => (
          <div
            key={index}
            className={`max-w-[44ch] ${itemOutline(index, activeItem)}`}
          >
            <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-900">
              {str(block.label)}
            </span>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              {str(block.text)}
            </p>
          </div>
        ))}

        {str(data.buttonLabel) && (
          <div className="pt-1">
            <ActionButton
              label={str(data.buttonLabel)}
              action={{ mode: "page", href: str(data.buttonLink) }}
              tone="ink"
            />
          </div>
        )}
      </div>

      <div className="relative min-h-[260px] bg-[#dfe5ea]">
        {map?.url ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={fileUrl(map.url)}
            alt={str(data.mapAlt) || map.alt || ""}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Collection sections                                                 */
/* ------------------------------------------------------------------ */

/**
 * The Homes for Sale screen: a search bar, a column of cards, a map.
 *
 * Nothing here is page content — every card stands for a record in
 * Residential Listing. The preview draws placeholders at the real
 * proportions rather than real listings, because what the admin is judging
 * is the shape of the page and which controls it offers.
 */
function ListingsSearch({ data }: SectionProps) {
  const filters = Array.isArray(data.filters) ? (data.filters as string[]) : [];
  const bands = rows(data.bands);
  const showMap = data.showMap !== false;
  const label = (key: string, fallback: string) =>
    filters.includes(key) ? fallback : null;

  const chips = [
    label("region", "Region"),
    label("price", "Price"),
    label("bedrooms", "Bedrooms"),
    label("advanced", "Advanced Filter"),
    label("sqft", "Square footage"),
    label("year", "Year built"),
  ].filter(Boolean) as string[];

  return (
    <section className="bg-white px-4 py-5 @2xl/page:px-6">
      {(filters.includes("keyword") || chips.length > 0) && (
        <div className="flex flex-wrap items-center gap-2">
          {filters.includes("keyword") && (
            <span className="min-w-[140px] flex-1 rounded-full border border-slate-200 px-3 py-1.5 text-[11px] text-slate-400">
              Type Keyword
            </span>
          )}
          {chips.map((chip) => (
            <span
              key={chip}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                chip === "Advanced Filter"
                  ? "bg-[#141b2d] text-white"
                  : "border border-slate-200 text-slate-600"
              }`}
            >
              {chip}
              <ChevronDown className="h-3 w-3" />
            </span>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between">
        <span className="text-xs font-bold text-slate-800">
          Results: every home for sale
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-[11px] text-slate-600">
          Sort By: {sortLabel(str(data.sort))}
          <ChevronDown className="h-3 w-3" />
        </span>
      </div>

      <div
        className={`mt-3 grid gap-3 ${showMap ? "@2xl/page:grid-cols-2" : ""}`}
      >
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex gap-2.5 rounded-lg border border-slate-200 p-2"
            >
              <span className="h-14 w-20 shrink-0 rounded bg-slate-200" />
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-bold text-slate-800">
                  Listing Name
                </span>
                <span className="block text-[11px] text-slate-500">
                  $120,000
                </span>
                <span className="mt-1 flex items-center gap-1.5">
                  {data.showNew !== false && i < 2 && (
                    <span className="rounded bg-[#141b2d] px-1.5 py-0.5 text-[9px] font-bold text-white">
                      New
                    </span>
                  )}
                  {data.showPdf !== false && (
                    <span className="rounded border border-slate-200 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600">
                      PDF
                    </span>
                  )}
                  <span className="rounded bg-[#fca311] px-2 py-0.5 text-[9px] font-bold text-slate-900">
                    {str(data.viewLabel) || "View"}
                  </span>
                </span>
              </span>
            </div>
          ))}

          {data.showBulkPrint !== false && (
            <span className="block rounded-lg bg-[#fca311] py-2 text-center text-[11px] font-bold text-slate-900">
              Bulk Print Listing
            </span>
          )}
        </div>

        {showMap && (
          <div className="relative min-h-[180px] overflow-hidden rounded-lg bg-[#e8eef3]">
            {bands.length > 0 && (
              <span className="absolute left-2 top-2 flex flex-wrap gap-1.5 rounded-full bg-white/90 px-2 py-1">
                {bands.map((band, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 text-[9px] font-semibold text-slate-700"
                  >
                    <span
                      className="h-2 w-2 rounded-full ring-1 ring-black/10"
                      style={{ background: bandColour(str(band.colour)) }}
                    />
                    {str(band.label)}
                  </span>
                ))}
              </span>
            )}
            <span className="absolute inset-0 flex items-center justify-center text-[11px] font-semibold text-slate-400">
              Map of every listing
            </span>
          </div>
        )}
      </div>
    </section>
  );
}

const bandColour = (value: string) =>
  value === "amber" ? AMBER : value === "ink" ? "#141b2d" : "#f1f5f9";

const sortLabel = (value: string) =>
  value === "price_asc"
    ? "Price — low to high"
    : value === "price_desc"
      ? "Price — high to low"
      : value === "beds"
        ? "Most bedrooms"
        : "Newest";

/** The portfolio grid: one card per project, filtered by industry. */
function ProjectGrid({ data }: SectionProps) {
  const columns =
    str(data.layout) === "list"
      ? "grid-cols-1"
      : str(data.layout) === "three"
        ? "@2xl/page:grid-cols-3"
        : "@md/page:grid-cols-2";
  const perPage = str(data.perPage);
  const cards = perPage === "all" ? 6 : Number(perPage) || 6;

  return (
    <section className="px-6 py-10 @2xl/page:px-10" style={{ background: INK }}>
      {data.showIndustry !== false && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
            {str(data.filterLabel) || "FILTER BY"}
          </span>
          {[
            data.showAll !== false ? "All Projects" : null,
            "Mining & Forestry",
            "Energy",
            "Marine",
            "Infrastructure",
          ]
            .filter(Boolean)
            .map((name, i) => (
              <span
                key={name as string}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  i === 0
                    ? "bg-[#fca311] text-slate-900"
                    : "border border-white/15 text-white/60"
                }`}
              >
                {name}
              </span>
            ))}
        </div>
      )}

      <div className={`grid gap-4 ${columns}`}>
        {Array.from({ length: Math.min(cards, 6) }).map((_, i) => (
          <article key={i} className="overflow-hidden rounded-sm bg-[#161a22]">
            <span className="block aspect-16/10 w-full bg-white/10" />
            <div className="space-y-2 p-4">
              <span className="block text-[9px] font-bold uppercase tracking-[0.16em] text-white/35">
                Client | Location | Year
              </span>
              <Display className="text-lg font-extrabold text-white">
                Project name
              </Display>
              {data.showSolution !== false && (
                <>
                  <span className="block text-[9px] font-bold uppercase tracking-[0.16em] text-[#fca311]">
                    Solution
                  </span>
                  <p className="text-[11px] leading-relaxed text-white/55">
                    The one-line summary written on the project in Industrial
                    Portfolio.
                  </p>
                </>
              )}
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#fca311]">
                {str(data.linkText) || "READ MORE"}
                <ArrowRight className="h-3 w-3" />
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Form                                                                */
/* ------------------------------------------------------------------ */

function ContactForm({ data, activeItem = null }: SectionProps) {
  const fields = rows(data.formFields);
  const dark = str(data.background) === "ink";
  const split = str(data.columns) !== "stacked";

  return (
    <section
      className={`px-6 py-10 @2xl/page:px-10 @2xl/page:py-14 ${
        dark ? "" : "bg-white"
      }`}
      style={dark ? { background: "#141b2d" } : undefined}
    >
      <div className={`grid gap-8 ${split ? "@2xl/page:grid-cols-2" : ""}`}>
        <div>
          <span
            className={`block text-[10px] font-bold uppercase tracking-[0.18em] ${
              dark ? "text-white/45" : "text-slate-400"
            }`}
          >
            {str(data.eyebrow)}
          </span>
          <Display
            className={`mt-2 text-3xl font-extrabold @2xl/page:text-4xl ${
              dark ? "text-white" : "text-slate-900"
            }`}
          >
            {str(data.heading) || "Untitled heading"}
          </Display>
          <p
            className={`mt-3 max-w-[46ch] text-sm leading-relaxed ${
              dark ? "text-white/60" : "text-slate-600"
            }`}
          >
            {str(data.intro)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-5">
          {fields.map((field, index) => (
            <label
              key={index}
              className={`block ${
                str(field.width) === "full" ? "col-span-2" : "col-span-1"
              } ${itemOutline(index, activeItem)}`}
            >
              <span
                className={`block text-[10px] font-bold uppercase tracking-wide ${
                  dark ? "text-white/50" : "text-slate-500"
                }`}
              >
                {str(field.label) || "Untitled field"}
                {field.required ? " *" : ""}
              </span>
              <span
                className={`mt-1.5 flex items-center justify-between border-b pb-1.5 text-[11px] ${
                  dark
                    ? "border-white/20 text-white/35"
                    : "border-slate-200 text-slate-400"
                } ${str(field.type) === "long" ? "pb-8" : ""}`}
              >
                <span>{fieldHint(str(field.type), field)}</span>
                {str(field.type) === "dropdown" && (
                  <ChevronDown className="h-3 w-3" />
                )}
              </span>
            </label>
          ))}

          <span className="col-span-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-[11px] font-bold ${
                dark ? "bg-[#fca311] text-slate-900" : "bg-[#141b2d] text-white"
              }`}
            >
              {str(data.submitLabel) || "Send Message"}
              <ArrowRight className="h-3 w-3" />
            </span>
          </span>
        </div>
      </div>
    </section>
  );
}

const fieldHint = (type: string, field: Record<string, unknown>) => {
  if (type === "dropdown") {
    const first = rows(field.options)[0];
    return first ? str(first.label) : "Choose one";
  }
  if (type === "checkboxes") return "Tick what applies";
  if (type === "file") return "Attach a file";
  if (type === "long") return "";
  return "";
};

/* ------------------------------------------------------------------ */
/* Item template sections                                              */
/* ------------------------------------------------------------------ */

/**
 * The violet outline around content the record supplies.
 *
 * A different colour from section selection (amber) and from the open row
 * (blue), because it answers a different question: not "what am I editing"
 * but "what can I not edit here".
 */
function Linked({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`block rounded-[3px] outline-1 outline-dashed outline-offset-2 outline-violet-400/70 ${className}`}
    >
      {children}
    </span>
  );
}

function ProjectHero({ data, record }: SectionProps) {
  const project = record?.kind === "project" ? (record.raw as Project) : null;
  const overlay = typeof data.overlay === "number" ? data.overlay : 45;
  const cover = project?.heroImage ?? project?.thumbnail ?? null;
  const details = project
    ? [project.client, project.location, project.year ? String(project.year) : ""]
        .filter(Boolean)
        .join(" | ")
    : "";

  return (
    <section className="relative isolate overflow-hidden" style={{ background: INK }}>
      {cover?.url ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={fileUrl(cover.url)}
          alt=""
          className="absolute inset-0 -z-10 h-full w-full object-cover"
        />
      ) : null}
      <div
        className="absolute inset-0 -z-10 bg-black"
        style={{ opacity: overlay / 100 }}
      />

      <div className="space-y-3 px-6 py-16 @2xl/page:px-10 @2xl/page:py-24">
        {data.showSector !== false && (
          <Linked className="w-fit">
            <span className="block px-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#fca311]">
              {project?.sector || "Sector"}
            </span>
          </Linked>
        )}

        <Linked className="w-fit">
          <Display className="px-1 text-4xl font-extrabold text-white @2xl/page:text-5xl">
            {project ? localText(project.title) : "Project title"}
          </Display>
        </Linked>

        {data.showDetails !== false && (
          <Linked className="w-fit">
            <span className="block px-1 text-[11px] font-semibold text-white/65">
              {details || "Client | Location | Years"}
            </span>
          </Linked>
        )}
      </div>
    </section>
  );
}

function ProjectChallenge({ data, record }: SectionProps) {
  const project = record?.kind === "project" ? (record.raw as Project) : null;

  const card = (
    label: string,
    body: string,
    tone: "ink" | "amber"
  ) => (
    <div
      className="space-y-3 p-6 @2xl/page:p-8"
      style={{ background: tone === "amber" ? AMBER : "#161a22" }}
    >
      <Display
        className={`text-2xl font-extrabold ${
          tone === "amber" ? "text-slate-900" : "text-white"
        }`}
      >
        {label}
      </Display>
      <Linked>
        <p
          className={`px-1 text-[13px] leading-relaxed ${
            tone === "amber" ? "text-slate-900/75" : "text-white/60"
          }`}
        >
          {body || "Written on the project, in Industrial Portfolio."}
        </p>
      </Linked>
    </div>
  );

  return (
    <section
      className="grid gap-px @md/page:grid-cols-2"
      style={{ background: INK }}
    >
      {card(
        str(data.challengeLabel) || "The Challenge",
        plainText(localText(project?.challenge)),
        "ink"
      )}
      {card(
        str(data.solutionLabel) || "The Solution",
        plainText(localText(project?.solution)),
        "amber"
      )}
    </section>
  );
}

function ProjectStats({ data, record }: SectionProps) {
  const project = record?.kind === "project" ? (record.raw as Project) : null;
  const stats = project?.stats?.length
    ? project.stats
    : [
        { value: "—", label: { en: "Stat" } },
        { value: "—", label: { en: "Stat" } },
        { value: "—", label: { en: "Stat" } },
      ];
  const amber = str(data.background) === "amber";

  return (
    <Linked>
      <section
        className="grid grid-cols-2 gap-px @2xl/page:grid-cols-4"
        style={{ background: amber ? "#e8950c" : "#23272f" }}
      >
        {stats.map((stat, i) => (
          <div
            key={i}
            className="px-5 py-6"
            style={{ background: amber ? AMBER : INK }}
          >
            <Display
              className={`text-2xl font-extrabold ${
                amber ? "text-slate-900" : "text-white"
              }`}
            >
              {stat.value}
            </Display>
            <span
              className={`mt-1 block text-[9px] font-bold uppercase tracking-[0.16em] ${
                amber ? "text-slate-900/55" : "text-white/40"
              }`}
            >
              {localText(stat.label)}
            </span>
          </div>
        ))}
      </section>
    </Linked>
  );
}

function ProjectGallery({ data, record }: SectionProps) {
  const project = record?.kind === "project" ? (record.raw as Project) : null;
  const photos = project?.gallery ?? [];
  const cols = str(data.columns) === "three" ? "@md/page:grid-cols-3" : "@md/page:grid-cols-2";

  return (
    <section className="px-1 py-1" style={{ background: INK }}>
      <Linked>
        <span className={`grid gap-1 ${cols}`}>
          {(photos.length ? photos.slice(0, 6) : [null, null]).map((photo, i) => (
            <span key={i} className="block aspect-4/3 w-full bg-white/10">
              {photo?.url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={fileUrl(photo.url)}
                  alt={photo.alt ?? ""}
                  className="h-full w-full object-cover"
                />
              ) : null}
            </span>
          ))}
        </span>
      </Linked>
    </section>
  );
}

function HomeSummary({ data, record }: SectionProps) {
  const house = record?.kind === "house" ? (record.raw as House) : null;
  const photos = house?.gallery ?? [];

  return (
    <section style={{ background: INK }}>
      <Linked>
        <span className="grid grid-cols-4 gap-1">
          <span className="col-span-2 row-span-2 block aspect-4/3 bg-white/10">
            {photos[0]?.url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={fileUrl(photos[0].url)}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : null}
          </span>
          {[1, 2, 3, 4].map((i) => (
            <span key={i} className="block aspect-4/3 bg-white/10">
              {photos[i]?.url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={fileUrl(photos[i].url)}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : null}
            </span>
          ))}
        </span>
      </Linked>

      <div className="grid gap-6 px-6 py-8 @2xl/page:grid-cols-2 @2xl/page:px-10">
        <div className="space-y-3">
          <Linked className="w-fit">
            <Display className="px-1 text-3xl font-extrabold text-white">
              {house ? localText(house.title) : "Listing name"}
            </Display>
          </Linked>
          <Linked>
            <p className="px-1 text-[13px] leading-relaxed text-white/60">
              {plainText(localText(house?.excerpt)) ||
                "The summary written on the listing."}
            </p>
          </Linked>
          <Linked>
            <span className="grid grid-cols-2 gap-3 px-1 pt-2">
              {["Reference", "Square footage", "Region", "Listing status"].map(
                (label) => (
                  <span key={label} className="block">
                    <span className="block text-[9px] font-bold uppercase tracking-[0.14em] text-white/35">
                      {label}
                    </span>
                    <span className="block text-xs font-semibold text-white/80">
                      —
                    </span>
                  </span>
                )
              )}
            </span>
          </Linked>
        </div>

        <div className="space-y-3">
          <span className="block text-[9px] font-bold uppercase tracking-[0.16em] text-white/35">
            Asking price
          </span>
          <Linked className="w-fit">
            <Display className="px-1 text-4xl font-extrabold text-[#fca311]">
              {house
                ? new Intl.NumberFormat("en-CA", {
                    style: "currency",
                    currency: house.currency || "CAD",
                    maximumFractionDigits: 0,
                  }).format(house.price ?? 0)
                : "$—"}
            </Display>
          </Linked>
          <p className="text-[11px] leading-relaxed text-white/55">
            {str(data.priceNote)}
          </p>

          <ActionButton
            label={linkLabel(data.mainButton) || "Download Purchase Offer Form"}
            action={link(data.mainButton)}
          />

          {data.showPrint !== false && (
            <span className="block rounded-sm bg-white/10 py-2 text-center text-[11px] font-bold text-white">
              Print Listing
            </span>
          )}
          {data.showContact !== false && (
            <span className="block text-center text-[11px] font-semibold text-white/60 underline underline-offset-2">
              Contact Us
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

const linkLabel = (value: unknown) =>
  value && typeof value === "object" && "label" in (value as Record<string, unknown>)
    ? str((value as Record<string, unknown>).label)
    : "";

function HomeVideo({ data, record }: SectionProps) {
  const house = record?.kind === "house" ? (record.raw as House) : null;
  if (data.hideWhenEmpty !== false && record && !house?.videoUrl) return null;

  return (
    <section className="px-6 py-10 @2xl/page:px-10" style={{ background: INK }}>
      <Display className="text-2xl font-extrabold text-white">
        {str(data.heading) || "House Video"}
      </Display>
      <Linked className="mt-4">
        <span className="flex aspect-16/9 w-full items-center justify-center bg-white/10 text-[11px] font-semibold text-white/40">
          {house?.videoUrl || "No video on this home"}
        </span>
      </Linked>
    </section>
  );
}

function HomeAbout({ data, record }: SectionProps) {
  const house = record?.kind === "house" ? (record.raw as House) : null;

  return (
    <section className="px-6 py-10 @2xl/page:px-10" style={{ background: INK }}>
      <Display className="text-2xl font-extrabold text-white">
        {str(data.heading) || "About The Home"}
      </Display>
      <Linked className="mt-4">
        <div
          className="max-w-[70ch] px-1 text-[13px] leading-relaxed text-white/60 [&_a]:text-[#fca311]"
          dangerouslySetInnerHTML={{
            __html:
              localText(house?.description) ||
              "<p>The description written on the listing.</p>",
          }}
        />
      </Linked>
    </section>
  );
}

function HomeLocation({ data, record }: SectionProps) {
  const house = record?.kind === "house" ? (record.raw as House) : null;
  const where = [house?.currentLocation?.city, house?.currentLocation?.province]
    .filter(Boolean)
    .join(", ");

  return (
    <section className="px-6 py-10 @2xl/page:px-10" style={{ background: INK }}>
      <Display className="text-2xl font-extrabold text-white">
        {str(data.heading) || "Home Location"}
      </Display>
      <Linked className="mt-3 w-fit">
        <span className="block px-1 text-[13px] text-white/65">
          {where || "Where the house stands today"}
        </span>
      </Linked>
      {data.showMap !== false && (
        <span className="mt-4 flex aspect-21/9 w-full items-center justify-center rounded-sm bg-[#e8eef3] text-[11px] font-semibold text-slate-400">
          Map
        </span>
      )}
    </section>
  );
}

const plainText = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

const RENDERERS: Record<string, React.ComponentType<SectionProps>> = {
  hero: Hero,
  text_image: TextImage,
  image_bullets: ImageBullets,
  bullet_list: BulletList,
  feature_grid: FeatureGrid,
  checklist_columns: ChecklistColumns,
  highlight_statement: HighlightStatement,
  stats_band: StatsBand,
  service_links: ServiceLinks,
  map_coverage: MapCoverage,
  cta_banner: CtaBanner,
  logo_strip: LogoStrip,
  case_studies: CaseStudies,
  tag_list: TagList,
  split_cta: SplitCta,
  rich_text: RichTextBlock,
  contact_form: ContactForm,

  listings_search: ListingsSearch,
  project_grid: ProjectGrid,
  project_hero: ProjectHero,
  project_challenge: ProjectChallenge,
  project_stats: ProjectStats,
  project_gallery: ProjectGallery,
  home_summary: HomeSummary,
  home_video: HomeVideo,
  home_about: HomeAbout,
  home_location: HomeLocation,
  /* Same band as the ordinary CTA; the extra setting is editor-side. */
  item_cta: CtaBanner,

  header: SiteHeader,
  footer: SiteFooter,
};

export default function SectionRenderer({
  section,
  activeItem = null,
  record = null,
}: {
  section: PageSectionData;
  activeItem?: number | null;
  record?: ItemRecord | null;
}) {
  const Component = RENDERERS[section.type];

  if (!Component) {
    return (
      <section className="border border-dashed border-white/20 px-10 py-10 text-center text-xs font-medium text-white/50">
        No preview for “{section.type}” yet.
      </section>
    );
  }

  return (
    <Component data={section.data} activeItem={activeItem} record={record} />
  );
}
