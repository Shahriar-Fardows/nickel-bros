"use client";

import React from "react";
import { ArrowRight, Check, ChevronDown, Download } from "lucide-react";
import { fileUrl } from "@/lib/api";
import { FileRef, House, Project } from "@/lib/types";
import { ItemRecord } from "@/lib/itemPreview";
import {
  BUSINESS_SIDES,
  isResidentialHeader,
  LinkValue,
  PageSectionData,
} from "@/lib/sections";
import { ICONS, IconValue, isUploadedIcon } from "@/lib/icons";
import { projectsByIds, useProjects } from "@/lib/portfolio";
import { stepRailBy } from "@/lib/motion";
import { useInEditor, useMotionRunning } from "./SiteContext";
import { text as localText } from "@/lib/types";

/**
 * How the public site renders each section.
 *
 * One set of components draws both the public site (app/(site)) and the
 * editor's preview, so the preview cannot drift from what ships. Anything
 * that belongs to only one of them — the scroll choreography, for one —
 * stays outside and attaches by the `data-nb` marks left here.
 *
 * Nickel Bros runs dark: near-black ground, one amber accent, heavy
 * condensed headings over wide photography. Grouping is done with hairline
 * borders rather than shadows, and every breakpoint here is a container
 * query so the editor's 390px frame tells the truth inside a 1440px screen.
 */

const INK = "#0f1115";
const AMBER = "#ffaf00";
/** The warm off-white the site uses when a section steps out of the dark. */
const BONE = "#f2efe9";

/** True when a section's background setting puts it on the light ground. */
const isLight = (value: unknown) =>
  str(value) === "bone" || str(value) === "white";

/** The light ground a section asked for: cream by default, or plain white. */
const lightGround = (value: unknown) =>
  str(value) === "white" ? "#ffffff" : BONE;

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
  <h2 className={`font-site leading-[1.08] tracking-tight ${className}`}>
    {children}
  </h2>
);

/**
 * The button shape the site uses: a pill, amber by default.
 *
 * A span rather than an anchor — these renderers draw the editor's preview
 * as well as the page, and a live link inside the preview would navigate
 * away from the editor on the first stray click.
 */
/* The drawing sets its buttons with 24, 28 or 32px of side padding and a 16
   or 20px gap to the arrow, depending on which frame they sit in. Named
   classes rather than a computed one, so Tailwind can see every one. */
const PILL_PAD = {
  6: "@2xl/page:px-6",
  7: "@2xl/page:px-7",
  8: "@2xl/page:px-8",
} as const;
const PILL_GAP = { 4: "@2xl/page:gap-4", 5: "@2xl/page:gap-5" } as const;

function Pill({
  label,
  action,
  tone = "amber",
  padX = 8,
  gap = 4,
}: {
  label: string;
  action?: LinkValue;
  tone?: "amber" | "ink" | "white" | "outline" | "outlineSoft" | "outlineDark";
  padX?: keyof typeof PILL_PAD;
  gap?: keyof typeof PILL_GAP;
}) {
  if (!label) return null;

  const skin =
    tone === "amber"
      ? "bg-[#ffaf00] text-slate-900"
      : tone === "white"
        ? "bg-white text-slate-900"
        : tone === "ink"
        ? "bg-slate-900 text-white"
        : tone === "outline"
          ? "border border-white/40 text-white"
          : tone === "outlineSoft"
            ? "border border-white/30 text-white"
            : "border border-slate-900/25 text-slate-900";

  return (
    <span
      /* 56 tall, 32 of side padding, 16px label — the design's
         numbers, once the page is wide enough to hold them. */
      className={`inline-flex items-center gap-2.5 rounded-full px-5 py-3 text-sm font-medium @2xl/page:h-14 @2xl/page:py-0 @2xl/page:text-base ${PILL_GAP[gap]} ${PILL_PAD[padX]} ${skin}`}
    >
      <span>{label}</span>
      {action?.mode === "file" ? (
        <Download className="h-3.5 w-3.5 @2xl/page:h-4 @2xl/page:w-4" />
      ) : (
        <ArrowRight className="h-3.5 w-3.5 @2xl/page:h-4 @2xl/page:w-4" />
      )}
    </span>
  );
}

/**
 * The Industrial / Residential switch.
 *
 * Nickel Bros is two businesses under one roof, and several sections carry
 * content for both. One switch shape, used wherever that happens, so a
 * visitor learns it once.
 */
/**
 * A row that runs off the edge of the screen, and the arrows that move it.
 *
 * The overflow is deliberate — a timeline that stops at the margin looks
 * finished — but the scrollbar the browser puts under it is not: it reads
 * as a window with a bar rather than as a row that carries on. The bar is
 * hidden in CSS and these arrows do the work instead, which is also what
 * the design shows.
 */
function useRail(ref: React.RefObject<HTMLDivElement | null>) {
  const [at, setAt] = React.useState({ start: true, end: false });

  /* Not an effect body: a scroll handler may set state. */
  const measure = React.useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setAt({
      start: el.scrollLeft <= 1,
      end: max <= 1 || el.scrollLeft >= max - 1,
    });
  }, [ref]);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new ResizeObserver(measure);
    observer.observe(el);
    measure();
    return () => observer.disconnect();
  }, [ref, measure]);

  return { at, onScroll: measure };
}

/**
 * Moves a rail by one press.
 *
 * Lives here rather than in the hook so it only ever runs from a click:
 * the row's position is read out of the DOM, and reading that while React
 * is rendering would be a question asked at the wrong moment.
 */
function stepRail(el: HTMLDivElement | null, direction: 1 | -1) {
  if (!el) return;

  const card = el.firstElementChild as HTMLElement | null;
  /* One card and its gap, but never more than most of the view: a row of
     two wide photographs has cards bigger than the window, and a press
     should move the row, not teleport it. */
  const step = Math.min(
    card ? card.offsetWidth + 24 : Infinity,
    el.clientWidth * 0.75,
  );

  /* However far it goes, it stops at the end of the row. */
  const left = el.scrollWidth - el.clientWidth - el.scrollLeft;
  const travel = Math.min(step, direction === 1 ? left : el.scrollLeft);
  if (travel <= 0) return;

  /*
   * On the site the page scroll is already moving this row, so the press
   * is handed to whoever is writing it and added to what the scroll gives
   * — the row moves, the page stays put. In the editor nothing owns it
   * and the row is moved here.
   */
  if (stepRailBy(el, travel * direction)) return;

  el.scrollBy({ left: travel * direction, behavior: "smooth" });
}

function RailArrows({
  railRef,
  at,
  tone = "amber",
  className = "",
}: {
  railRef: React.RefObject<HTMLDivElement | null>;
  at: { start: boolean; end: boolean };
  tone?: "amber" | "outline";
  className?: string;
}) {
  const buttons: Array<{ dir: 1 | -1; disabled: boolean; label: string }> = [
    { dir: -1, disabled: at.start, label: "Previous" },
    { dir: 1, disabled: at.end, label: "Next" },
  ];

  return (
    <div className={`flex gap-3 ${className}`}>
      {buttons.map(({ dir, disabled, label }) => (
        <button
          key={label}
          type="button"
          aria-label={label}
          disabled={disabled}
          onClick={(e) => {
            e.stopPropagation();
            stepRail(railRef.current, dir);
          }}
          className={`inline-flex h-12 w-12 items-center justify-center rounded-full transition-opacity @2xl/page:h-14 @2xl/page:w-14 ${
            tone === "amber"
              ? "bg-[#ffaf00] text-slate-900"
              : "border border-white/35 text-white"
          } ${disabled ? "cursor-default opacity-30" : "cursor-pointer hover:opacity-85"}`}
        >
          <ArrowRight
            className={`h-5 w-5 @2xl/page:h-6 @2xl/page:w-6 ${dir === -1 ? "rotate-180" : ""}`}
          />
        </button>
      ))}
    </div>
  );
}

function SideSwitch({
  value,
  onChange,
  dark,
}: {
  value: string;
  onChange: (side: string) => void;
  dark: boolean;
}) {
  return (
    <div
      className={`inline-flex items-center rounded-full border p-1 ${
        dark ? "border-white/25" : "border-slate-900/20"
      }`}
    >
      {BUSINESS_SIDES.map((side) => {
        const on = side.value === value;
        return (
          <button
            key={side.value}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange(side.value);
            }}
            className={`cursor-pointer rounded-full px-5 py-2 text-sm transition-colors ${
              on
                ? dark
                  ? "bg-white text-slate-900"
                  : "bg-slate-900 text-white"
                : dark
                  ? "text-white/70"
                  : "text-slate-900/70"
            }`}
          >
            {side.label}
          </button>
        );
      })}
    </div>
  );
}

const Eyebrow = ({ children }: { children: React.ReactNode }) =>
  children ? (
    <span className="block t-tag font-bold text-white/55">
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
  tone?: "amber" | "ink" | "outline";
}) {
  if (!label) return null;
  const downloads = action.mode === "file";

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-[5px] px-5 py-3 text-sm font-bold ${
        tone === "amber"
          ? "bg-[#ffaf00] text-slate-900"
          : tone === "outline"
            ? "border border-slate-900/40 text-slate-900"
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
  const Icon =
    !isUploadedIcon(value) && value ? ICONS[String(value)] : undefined;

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
    <section
      className="relative isolate overflow-hidden"
      style={{ background: INK }}
    >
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

      <div className="px-6 py-14 nb-measure @2xl/page:px-10 @2xl/page:py-20">
        <div className="max-w-[34ch] space-y-4">
          <Eyebrow>{str(data.eyebrow)}</Eyebrow>
          <Display className="text-3xl font-extrabold text-white @2xl/page:text-4xl">
            {str(data.heading) || "Untitled heading"}
          </Display>
          {str(data.body) && (
            <div
              className="max-w-[52ch] t-body text-white/70 [&_a]:text-[#ffaf00]"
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
      className="px-6 py-12 nb-measure @2xl/page:px-10 @2xl/page:py-16"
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
  const sage = str(data.tone) === "sage";

  return (
    <section
      className={`nb-measure-split grid @2xl/page:grid-cols-2 ${
        sage ? "@7xl/page:min-h-[373px]" : ""
      }`}
      style={{ background: sage ? "#d9ddd2" : INK }}
    >
      <div
        className={`flex flex-col justify-center gap-4 px-6 py-12 nb-measure @2xl/page:px-10 @2xl/page:py-[66px] ${
          sage ? "@7xl/page:p-[60px]" : ""
        } ${first ? "@2xl/page:order-2" : ""}`}
      >
        {sage ? (
          <span className="t-tag font-bold text-[#171813]">
            {str(data.eyebrow)}
          </span>
        ) : (
          <Eyebrow>{str(data.eyebrow)}</Eyebrow>
        )}
        <Display
          className={`t-h2 font-medium ${sage ? "text-[#171813]" : "text-white"}`}
        >
          {str(data.heading) || "Untitled heading"}
        </Display>
        {str(data.body) && (
          <div
            className={`max-w-[634px] t-body [&_a]:text-[#ffaf00] ${
              sage ? "text-black/60" : "text-white/65"
            }`}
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
      className="px-6 py-12 nb-measure @2xl/page:px-10 @2xl/page:py-16"
      style={{ background: INK }}
    >
      {str(data.heading) && (
        <Display className="text-2xl font-extrabold text-white @2xl/page:text-3xl">
          {str(data.heading)}
        </Display>
      )}
      {/* 68ch keeps the measure readable; full-width body copy does not. */}
      <div
        className="mt-4 max-w-[68ch] t-body text-white/70 [&_a]:text-[#ffaf00] [&_h3]:mt-6 [&_h3]:font-bold [&_h3]:text-white [&_li]:ml-4 [&_li]:list-disc [&_p]:mb-3"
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
      <div className="nb-measure-split grid @2xl/page:grid-cols-2">
        <div
          className={`flex flex-col justify-center gap-3 px-6 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-12 ${
            imageFirst(data) ? "@2xl/page:order-2" : ""
          }`}
          style={{ background: AMBER }}
        >
          <span className="t-tag font-bold text-slate-900/60">
            {str(data.eyebrow)}
          </span>
          <Display className="text-2xl font-extrabold text-slate-900 @2xl/page:text-3xl">
            {str(data.heading) || "Untitled heading"}
          </Display>
          {str(data.body) && (
            <div
              className="max-w-[46ch] t-body text-slate-900/70 [&_a]:underline"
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
        <div className="grid gap-4 px-6 py-10 @md/page:grid-cols-2 @3xl/page:grid-cols-3 nb-measure @2xl/page:px-10 @2xl/page:py-12">
          {columns.map((column, index) => {
            const items = rows(column.items);
            return (
              <div
                key={index}
                className={`border border-white/10 bg-white/[0.03] p-5 ${itemOutline(
                  index,
                  activeItem,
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
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#ffaf00]" />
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
      className="px-6 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-14"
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
              activeItem,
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
  const motionRunning = useMotionRunning();
  const logos = rows(data.logos);
  const tone = str(data.background) || "amber";
  const dark = tone === "ink";

  const ground =
    tone === "amber" ? AMBER : tone === "ink" ? "#141b2d" : "#e9edf1";

  /* Beside the logos with a rule between, or centred above them. The second
     is what a band of certifications wants; the first is what a "trusted by"
     line wants, and they are the same section with the label moved. */
  const above = str(data.layout) === "above";
  const dividers = data.dividers === true;
  /* The height of the tallest logo, which is what makes the band: in the
     design each logo keeps its own shape inside it, so a square crest fills
     the band and a wordmark is a third of it. A single box for both is what
     made every logo here the size of the smallest one. */
  const band =
    typeof data.logoHeight === "number" ? data.logoHeight : above ? 80 : 120;
  /* Only a row that overflows has anywhere to go. */
  /* Looping belongs to the site. In the editor the row is a list of
     logos to point at, so it is drawn once and stands still. */
  const marquee =
    motionRunning && data.scroll !== false && !above && logos.length > 2;
  const hairline = dark ? "#ffffff2e" : "#0f111526";

  /* The Residential drawing's label: 320 wide with a rule after it, a 16px
     tag over a 20px line, and 64 between the logos instead of 50. */
  const large = !above && str(data.labelSize) === "large";

  return (
    <section
      data-nb="logo-strip"
      className={`px-6 nb-measure @2xl/page:px-10 ${
        above
          ? "py-8 text-center @2xl/page:py-10"
          : "flex flex-wrap items-center gap-x-10 gap-y-5 py-4 @2xl/page:gap-x-[69px] @2xl/page:py-[3.5px]"
      }`}
      /* The band goes out as a variable so the narrow page can hold it
         down: a 120px logo on a phone is a logo per screenful. */
      style={
        { background: ground, "--nb-band": `${band}px` } as React.CSSProperties
      }
    >
      <div
        className={
          above
            ? "mb-4"
            : large
              ? "flex shrink-0 flex-col gap-2 border-r pr-10 @2xl/page:h-[88px] @2xl/page:w-[320px] @2xl/page:justify-center @2xl/page:pr-0"
              : dividers
                ? "shrink-0 border-r pr-10 @2xl/page:w-[184px] @2xl/page:pr-0"
                : "shrink-0 @2xl/page:w-[184px]"
        }
        style={
          !above && (dividers || large)
            ? { borderColor: large ? "#1212123d" : hairline }
            : undefined
        }
      >
        <span
          className={`t-tag block font-bold ${
            large
              ? "text-[#121212]"
              : dark && !above
                ? "text-[#ffaf00]"
                : dark
                  ? "text-white/70"
                  : "text-slate-900/55"
          }`}
        >
          {str(data.eyebrow)}
        </span>
        <span
          className={`block font-bold ${
            large ? "text-xl font-semibold leading-7" : "text-sm"
          } ${dark ? "text-white" : large ? "text-[#121212]" : "text-slate-900"}`}
        >
          {str(data.heading)}
        </span>
      </div>

      {logos.length > 0 && (
        /* Two elements, because a track that moves has to be wider than
           what you see of it: this one is the window, the one inside is
           the row. */
        <div className={above ? "" : "min-w-0 flex-1 overflow-hidden"}>
          <div
            className={`flex items-center gap-x-7 gap-y-4 ${
              large ? "@2xl/page:gap-x-16" : "@2xl/page:gap-x-[50px]"
            } ${
              above
                ? "flex-wrap justify-center @2xl/page:gap-x-20"
                : "justify-start"
            } ${marquee ? "nb-marquee" : ""}`}
          >
            {/* The row is printed twice when it scrolls: the track slides by
              exactly its own first half and snaps back, so the seam never
              shows and there is no gap to wait through. */}
            {(marquee ? [0, 1] : [0]).map((pass) => (
              <React.Fragment key={pass}>
                {logos.map((logo, index) => {
                  const file = ref(logo.image);
                  return (
                    <span
                      key={`${pass}-${index}`}
                      aria-hidden={pass === 1 || undefined}
                      /* The box is the band's height and nothing else: logos
                       arrive at every aspect ratio, so each one is capped
                       rather than fitted, and a wordmark comes out a third
                       of a round crest instead of being stretched to match
                       it. */
                      className={`nb-logo inline-flex shrink-0 items-center justify-center ${
                        dividers && (index > 0 || pass > 0)
                          ? "border-l pl-7"
                          : ""
                      } ${pass === 0 ? itemOutline(index, activeItem) : ""}`}
                      style={
                        dividers && (index > 0 || pass > 0)
                          ? { borderColor: hairline }
                          : undefined
                      }
                    >
                      {file?.url ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={fileUrl(file.url)}
                          alt={
                            pass === 1 ? "" : str(logo.alt) || str(logo.name)
                          }
                          className="nb-logo-img w-auto object-contain"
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
              </React.Fragment>
            ))}
          </div>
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
        <div className="px-6 pb-2 pt-12 nb-measure @2xl/page:px-10 @2xl/page:pt-16">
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
              side === "left" || (side === "alternate" && index % 2 === 0);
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
                      amber ? "text-slate-900" : "text-[#ffaf00]"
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

  /* A division panel on a division-intro page: cream, the name at the top
     and the sentence and button at the foot, with the button in yellow. */
  const cream = str(data.tone) === "bone";
  const spread = str(data.arrangement) === "spread";

  return (
    <section className="nb-measure-split grid @2xl/page:grid-cols-2">
      <div
        className={`flex flex-col gap-8 px-6 py-12 nb-measure @2xl/page:px-10 @2xl/page:py-14 @7xl/page:p-[60px] ${
          spread
            ? "justify-between @7xl/page:min-h-[531px] @7xl/page:gap-[60px]"
            : "justify-center @7xl/page:gap-[87px]"
        } ${first ? "@2xl/page:order-2" : ""}`}
        style={{ background: cream ? "#f4f1e9" : AMBER }}
      >
        {/* The text block and the button are two things 87px apart in the
            drawing, so the gap is between them and not inside either. */}
        <div className="flex flex-col gap-5">
          <span className="t-tag font-bold text-[#171813]">
            {str(data.eyebrow)}
          </span>
          <Display
            className={`font-medium text-[#171813] ${
              spread
                ? "text-[40px] leading-[1.15] @7xl/page:text-[52px] @7xl/page:leading-[70.56px]"
                : "t-h2 max-w-[564px]"
            }`}
          >
            {str(data.heading) || "Untitled heading"}
          </Display>
          {!spread && str(data.body) && (
            <p className="t-h3 font-medium text-black">{str(data.body)}</p>
          )}
        </div>
        <div className="flex flex-col gap-8 @7xl/page:gap-10">
          {spread && str(data.body) && (
            <p className="text-2xl font-medium leading-9 tracking-[-1px] text-[#171813] @7xl/page:text-[28px] @7xl/page:leading-[40px]">
              {str(data.body)}
            </p>
          )}
          <div>
            <Pill
              label={str(data.buttonLabel)}
              action={link(data.buttonAction)}
              tone={cream ? "amber" : "ink"}
              padX={7}
            />
          </div>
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
/**
 * The site header.
 *
 * One row, as the design has it: who you are on the left, where you can go
 * on the right, and the side switch last because it reframes everything
 * beside it. It only breaks into two rows when the row genuinely runs out
 * of width.
 */
/**
 * The Residential header, as the drawing has it: two rows of 70, a rule
 * between and under them, and the logo plate hanging from the top edge
 * over both. It is drawn on the hero rather than above it — `SitePage`
 * lays it over the opening screen — so its own ground is only a fallback
 * for a page that opens on something else.
 */
function ResidentialHeader({ data, activeItem = null }: SectionProps) {
  const logo = ref(data.logo);
  const menu = rows(data.menu);
  const topLinks = rows(data.topLinks);

  const text = "text-base capitalize text-white";

  return (
    <header className="relative z-20 bg-[#0f1115]">
      <div className="nb-measure px-6 @2xl/page:px-10">
        <div className="relative">
          {logo?.url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={fileUrl(logo.url)}
              alt="Nickel Bros"
              className="z-10 mb-3 h-16 w-auto @5xl/page:absolute @5xl/page:left-0 @5xl/page:top-0 @5xl/page:mb-0 @5xl/page:h-auto @5xl/page:w-[239px]"
            />
          ) : (
            <span className="mb-3 flex h-12 w-24 items-center bg-white px-3 text-[13px] font-extrabold leading-[1.1] text-slate-900 @5xl/page:absolute @5xl/page:left-0 @5xl/page:top-0 @5xl/page:h-[120px] @5xl/page:w-[239px]">
              NICKEL BROS
            </span>
          )}

          <div className="flex flex-col gap-2 @5xl/page:pl-[112px]">
            <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-3 border-b border-white/10 py-3 @5xl/page:h-[71px] @5xl/page:flex-nowrap @5xl/page:justify-start @5xl/page:gap-[63px] @5xl/page:py-0">
              {str(data.tagline) && (
                <span className="t-tag font-bold text-white @5xl/page:flex @5xl/page:w-[528px] @5xl/page:shrink-0 @5xl/page:justify-end">
                  {str(data.tagline)}
                </span>
              )}

              <div className="flex flex-wrap items-center gap-x-10 gap-y-3 @5xl/page:ml-auto">
                <nav className="flex items-center gap-6">
                  {topLinks.map((item, index) => (
                    <span
                      key={index}
                      className={`inline-flex items-center font-medium ${text}`}
                    >
                      {str(item.label) || "Link"}
                      {str(item.kind) === "dropdown" && (
                        <ChevronDown className="h-[18px] w-[18px]" aria-hidden />
                      )}
                    </span>
                  ))}
                </nav>

                {(str(data.switchIndustrial) || str(data.switchResidential)) && (
                  <span className="inline-flex shrink-0 overflow-hidden rounded-full border border-black/40">
                    <span className="flex h-[46px] items-center bg-[#ffaf00] px-5 text-base font-medium capitalize text-[#171813]">
                      {str(data.switchIndustrial) || "Industrial"}
                    </span>
                    <span className="flex h-[46px] items-center bg-white px-5 text-base font-medium capitalize text-[#121212]">
                      {str(data.switchResidential) || "Residential"}
                    </span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-white/10 pb-3 @5xl/page:h-[71px] @5xl/page:flex-nowrap @5xl/page:pb-0 @5xl/page:pl-[171px]">
              <nav className="flex flex-wrap items-center gap-x-6 gap-y-1">
                {menu.map((item, index) => (
                  <span
                    key={index}
                    className={`inline-flex items-center gap-[10px] ${text} ${itemOutline(
                      index,
                      activeItem,
                    )}`}
                  >
                    {str(item.label) || "Menu item"}
                    {str(item.kind) !== "link" && (
                      <ChevronDown className="h-[18px] w-[18px]" aria-hidden />
                    )}
                  </span>
                ))}
              </nav>

              <span className="inline-flex h-14 shrink-0 items-center gap-4 rounded-full bg-[#ffaf00] px-8 text-base font-medium capitalize text-[#121212]">
                {str(data.ctaLabel)}
                <span aria-hidden>→</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

function SiteHeader(props: SectionProps) {
  return isResidentialHeader(props.data) ? (
    <ResidentialHeader {...props} />
  ) : (
    <OneRowHeader {...props} />
  );
}

function OneRowHeader({ data, activeItem = null }: SectionProps) {
  const logo = ref(data.logo);
  const menu = rows(data.menu);
  const topLinks = rows(data.topLinks);

  return (
    <header className="relative z-20" style={{ background: INK }}>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3 px-6 py-3 nb-measure @2xl/page:px-10">
        {/*
         * The logo carries its own white banner, so it sits straight on
         * the dark header. Only the typed fallback needs a box drawn
         * for it, and that box is a stand-in rather than the brand.
         */}
        {logo?.url ? (
          /*
           * Taller than the row and allowed to hang below it, which is
           * how the design has it: the banner reads as a plate fixed to
           * the header rather than as a picture sitting inside it. The
           * -mb keeps it from pushing the row open.
           */
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={fileUrl(logo.url)}
            alt="Nickel Bros"
            className="relative z-10 -mb-5 h-[72px] w-auto shrink-0 self-start"
          />
        ) : (
          <span className="flex h-[52px] shrink-0 items-center bg-white px-3 text-[13px] font-extrabold leading-[1.1] tracking-tight text-slate-900">
            NICKEL
            <br />
            BROS
          </span>
        )}

        {str(data.tagline) && (
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/55">
            {str(data.tagline)}
          </span>
        )}

        <nav className="ml-auto flex flex-wrap items-center gap-x-6 gap-y-1">
          {menu.map((item, index) => (
            <span
              key={index}
              className={`inline-flex items-center gap-0.5 text-[15px] font-medium capitalize text-white ${itemOutline(
                index,
                activeItem,
              )}`}
            >
              {str(item.label) || "Menu item"}
              {str(item.kind) !== "link" && (
                <ChevronDown className="h-4 w-4 text-white/70" aria-hidden />
              )}
            </span>
          ))}

          {topLinks.map((item, index) => (
            <span
              key={`top-${index}`}
              className="text-[13px] font-medium text-white/60"
            >
              {str(item.label) || "Link"}
            </span>
          ))}
        </nav>

        {/*
         * The side switch. Both halves are filled, because this is not a
         * toggle with an off state — it says which of two businesses you
         * are looking at, and the other one is still a real place to go.
         */}
        {(str(data.switchIndustrial) || str(data.switchResidential)) && (
          <span className="inline-flex shrink-0 overflow-hidden rounded-full border border-white/40">
            <span
              className="px-5 py-2 text-[15px] font-medium capitalize"
              style={{ background: AMBER, color: "#171813" }}
            >
              {str(data.switchIndustrial) || "Industrial"}
            </span>
            <span
              className="px-5 py-2 text-[15px] font-medium capitalize"
              style={{ background: "#ffffff", color: "#121212" }}
            >
              {str(data.switchResidential) || "Residential"}
            </span>
          </span>
        )}

        {str(data.ctaLabel) && (
          <span className="shrink-0">
            <ActionButton
              label={str(data.ctaLabel)}
              action={link(data.ctaAction)}
            />
          </span>
        )}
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
      className="px-6 py-12 nb-measure @2xl/page:px-10 @2xl/page:py-14"
      style={{ background: "#0a0c0f" }}
    >
      <div className="flex flex-wrap items-start justify-between gap-6 border-b border-white/10 pb-8">
        <div>
          <span className="block font-site text-2xl font-semibold tracking-tight text-white">
            NICKEL BROS
          </span>
          <p className="mt-2 max-w-[46ch] t-body text-white/55">
            {str(data.tagline)}
          </p>
        </div>

        <div className="@2xl/page:text-right">
          <span className="block text-lg font-semibold text-white">
            {str(data.phone)}
          </span>
          <span className="mt-1 block text-sm" style={{ color: AMBER }}>
            {str(data.email)}
          </span>
        </div>
      </div>

      <div className="mt-10 grid gap-10 @xl/page:grid-cols-2 @3xl/page:grid-cols-4">
        {columns.map((column, index) => (
          <div key={index} className={itemOutline(index, activeItem)}>
            <span
              className="block text-[13px] font-bold uppercase tracking-[0.18em]"
              style={{ color: AMBER }}
            >
              {str(column.title) || "Column"}
            </span>
            <ul className="mt-5 space-y-2">
              {rows(column.links).map((entry, i) => (
                <li
                  key={i}
                  className="text-[15px] leading-[22px] text-white/70"
                >
                  {str(entry.label) || "Link"}
                </li>
              ))}
            </ul>
          </div>
        ))}

        {offices.length > 0 && (
          <div>
            <span
              className="block text-[13px] font-bold uppercase tracking-[0.18em]"
              style={{ color: AMBER }}
            >
              Office Locations
            </span>
            <ul className="mt-5 space-y-6">
              {offices.map((office, index) => (
                <li key={index} className="text-[15px] leading-[22px]">
                  <span className="block text-white">
                    {str(office.name) || "Location"}
                  </span>
                  <span className="block whitespace-pre-line text-white/50">
                    {str(office.address)}
                  </span>
                  {(str(office.phone) || str(office.serving)) && (
                    <span className="block text-white/50">
                      {str(office.phone)}
                      {str(office.phone) && str(office.serving) ? <br /> : null}
                      {str(office.serving)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-7">
        <p className="text-[15px] text-white/45">{str(data.legal)}</p>
        <p className="flex flex-wrap items-center gap-x-7 gap-y-2">
          {social.map((item, index) => (
            <span key={index} className="text-[15px] text-white/70">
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
          className={`flex items-start gap-2.5 t-body ${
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
      className="grid gap-6 px-6 py-12 @2xl/page:grid-cols-2 @2xl/page:gap-12 nb-measure @2xl/page:px-10 @2xl/page:py-16"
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
            className="max-w-[52ch] t-body text-white/60 [&_a]:text-[#ffaf00]"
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
    <section className="nb-measure-split grid @2xl/page:grid-cols-2" style={{ background: INK }}>
      <Photo
        image={ref(data.image)}
        minHeight="min-h-[260px]"
        className={first ? "" : "@2xl/page:order-2"}
      />

      <div
        className={`flex flex-col justify-center gap-4 px-6 py-12 nb-measure @2xl/page:px-10 @2xl/page:py-14 ${
          first ? "" : "@2xl/page:order-1"
        }`}
      >
        <Eyebrow>{str(data.eyebrow)}</Eyebrow>
        <Display className="text-2xl font-extrabold text-white @2xl/page:text-3xl">
          {str(data.heading) || "Untitled heading"}
        </Display>
        {str(data.body) && (
          <div
            className="max-w-[52ch] t-body text-white/60 [&_a]:text-[#ffaf00]"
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

  /* White cells in a row, as the About page draws them: the figure over
     its label, a hairline between each, and no heading at all. */
  if (str(data.layout) === "cells") {
    return (
      <section className="grid bg-white nb-measure @2xl/page:grid-cols-3">
        {stats.map((stat, index) => (
          <div
            key={index}
            className={`flex flex-col justify-center gap-2 border border-[#92918c]/30 px-6 py-8 @7xl/page:min-h-[205px] @7xl/page:px-20 @7xl/page:py-12 ${itemOutline(
              index,
              activeItem,
            )}`}
          >
            <Display className="text-[40px] font-bold leading-none tracking-[-1px] text-[#121212] @7xl/page:text-[48px]">
              {str(stat.value) || "0"}
            </Display>
            <span className="text-base leading-[22px] tracking-[0.04em] text-black uppercase">
              {str(stat.label)}
            </span>
          </div>
        ))}
      </section>
    );
  }

  return (
    <section
      className="px-6 py-12 nb-measure @2xl/page:px-10 @2xl/page:py-14"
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
      className="grid gap-6 px-6 py-12 @2xl/page:grid-cols-2 @2xl/page:gap-12 nb-measure @2xl/page:px-10 @2xl/page:py-16"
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
              activeItem,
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
  const light = isLight(data.background);
  /* Stacked is the headline arrangement: one wide heading with the body
     under it. Side by side is for a heading that wants an argument next
     to it rather than beneath it. */
  const stacked = str(data.layout) === "stacked";

  const ink = light ? "text-slate-900" : "text-white";
  const muted = light ? "text-slate-900/70" : "text-white/60";

  return (
    <section
      className={`gap-6 px-6 py-12 @2xl/page:gap-12 nb-measure @2xl/page:px-10 @2xl/page:py-[50px] ${
        stacked ? "block" : "nb-measure-split grid @2xl/page:grid-cols-2"
      }`}
      style={{ background: light ? lightGround(data.background) : INK }}
      data-nb="statement"
    >
      <div>
        <span
          className={`block t-tag font-bold ${
            light ? "text-slate-900/55" : "text-white/55"
          }`}
        >
          {str(data.eyebrow)}
        </span>
        <Display
          className={`font-medium ${ink} ${
            stacked ? "mt-6 t-h2" : "mt-3 t-h3 font-medium"
          }`}
        >
          {str(data.heading) || "Untitled heading"}
        </Display>
      </div>

      <div className={`space-y-6 ${stacked ? "mt-3" : ""}`}>
        {str(data.body) && (
          <div
            className={`max-w-[898px] t-body [&_a]:text-[#ffaf00] ${muted}`}
            dangerouslySetInnerHTML={{ __html: str(data.body) }}
          />
        )}

        {show && statement && (
          <p
            className={`t-h3 max-w-[40ch] font-semibold ${ink}`}
          >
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
  const secondLabel = str(data.secondButtonLabel);
  const secondAction = { mode: "page" as const, href: str(data.secondButtonLink) };

  /* The dark band is the drawing's "Get started": a tag, a 68px heading,
     and the buttons on the right, level with the foot of the heading. */
  if (dark) {
    return (
      <section
        className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8 px-6 py-12 nb-measure @2xl/page:px-10 @2xl/page:py-16 @7xl/page:py-20"
        style={{ background: "#171813" }}
      >
        <div className="flex flex-col gap-5">
          <span className="t-tag font-bold" style={{ color: AMBER }}>
            {str(data.eyebrow)}
          </span>
          <Display className="t-h2 font-medium text-white">
            {str(data.heading) || "Untitled heading"}
          </Display>
          {str(data.subtext) && (
            <p className="t-body text-white/65">{str(data.subtext)}</p>
          )}
        </div>

        <div className="flex flex-wrap gap-4">
          <Pill
            label={str(data.buttonLabel)}
            action={{ mode: "page", href: str(data.buttonLink) }}
            tone="amber"
            padX={6}
            gap={5}
          />
          <Pill
            label={secondLabel}
            action={secondAction}
            tone="outlineSoft"
            padX={6}
            gap={5}
          />
        </div>
      </section>
    );
  }

  /* The yellow band as a division's page draws it: a 68px heading, and a
     solid ink button beside a white one. Chosen by the second button's
     white style, which is the one thing only that drawing has. */
  if (str(data.secondButtonTone) === "white") {
    return (
      <section
        className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8 px-6 py-12 nb-measure @2xl/page:px-10 @2xl/page:py-16"
        style={{ background: AMBER }}
      >
        <div className="flex flex-col gap-5">
          <span className="t-tag font-bold text-[#171813]">
            {str(data.eyebrow)}
          </span>
          <Display className="t-h2 font-medium text-[#171813]">
            {str(data.heading) || "Untitled heading"}
          </Display>
          {str(data.subtext) && (
            <p className="t-body text-black/60">{str(data.subtext)}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-4">
          <Pill
            label={str(data.buttonLabel)}
            action={{ mode: "page", href: str(data.buttonLink) }}
            tone="ink"
            padX={6}
            gap={5}
          />
          <Pill
            label={secondLabel}
            action={secondAction}
            tone="white"
            padX={6}
            gap={5}
          />
        </div>
      </section>
    );
  }

  return (
    <section
      className="flex flex-wrap items-center justify-between gap-6 px-6 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-12"
      style={{ background: AMBER }}
    >
      <div>
        <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-slate-900/55">
          {str(data.eyebrow)}
        </span>
        <Display className="mt-2 max-w-[26ch] text-2xl font-extrabold text-slate-900 @2xl/page:text-3xl">
          {str(data.heading) || "Untitled heading"}
        </Display>
        {str(data.subtext) && (
          <p className="mt-2 text-sm text-slate-900/65">{str(data.subtext)}</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <ActionButton
          label={str(data.buttonLabel)}
          action={{ mode: "page", href: str(data.buttonLink) }}
          tone="ink"
        />
        <ActionButton
          label={secondLabel}
          action={secondAction}
          tone="outline"
        />
      </div>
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

  if (str(data.layout) === "framed") {
    const clusters = rows(data.clusters);
    const caption = str(data.mapCaption);
    const foot = blocks[0];

    return (
      <section
        className="flex flex-col gap-8 px-6 py-12 nb-measure @2xl/page:px-10 @7xl/page:gap-[33px] @7xl/page:py-[60px]"
        style={{ background: "#f4f1e9" }}
      >
        <div className="flex flex-col gap-4">
          <span className="t-tag font-bold text-[#121212]">
            {str(data.eyebrow)}
          </span>
          <Display className="t-h2 font-medium text-[#121212]">
            {str(data.heading) || "Untitled heading"}
          </Display>
        </div>

        <div className="grid gap-6 @5xl/page:grid-cols-[minmax(0,824fr)_minmax(0,536fr)] @7xl/page:gap-10">
          <div className="relative h-[280px] overflow-hidden bg-[#dfe5ea] @2xl/page:h-[400px] @7xl/page:h-[520px]">
            {map?.url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={fileUrl(map.url)}
                alt={str(data.mapAlt) || map.alt || ""}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : null}

            {clusters.map((row, index) => (
              <span
                key={index}
                className={`absolute flex h-8 w-12 items-center justify-center rounded-full border-[5px] border-[#ffaf00]/35 bg-[#ffaf00] text-[10px] font-extrabold text-[#171813] drop-shadow-[0_8px_11px_rgba(23,24,19,0.18)] @7xl/page:h-[42px] @7xl/page:w-[67px] ${itemOutline(
                  index,
                  activeItem,
                )}`}
                style={{
                  left: `${Number(row.x) || 0}%`,
                  top: `${Number(row.y) || 0}%`,
                }}
              >
                {str(row.count)}
              </span>
            ))}

            {caption && (
              <span className="t-tag absolute bottom-4 left-4 rounded-full bg-white/80 px-4 py-2 font-bold text-[#171813] backdrop-blur-[4px] @7xl/page:bottom-7 @7xl/page:left-7">
                {caption}
              </span>
            )}
          </div>

          <div
            className="flex flex-col justify-between gap-8 p-6 @7xl/page:p-10"
            style={{ background: AMBER }}
          >
            <div className="flex flex-col gap-5">
              <p className="t-h3 font-medium text-[#1c1e1a]">
                {str(data.lead)}
              </p>
              {str(data.leadNote) && (
                <p className="t-body text-black/60">{str(data.leadNote)}</p>
              )}
            </div>
            {foot && (
              <div className="flex flex-col gap-3">
                <span className="t-tag font-bold text-[#171813]">
                  {str(foot.label)}
                </span>
                <p className="t-h3 whitespace-pre-line font-medium text-[#1c1e1a]">
                  {str(foot.text)}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="nb-measure-split grid @2xl/page:grid-cols-2">
      <div className="flex flex-col justify-center gap-5 bg-[#e9edf1] px-6 py-12 nb-measure @2xl/page:px-10 @2xl/page:py-14">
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
            <p className="mt-1 t-body text-slate-600">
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
                  <span className="rounded bg-[#ffaf00] px-2 py-0.5 text-[9px] font-bold text-slate-900">
                    {str(data.viewLabel) || "View"}
                  </span>
                </span>
              </span>
            </div>
          ))}

          {data.showBulkPrint !== false && (
            <span className="block rounded-lg bg-[#ffaf00] py-2 text-center text-[11px] font-bold text-slate-900">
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
    <section className="px-6 py-10 nb-measure @2xl/page:px-10" style={{ background: INK }}>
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
                    ? "bg-[#ffaf00] text-slate-900"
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
                  <span className="block text-[9px] font-bold uppercase tracking-[0.16em] text-[#ffaf00]">
                    Solution
                  </span>
                  <p className="text-[11px] leading-relaxed text-white/55">
                    The one-line summary written on the project in Industrial
                    Portfolio.
                  </p>
                </>
              )}
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#ffaf00]">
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
      className={`px-6 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-14 ${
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
            className={`mt-3 max-w-[46ch] t-body ${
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
                dark ? "bg-[#ffaf00] text-slate-900" : "bg-[#141b2d] text-white"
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
    ? [
        project.client,
        project.location,
        project.year ? String(project.year) : "",
      ]
        .filter(Boolean)
        .join(" | ")
    : "";

  return (
    <section
      className="relative isolate overflow-hidden"
      style={{ background: INK }}
    >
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

      <div className="space-y-3 px-6 py-16 nb-measure @2xl/page:px-10 @2xl/page:py-24">
        {data.showSector !== false && (
          <Linked className="w-fit">
            <span className="block px-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffaf00]">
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

  const card = (label: string, body: string, tone: "ink" | "amber") => (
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
        "ink",
      )}
      {card(
        str(data.solutionLabel) || "The Solution",
        plainText(localText(project?.solution)),
        "amber",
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
  const cols =
    str(data.columns) === "three"
      ? "@md/page:grid-cols-3"
      : "@md/page:grid-cols-2";

  return (
    <section className="px-1 py-1" style={{ background: INK }}>
      <Linked>
        <span className={`grid gap-1 ${cols}`}>
          {(photos.length ? photos.slice(0, 6) : [null, null]).map(
            (photo, i) => (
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
            ),
          )}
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

      <div className="grid gap-6 px-6 py-8 @2xl/page:grid-cols-2 nb-measure @2xl/page:px-10">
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
                ),
              )}
            </span>
          </Linked>
        </div>

        <div className="space-y-3">
          <span className="block text-[9px] font-bold uppercase tracking-[0.16em] text-white/35">
            Asking price
          </span>
          <Linked className="w-fit">
            <Display className="px-1 text-4xl font-extrabold text-[#ffaf00]">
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
  value &&
  typeof value === "object" &&
  "label" in (value as Record<string, unknown>)
    ? str((value as Record<string, unknown>).label)
    : "";

function HomeVideo({ data, record }: SectionProps) {
  const house = record?.kind === "house" ? (record.raw as House) : null;
  if (data.hideWhenEmpty !== false && record && !house?.videoUrl) return null;

  return (
    <section className="px-6 py-10 nb-measure @2xl/page:px-10" style={{ background: INK }}>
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
    <section className="px-6 py-10 nb-measure @2xl/page:px-10" style={{ background: INK }}>
      <Display className="text-2xl font-extrabold text-white">
        {str(data.heading) || "About The Home"}
      </Display>
      <Linked className="mt-4">
        <div
          className="max-w-[70ch] px-1 text-[13px] leading-relaxed text-white/60 [&_a]:text-[#ffaf00]"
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
    <section className="px-6 py-10 nb-measure @2xl/page:px-10" style={{ background: INK }}>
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
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/* ------------------------------------------------------------------ */
/* Home page                                                           */
/* ------------------------------------------------------------------ */

/**
 * Which side of the business a switched section should open on.
 *
 * The first one that actually has something to show, not always the first
 * one in the list: a section whose only quote is residential should not
 * greet a visitor with an empty industrial panel.
 */
function firstStockedSide(items: Record<string, unknown>[]): string {
  const fallback = BUSINESS_SIDES[0].value;
  const stocked = BUSINESS_SIDES.find((side) =>
    items.some((item) => (str(item.side) || fallback) === side.value),
  );
  return (stocked ?? BUSINESS_SIDES[0]).value;
}

function HeroGateway({ data, activeItem = null }: SectionProps) {
  const image = ref(data.backgroundImage);
  const overlay = typeof data.overlay === "number" ? data.overlay : 45;
  const links = rows(data.links);
  const note = str(data.noteHighlight);
  const tail = str(data.noteTail);

  /* A division's own page has a different opening from the front door: an
     eyebrow, a 68px heading, and a line under a rule with the buttons
     beside it, rather than an 80px heading with the buttons below. */
  const eyebrow = str(data.eyebrow);
  const lead = str(data.body);
  const medium = str(data.headingSize) === "medium";

  const buttons = links.map((row, index) => (
    <span
      key={index}
      data-nb="hero-action"
      className={itemOutline(index, activeItem)}
    >
      <Pill
        label={str(row.label)}
        action={link(row.action)}
        tone={str(row.tone) === "outline" ? "outline" : "amber"}
        padX={lead ? 6 : 8}
      />
    </span>
  ));

  /* A banner is a page's own opening rather than the front door: about
     two-thirds of a screen, the heading and one sentence at the foot of
     the photo on a gradient, nothing else. */
  if (str(data.size) === "banner") {
    return (
      <section
        className="relative isolate flex min-h-[380px] flex-col justify-end overflow-hidden @2xl/page:min-h-[460px] @7xl/page:min-h-[622px]"
        style={{ background: "#171813" }}
        data-nb="hero"
      >
        {image?.url ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={fileUrl(image.url)}
            alt={image.alt ?? ""}
            data-nb="hero-photo"
            className="absolute inset-0 -z-10 h-full w-full object-cover"
          />
        ) : null}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#1c1e1a]/80 to-transparent" />

        <div className="px-6 pb-12 pt-28 nb-measure @2xl/page:px-10 @7xl/page:pb-20">
          {eyebrow && (
            <span
              className="t-tag mb-4 block font-bold"
              style={{ color: AMBER }}
            >
              {eyebrow}
            </span>
          )}
          <Display
            data-nb="hero-heading"
            className="t-h2 block whitespace-pre-line font-medium text-white"
          >
            {str(data.heading) || "Untitled heading"}
          </Display>
          {lead && (
            <p className="mt-5 max-w-[611px] whitespace-pre-line text-xl leading-[27.5px] text-white @7xl/page:mt-7">
              {lead}
            </p>
          )}
          {links.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-3">{buttons}</div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      className="relative isolate flex min-h-[380px] flex-col justify-end overflow-hidden @2xl/page:min-h-[560px]"
      style={{ background: INK }}
      data-nb="hero"
    >
      {image?.url ? (
        /* Oversized so the parallax on the site has somewhere to travel
           without baring the edge of the photograph. */
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={fileUrl(image.url)}
          alt={image.alt ?? ""}
          data-nb="hero-photo"
          className="absolute -inset-y-[8%] inset-x-0 -z-10 h-[116%] w-full object-cover"
        />
      ) : null}

      {/* A flat wash for legibility, then a foot gradient so the headline
          sits on the dark end of the photo rather than on a grey film. */}
      <div
        className="absolute inset-0 -z-10 bg-black"
        style={{ opacity: overlay / 100 }}
      />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-gradient-to-t from-black/75 to-transparent" />

      <div className="px-6 pb-8 pt-28 nb-measure @2xl/page:px-10 @2xl/page:pb-10 @2xl/page:pt-44">
        {eyebrow && (
          <div className="mb-4 flex items-center gap-3 @2xl/page:mb-6">
            <span
              className="block h-px w-10 shrink-0"
              style={{ background: AMBER }}
            />
            <span className="t-tag font-bold" style={{ color: AMBER }}>
              {eyebrow}
            </span>
          </div>
        )}

        <span className="block overflow-hidden">
          <Display
            data-nb="hero-heading"
            className={`block whitespace-pre-line font-medium text-white ${
              medium ? "t-h2 max-w-[820px]" : "t-h1 max-w-[17ch]"
            }`}
          >
            {str(data.heading) || "Untitled heading"}
          </Display>
        </span>

        {lead ? (
          /* The rule is the drawing's: a hairline across the foot of the
             photograph, with the sentence and the buttons hung from it. */
          <div className="mt-6 flex flex-wrap items-center gap-x-10 gap-y-5 border-t border-white/30 pt-6 @2xl/page:mt-8 @2xl/page:max-w-[829px]">
            <p className="whitespace-pre-line t-body text-white">{lead}</p>
            <div className="flex flex-wrap gap-3">{buttons}</div>
          </div>
        ) : (
        <div className="mt-7 flex flex-wrap items-end justify-between gap-5">
          <div className="flex flex-wrap gap-3">{buttons}</div>

          {(note || tail) && (
            <p data-nb="hero-note" className="text-sm font-semibold text-white">
              <span style={{ color: AMBER }}>{note}</span>
              {note && tail ? " " : ""}
              {tail}
            </p>
          )}
        </div>
        )}
      </div>
    </section>
  );
}

function StoryTimeline({ data, activeItem = null }: SectionProps) {
  const light = isLight(data.background);
  const milestones = rows(data.milestones);
  const railRef = React.useRef<HTMLDivElement | null>(null);
  const rail = useRail(railRef);

  /* A milestone with a body opens; one without is just a label, and a
     chevron on it would promise something that is not there. */
  const [open, setOpen] = React.useState<number | null>(null);

  const ink = light ? "text-slate-900" : "text-white";
  const hairline = light ? "#0f111526" : "#ffffff26";

  return (
    <section
      className={`overflow-hidden pb-12 @2xl/page:pb-[50px] ${
        str(data.heading) || str(data.buttonLabel)
          ? "pt-12 @2xl/page:pt-[50px]"
          : "pt-0"
      }`}
      style={{ background: light ? lightGround(data.background) : INK }}
      data-nb="timeline"
    >
      {(str(data.heading) || str(data.buttonLabel)) && (
        <div className="flex flex-wrap items-center justify-between gap-5 px-6 nb-measure @2xl/page:px-10">
          <Display
            className={`t-h2 font-medium ${ink}`}
            data-nb="reveal"
          >
            {str(data.heading) || "Untitled heading"}
          </Display>
          <Pill
            label={str(data.buttonLabel)}
            action={link(data.buttonAction)}
            tone="amber"
          />
        </div>
      )}

      {milestones.length > 0 && (
        <>
          {/* The row runs past the edge on purpose: a timeline that ends at
              the margin looks finished, and this one carries on. */}
          <div
            ref={railRef}
            onScroll={rail.onScroll}
            data-nb="rail"
            className={`nb-rail flex gap-6 overflow-x-auto px-6 nb-measure @2xl/page:px-10 ${
              str(data.heading) || str(data.buttonLabel)
                ? "mt-9 @7xl/page:mt-[50px]"
                : "mt-0"
            }`}
          >
            {milestones.map((row, index) => {
              const photo = ref(row.image);
              const body = str(row.body);
              const isOpen = open === index;

              return (
                <article
                  key={index}
                  className={`w-[300px] shrink-0 @2xl/page:w-[330px] @7xl/page:w-[391px] ${itemOutline(
                    index,
                    activeItem,
                  )}`}
                >
                  <div
                    className={`relative h-[180px] overflow-hidden @7xl/page:h-[254px] ${
                      light ? "bg-slate-900/10" : "bg-white/[0.06]"
                    }`}
                  >
                    {photo?.url ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={fileUrl(photo.url)}
                        alt={photo.alt ?? ""}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    ) : null}
                  </div>

                  {/* One rule runs the length of the row rather than one per
                      card: the line is the timeline, and a line in pieces is
                      a row of cards. The gap is bridged by the negative
                      margin on each side. */}
                  <div
                    className="relative mt-7 -mx-3 h-px @7xl/page:mt-16"
                    style={{ background: hairline }}
                  >
                    <span
                      className="absolute -top-[3px] left-3 h-[7px] w-[7px] rounded-full"
                      style={{ background: AMBER }}
                    />
                  </div>

                  <div className="mt-5 flex items-baseline justify-between gap-3">
                    <Display
                      className={`text-3xl font-medium ${
                        str(data.yearSize) === "medium"
                          ? "@7xl/page:text-[32px] @7xl/page:leading-[48px] @7xl/page:tracking-[-1px]"
                          : "@7xl/page:text-5xl"
                      } ${ink}`}
                    >
                      {str(row.year) || "Year"}
                    </Display>
                    <span
                      className="text-xs font-semibold tabular-nums @7xl/page:text-base"
                      style={{ color: AMBER }}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  {body ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpen(isOpen ? null : index);
                      }}
                      className={`mt-2 flex w-full cursor-pointer items-center justify-between gap-3 border-b pb-2 text-left ${
                        light ? "border-slate-900/15" : "border-white/15"
                      }`}
                      style={{ borderColor: hairline }}
                    >
                      <span className={`text-[15px] font-medium ${ink}`}>
                        {str(row.title)}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition-transform ${ink} ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  ) : (
                    <p className={`mt-2 text-[15px] font-medium ${ink}`}>
                      {str(row.title)}
                    </p>
                  )}

                  {isOpen && body && (
                    <p
                      className={`mt-3 t-body ${
                        light ? "text-slate-900/60" : "text-white/55"
                      }`}
                    >
                      {body}
                    </p>
                  )}
                </article>
              );
            })}
          </div>

          <RailArrows
            railRef={railRef}
            at={rail.at}
            className="mt-8 px-6 nb-measure @2xl/page:px-10"
          />
        </>
      )}
    </section>
  );
}

/**
 * The two doors: Industrial and Residential.
 *
 * At rest each panel is a photograph with the name of the business on
 * it and one line under that. Point at one and the photograph gives
 * way to amber, the line is replaced by what that side actually does,
 * and the way in appears — half a second, on the curve the design
 * names.
 *
 * The swap is CSS rather than script. It costs nothing, it runs in the
 * editor's preview as readily as on the site, and a pointer that
 * cannot hover never starts it: on a touch screen the panel simply
 * carries its button from the first moment, since there is no second
 * state to reach.
 */
function DuoPanels({ data, activeItem = null }: SectionProps) {
  const panels = rows(data.panels);
  const tall = str(data.height) !== "short";

  return (
    /* Clipped, because on the site these arrive from their own sides and
       a panel that is briefly off the edge would otherwise give the whole
       page a horizontal scrollbar. */
    <section
      data-nb="duo"
      className={`grid overflow-hidden ${
        panels.length > 2
          ? "@2xl/page:grid-cols-3"
          : "nb-split-60 @2xl/page:grid-cols-2"
      }`}
      style={{ background: INK }}
    >
      {panels.map((row, index) => {
        const photo = ref(row.image);
        const body = str(row.body);
        const hotHeading = str(row.hoverHeading);
        const hotBody = str(row.hoverBody);
        const label = str(row.buttonLabel);

        return (
          <div
            key={index}
            data-nb="panel"
            className={`nb-panel ${
              tall ? "" : "nb-panel-short"
            } relative isolate flex flex-col justify-end overflow-hidden px-6 py-8 @2xl/page:px-10 @2xl/page:py-10 @6xl/page:p-[60px] ${itemOutline(
              index,
              activeItem,
            )}`}
          >
            <div className="nb-panel-photo absolute inset-0 -z-20">
              {photo?.url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={fileUrl(photo.url)}
                  alt={photo.alt ?? ""}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full bg-white/[0.06]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            </div>

            {/* The amber lies over the photograph rather than replacing
                it, so returning to rest has nothing to fetch back. */}
            <div
              className="nb-panel-wash absolute inset-0 -z-10"
              style={{ background: AMBER }}
            />

            <Display className="nb-panel-title t-h2 font-medium">
              {str(row.title) || "Panel title"}
            </Display>

            {/* One cell, two things stacked in it. A grid rather than
                absolute positioning, because the cell then takes the
                height of whichever line is taller and neither can land
                on top of the name above them. */}
            <div className="nb-panel-swap mt-4 grid max-w-[600px] [&>*]:col-start-1 [&>*]:row-start-1">
              {body && <p className="nb-panel-rest t-h3">{body}</p>}

              {(hotHeading || hotBody) && (
                <div className="nb-panel-hot text-[#171813]">
                  {hotHeading && <p className="t-h3">{hotHeading}</p>}
                  {hotBody && <p className="t-body mt-4">{hotBody}</p>}
                </div>
              )}
            </div>

            {label && (
              <div className="nb-panel-cta mt-8">
                <Pill label={label} action={link(row.action)} tone="ink" />
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
function Testimonials({ data, activeItem = null }: SectionProps) {
  const light = !str(data.background) || isLight(data.background);
  const quotes = rows(data.quotes);
  const sides = data.showSides !== false;

  const [side, setSide] = React.useState(() =>
    firstStockedSide(sides ? quotes : []),
  );
  const [picked, setPicked] = React.useState(0);
  const [held, setHeld] = React.useState(false);

  const shown = sides
    ? quotes.filter((q) => (str(q.side) || BUSINESS_SIDES[0].value) === side)
    : quotes;

  /* The panel wins: opening a quote in the editor should show that quote,
     whichever one the preview was sitting on. */
  const open = quotes[activeItem ?? -1];
  const current =
    open && shown.includes(open)
      ? open
      : shown[Math.min(picked, Math.max(shown.length - 1, 0))];
  const currentIndex = current ? shown.indexOf(current) : 0;

  /*
   * The quotes move on by themselves.
   *
   * A timeout rather than an interval, keyed on which quote is up, so
   * clicking a dot buys a full seven seconds rather than landing in
   * whatever was left of someone else's tick. It stops while a pointer
   * is on the quote, stops while a quote is open in the editor — moving
   * off what is being edited would be its own small betrayal — and does
   * not start at all for a reader who has asked for less movement, who
   * can still move through them by hand.
   */
  const count = shown.length;
  const editing = Boolean(open);

  React.useEffect(() => {
    if (count < 2 || held || editing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(
      () => setPicked((currentIndex + 1) % count),
      7000,
    );
    return () => window.clearTimeout(id);
  }, [count, held, editing, currentIndex, side]);

  const ink = light ? "text-slate-900" : "text-white";
  const muted = light ? "text-slate-900/55" : "text-white/55";

  return (
    /* Centred, not stacked at the top: the heading on the left is
       shorter than the quote beside it more often than not, and the
       design hangs the pair from the middle. */
    <section
      className="grid gap-8 px-6 py-12 @2xl/page:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)] @2xl/page:items-center @2xl/page:gap-10 nb-measure @2xl/page:px-10 @2xl/page:py-[50px]"
      style={{ background: light ? lightGround(data.background) : INK }}
    >
      <div>
        <span className={`block t-tag font-bold ${muted}`}>
          {str(data.eyebrow)}
        </span>
        <Display className={`mt-3 max-w-[12ch] t-h2 font-medium ${ink}`}>
          {str(data.heading) || "Untitled heading"}
        </Display>

        {sides && (
          <div className="mt-7">
            <SideSwitch
              value={side}
              onChange={(next) => {
                setSide(next);
                setPicked(0);
              }}
              dark={!light}
            />
          </div>
        )}
      </div>

      <figure
        className={`relative border-t pt-8 ${
          light ? "border-slate-900/15" : "border-white/15"
        }`}
        onPointerEnter={() => setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onFocusCapture={() => setHeld(true)}
        onBlurCapture={() => setHeld(false)}
      >
        <span
          className="absolute right-0 top-4 font-site text-[56px] leading-none @3xl/page:text-[80px]"
          style={{ color: AMBER }}
          aria-hidden
        >
          &ldquo;
        </span>

        <div key={`${side}-${currentIndex}`} className="nb-quote">
          <blockquote className={`t-h3 max-w-[768px] font-medium ${ink}`}>
            {current
              ? str(current.quote)
              : "No quote for this side of the business yet."}
          </blockquote>

          {current && (
            <figcaption className={`mt-7 t-tag font-bold ${muted}`}>
              {str(current.attribution)}
            </figcaption>
          )}
        </div>

        {shown.length > 1 && (
          <div className="mt-5 flex items-center gap-2">
            {shown.map((_, index) => (
              <button
                key={index}
                type="button"
                aria-label={`Quote ${index + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setPicked(index);
                }}
                className="h-1.5 cursor-pointer rounded-full transition-all"
                style={{
                  width: index === currentIndex ? 32 : 22,
                  background:
                    index === currentIndex
                      ? AMBER
                      : light
                        ? "#0f111526"
                        : "#ffffff30",
                }}
              />
            ))}
          </div>
        )}
      </figure>
    </section>
  );
}
function PhotoRow({ data, activeItem = null }: SectionProps) {
  const light = !str(data.background) || isLight(data.background);
  const photos = rows(data.photos);
  const railRef = React.useRef<HTMLDivElement | null>(null);
  const rail = useRail(railRef);

  /* Framed is the Residential drawing: the row starts at the page margin
     rather than the edge, 20 between photographs, each cut to 768:521. */
  const framed = str(data.layout) === "framed";

  return (
    <section
      className={`overflow-hidden pb-10 ${
        framed ? "@2xl/page:pb-11" : "@2xl/page:pb-[50px]"
      }`}
      style={{ background: light ? lightGround(data.background) : INK }}
      data-nb="photo-row"
    >
      <div
        ref={railRef}
        onScroll={rail.onScroll}
        data-nb="rail"
        className={`nb-rail flex overflow-x-auto ${
          framed ? "gap-5 px-6 nb-measure @2xl/page:px-10" : "gap-2"
        }`}
      >
        {photos.map((row, index) => {
          const photo = ref(row.image);
          return (
            <figure
              key={index}
              /*
               * One height for the row, and each photograph takes the
               * width its own proportions ask for. Forcing them all to
               * one shape meant cropping into every one of them — a
               * barge loses its length, a tall lift loses its height,
               * which is the part worth seeing. Mixed widths also read
               * as a row of photographs rather than a carousel of
               * identical slots.
               */
              className={`relative h-[220px] shrink-0 @2xl/page:h-[340px] @5xl/page:h-[440px] ${
                framed
                  ? "aspect-[768/521] @7xl/page:h-[604px]"
                  : `@7xl/page:h-[543px] ${
                      photo?.url ? "w-auto" : "w-[62%] @2xl/page:w-[420px]"
                    }`
              } ${itemOutline(index, activeItem)}`}
            >
              {photo?.url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={fileUrl(photo.url)}
                  alt={photo.alt ?? str(row.caption)}
                  className={
                    framed
                      ? "absolute inset-0 h-full w-full object-cover"
                      : "block h-full w-auto max-w-none"
                  }
                />
              ) : (
                <div
                  className={`absolute inset-0 ${
                    light ? "bg-slate-900/10" : "bg-white/[0.06]"
                  }`}
                />
              )}
            </figure>
          );
        })}
      </div>

      {data.showArrows !== false && (
        <RailArrows
          railRef={railRef}
          at={rail.at}
          className="mt-5 px-6 nb-measure @2xl/page:px-10"
        />
      )}
    </section>
  );
}

function FaqAccordion({ data, activeItem = null }: SectionProps) {
  const light = !str(data.background) || isLight(data.background);
  const questions = rows(data.questions);
  const sides = data.showSides !== false;

  const [side, setSide] = React.useState(() =>
    firstStockedSide(sides ? questions : []),
  );

  /* Several answers open at once, as the design shows them. An accordion
     that closes the last answer to show the next makes comparing two of
     them a chore, and these are the questions people compare. */
  const [closed, setClosed] = React.useState<Set<number>>(() => new Set());

  const shown = sides
    ? questions.filter((q) => (str(q.side) || BUSINESS_SIDES[0].value) === side)
    : questions;

  const fromPanel = questions[activeItem ?? -1];
  const ink = light ? "text-slate-900" : "text-white";
  const muted = light ? "text-slate-900/55" : "text-white/55";
  const rule = light ? "border-slate-900/15" : "border-white/15";

  return (
    <section
      className="grid gap-8 px-6 py-12 @2xl/page:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)] @2xl/page:gap-14 nb-measure @2xl/page:px-10 @2xl/page:py-[50px] @7xl/page:grid-cols-[minmax(0,477fr)_minmax(0,883fr)] @7xl/page:gap-0"
      style={{ background: light ? lightGround(data.background) : INK }}
    >
      <div>
        <span
          className={`block t-tag font-bold ${muted}`}
        >
          {str(data.eyebrow)}
        </span>
        <Display
          className={`mt-4 max-w-[11ch] t-h2 font-medium ${ink}`}
        >
          {str(data.heading) || "Untitled heading"}
        </Display>

        {sides && (
          <div className="mt-7">
            <SideSwitch
              value={side}
              onChange={(next) => {
                setSide(next);
                setClosed(new Set());
              }}
              dark={!light}
            />
          </div>
        )}
      </div>

      <div>
        {shown.length === 0 && (
          <p className={`border-t pt-6 text-sm ${rule} ${muted}`}>
            No questions for this side of the business yet.
          </p>
        )}

        {shown.map((row, index) => {
          const answer = str(row.answer);
          /* An answered question starts open and a visitor can fold it
             away; a question opened in the panel is opened here too, so
             editing an answer does not mean hunting for it. */
          const isOpen =
            row === fromPanel || (Boolean(answer) && !closed.has(index));

          return (
            <div
              key={index}
              className={`border-t ${rule} ${itemOutline(
                questions.indexOf(row),
                activeItem,
              )}`}
            >
              <button
                type="button"
                disabled={!answer}
                onClick={(e) => {
                  e.stopPropagation();
                  setClosed((prev) => {
                    const next = new Set(prev);
                    if (next.has(index)) next.delete(index);
                    else next.add(index);
                    return next;
                  });
                }}
                className={`flex w-full items-center justify-between gap-6 py-6 text-left ${
                  answer ? "cursor-pointer" : "cursor-default"
                }`}
              >
                <span className={`t-h4 font-semibold ${ink}`}>
                  {str(row.question) || "Question"}
                </span>
                <span className={`shrink-0 text-xl ${ink}`} aria-hidden>
                  {isOpen ? "−" : "+"}
                </span>
              </button>

              {isOpen && answer && (
                <p
                  className={`t-body max-w-[68ch] pb-7 ${muted}`}
                >
                  {answer}
                </p>
              )}
            </div>
          );
        })}

        <div className={`border-t pt-8 ${rule}`}>
          <Pill
            label={str(data.buttonLabel)}
            action={link(data.buttonAction)}
            tone={light ? "outlineDark" : "outline"}
          />
        </div>
      </div>
    </section>
  );
}

function Newsletter({ data }: SectionProps) {
  const tone = str(data.background) || "amber";
  const ground = tone === "ink" ? INK : tone === "bone" ? BONE : AMBER;
  const dark = tone === "ink";

  const ink = dark ? "text-white" : "text-slate-900";
  const muted = dark ? "text-white/60" : "text-slate-900/70";

  return (
    <section
      className="grid gap-8 px-6 py-12 @2xl/page:grid-cols-2 @2xl/page:gap-10 nb-measure @2xl/page:px-10 @2xl/page:py-[50px]"
      style={{ background: ground }}
    >
      <div>
        <span
          className={`block t-tag font-bold ${muted}`}
        >
          {str(data.eyebrow)}
        </span>
        <Display
          className={`mt-4 max-w-[660px] t-h2 font-medium ${ink}`}
        >
          {str(data.heading) || "Untitled heading"}
        </Display>
        {str(data.body) && (
          <p className={`mt-4 max-w-[660px] t-body ${muted}`}>
            {str(data.body)}
          </p>
        )}
      </div>

      {/* A rule rather than a box: the band is already a block of colour,
          and a second one inside it fights with the heading. */}
      <div className="flex flex-col justify-center gap-4">
        <span
          className={`flex h-[58px] items-center border-b text-base ${
            dark
              ? "border-white/30 text-white/50"
              : "border-slate-900/30 text-slate-900/50"
          }`}
        >
          {str(data.placeholder) || "Email address"}
        </span>
        <span className="self-end">
          <Pill
            label={str(data.buttonLabel) || "Subscribe"}
            tone={dark ? "amber" : "ink"}
          />
        </span>
      </div>
    </section>
  );
}

/**
 * A heading, some prose and whatever pictures came with it.
 *
 * This is the shape every page had before the section library existed,
 * and most of the site is still made of it. It is the plainest thing
 * the renderer can draw and it has to stay that way: these sections
 * carry no layout of their own, only words.
 *
 * An empty one draws nothing. Pages imported from the old site arrived
 * with rows of blank sections, and a blank section is a gap in the
 * page, not a thing to reserve space for.
 */
function RichText({ data, activeItem = null }: SectionProps) {
  const light = !str(data.background) || isLight(data.background);
  const heading = str(data.heading);
  const body = str(data.body);
  const media = rows(data.media);

  if (!heading && !body && !media.length) return null;

  const ink = light ? "text-slate-900" : "text-white";
  const muted = light ? "text-slate-900/70" : "text-white/70";

  return (
    <section
      className="nb-measure px-6 py-12 @2xl/page:px-10 @2xl/page:py-16"
      style={{ background: light ? lightGround(data.background) : INK }}
    >
      {heading && (
        <Display className={`t-h2 max-w-[20ch] font-medium ${ink}`}>
          {heading}
        </Display>
      )}

      {body && (
        <div
          className={`t-body mt-6 max-w-[70ch] [&_a]:text-[#ffaf00] [&_a]:underline [&_li]:mt-1 [&_p+p]:mt-4 [&_ul]:list-disc [&_ul]:pl-5 ${muted}`}
          dangerouslySetInnerHTML={{ __html: body }}
        />
      )}

      {media.length > 0 && (
        <div className="mt-10 grid gap-4 @xl/page:grid-cols-2 @3xl/page:grid-cols-3">
          {media.map((row, index) => {
            const photo = ref(row.image) ?? ref(row);
            if (!photo?.url) return null;
            return (
              <figure
                key={index}
                className={`relative aspect-[4/3] overflow-hidden ${itemOutline(
                  index,
                  activeItem,
                )}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={fileUrl(photo.url)}
                  alt={photo.alt ?? ""}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </figure>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Residential home                                                    */
/* ------------------------------------------------------------------ */

/** The text-and-arrow the drawing ends each photo card with. */
function CardLink({ label, className = "" }: { label: string; className?: string }) {
  if (!label) return null;
  return (
    <span
      className={`inline-flex items-center gap-2 text-base font-medium ${className}`}
    >
      {label}
      <ArrowRight className="h-4 w-4" />
    </span>
  );
}

/**
 * Story cards beside a heading.
 *
 * One card is a screenful of its own — 924 wide, taller than a hero's text —
 * so the row is a rail with the arrows under the heading rather than a grid.
 * The rail runs to the edge of the page and the heading column to the page's
 * own margin, which is why the two halves do not share one padded box.
 */
function NewsRail({ data, activeItem = null }: SectionProps) {
  const items = rows(data.items);
  const railRef = React.useRef<HTMLDivElement | null>(null);
  const rail = useRail(railRef);

  return (
    <section
      className="overflow-hidden pb-9 pt-10"
      style={{ background: BONE }}
    >
      <div className="flex flex-col gap-8 @5xl/page:flex-row @5xl/page:gap-10">
        {/* The page's margin on the left only: the rail beside it runs on to
            the edge of the page, so this column cannot be padded on both
            sides. `nb-measure` is plain CSS and a utility would lose to it,
            hence the inline value. */}
        <div
          className="px-6 nb-measure @2xl/page:px-10 @5xl/page:shrink-0"
          style={{ paddingRight: 0 }}
        >
          <div className="flex h-full flex-col justify-between gap-8 pr-6 @2xl/page:pr-10 @5xl/page:w-[403px] @5xl/page:pr-0">
            <div className="flex flex-col gap-2">
              <span className="t-tag font-bold text-[#171813]">
                {str(data.eyebrow)}
              </span>
              <Display className="t-h2 max-w-[320px] font-medium text-[#171813]">
                {str(data.heading) || "Untitled heading"}
              </Display>
            </div>

            {items.length > 1 && <RailArrows railRef={railRef} at={rail.at} />}
          </div>
        </div>

        <div
          ref={railRef}
          onScroll={rail.onScroll}
          className="nb-rail flex min-w-0 flex-1 gap-6 overflow-x-auto px-6 @2xl/page:px-10 @5xl/page:px-0"
        >
          {items.map((row, index) => {
            const photo = ref(row.image);
            return (
              <article
                key={index}
                className={`relative h-[320px] w-[86%] shrink-0 overflow-hidden @2xl/page:h-[400px] @2xl/page:w-[640px] @7xl/page:h-[465px] @7xl/page:w-[924px] ${itemOutline(
                  index,
                  activeItem,
                )}`}
                style={{ background: "#1c1e1a" }}
              >
                {/* The photograph stops 32px short of the foot of the card:
                    the drawing leaves that strip as the card's own ground. */}
                <div className="absolute inset-x-0 top-0 bottom-8 opacity-80">
                  {photo?.url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={fileUrl(photo.url)}
                      alt={photo.alt ?? ""}
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="text-[24px] font-semibold leading-[28px] text-white">
                    {str(row.title) || "Headline"}
                  </p>
                  <CardLink
                    label={str(row.linkLabel) || "Read More"}
                    className="mt-3 text-[#ffaf00]"
                  />
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/**
 * A search bar over a map, and the moves worth showing beneath it.
 *
 * The controls are drawn, not wired: this is the way into the Homes for Sale
 * page, where the real search lives, and a second search that behaved a
 * little differently from that one would be a bug waiting for someone to
 * report it. The map is a picture with counts laid over it for the same
 * reason — a live map on the front page would load the whole listings map
 * for a visitor who may never scroll to it.
 */
function HomesFinder({ data, activeItem = null }: SectionProps) {
  const filters = Array.isArray(data.filters) ? (data.filters as string[]) : [];
  const clusters = rows(data.clusters);
  const featured = rows(data.featured);
  const map = ref(data.mapImage);
  const caption = str(data.mapCaption);
  const chips: [string, string][] = [
    ["region", "Region"],
    ["price", "Price"],
    ["bedrooms", "Bedrooms"],
  ];

  /* The drawing's pill field: 56 tall, a half-strength outline. */
  const field =
    "inline-flex h-12 items-center gap-2 rounded-full border border-[#121212]/50 px-6 text-sm font-medium @2xl/page:h-14 @2xl/page:text-base";

  return (
    <section className="bg-white px-6 py-12 nb-measure @2xl/page:px-10 @7xl/page:py-20">
      <div className="flex flex-col gap-10 @7xl/page:gap-[45px]">
        <div className="flex flex-col gap-4">
          <span className="t-tag font-bold text-[#171813]">
            {str(data.eyebrow)}
          </span>
          <Display className="t-h2 font-medium text-[#171813]">
            {str(data.heading) || "Untitled heading"}
          </Display>
          {str(data.subheading) && (
            <p className="t-h3 max-w-[1040px] font-medium text-black/60">
              {str(data.subheading)}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`${field} min-w-[200px] flex-1 text-[#121212]/40`}
          >
            {str(data.keywordLabel) || "Type keyword"}
          </span>
          {chips
            .filter(([key]) => filters.includes(key))
            .map(([key, label]) => (
              <span key={key} className={`${field} text-[#121212]`}>
                {label}
                <ChevronDown className="h-[18px] w-[18px]" />
              </span>
            ))}
          {filters.includes("advanced") && (
            <span
              className={`${field} gap-4 bg-[#181818] text-white`}
            >
              Advanced Filter
              <ChevronDown className="h-[18px] w-[18px]" />
            </span>
          )}
          <Pill
            label={str(data.searchLabel) || "Search"}
            action={link(data.searchAction)}
          />
        </div>

        <div className="relative h-[260px] overflow-hidden bg-[#d9dbd2] @2xl/page:h-[400px] @7xl/page:h-[520px]">
          {map?.url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={fileUrl(map.url)}
              alt={map.alt ?? ""}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : null}

          {clusters.map((row, index) => (
            <span
              key={index}
              /* Sized as the drawing sizes them — 67 by 42 — and placed by
                 percentage, so a count stays over the same place however
                 wide the map is drawn. */
              className={`absolute flex h-8 w-12 items-center justify-center rounded-full border-[5px] border-[#ffaf00]/35 bg-[#ffaf00] text-[10px] font-extrabold text-[#171813] drop-shadow-[0_8px_11px_rgba(23,24,19,0.18)] @7xl/page:h-[42px] @7xl/page:w-[67px] ${itemOutline(
                index,
                activeItem,
              )}`}
              style={{
                left: `${Number(row.x) || 0}%`,
                top: `${Number(row.y) || 0}%`,
              }}
            >
              {str(row.count)}
            </span>
          ))}

          {caption && (
            <span className="t-tag absolute bottom-4 left-4 rounded-full bg-white/80 px-4 py-2 font-bold text-[#171813] backdrop-blur-[4px] @7xl/page:bottom-7 @7xl/page:left-7">
              {caption}
            </span>
          )}
        </div>

        {featured.length > 0 && (
          <>
            <div className="h-px bg-slate-900/25" />
            <span className="t-tag font-bold text-[#171813]">
              {str(data.featuredLabel)}
            </span>

            <div className="grid gap-5 @2xl/page:grid-cols-3">
              {featured.map((row, index) => {
                const photo = ref(row.image);
                return (
                  <article
                    key={index}
                    className={`relative h-[320px] overflow-hidden @7xl/page:h-[433px] ${itemOutline(
                      index,
                      activeItem,
                    )}`}
                    style={{ background: "#1c1e1a" }}
                  >
                    {photo?.url ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={fileUrl(photo.url)}
                        alt={photo.alt ?? ""}
                        className="absolute inset-0 h-full w-full object-cover opacity-80"
                      />
                    ) : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 via-30% to-transparent to-60%" />
                    <div className="absolute inset-x-0 bottom-0 p-6">
                      <p className="text-[24px] font-semibold leading-[28px] text-white">
                        {str(row.title) || "Title"}
                      </p>
                      <CardLink
                        label={str(row.linkLabel) || "Learn more"}
                        className="mt-3 text-[#ffaf00]"
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/** Photo cards in two columns, each one a way into a service. */
function ServiceCards({ data, activeItem = null }: SectionProps) {
  const cards = rows(data.cards);
  /* Story cards: the About page's two, taller photo and a bigger title,
     with nothing to click through to. */
  const story = str(data.style) === "story";
  const headed = Boolean(
    str(data.eyebrow) || str(data.heading) || str(data.subheading),
  );

  return (
    <section
      className={`bg-white px-6 pb-12 nb-measure @2xl/page:px-10 ${
        headed ? "pt-12 @7xl/page:py-[60px]" : "pt-0 @7xl/page:pb-16"
      }`}
    >
      <div className="flex flex-col gap-10">
        <div className={`flex-col gap-4 ${headed ? "flex" : "hidden"}`}>
          <span className="t-tag font-bold text-[#171813]">
            {str(data.eyebrow)}
          </span>
          <Display className="t-h2 font-medium text-[#121212]">
            {str(data.heading) || "Untitled heading"}
          </Display>
          {str(data.subheading) && (
            <p className="t-h3 font-medium text-[#121212]/60">
              {str(data.subheading)}
            </p>
          )}
        </div>

        {/* The cards in a row are as tall as the tallest, and each one's
            link sits under its own text, not at the foot of the card — the
            drawing leaves the shorter card's spare room at the bottom. */}
        <div className="grid gap-6 @2xl/page:grid-cols-2 @7xl/page:gap-y-10">
          {cards.map((row, index) => {
            const photo = ref(row.image);
            return (
              <article
                key={index}
                className={`flex flex-col overflow-hidden border border-[#92918c]/20 ${itemOutline(
                  index,
                  activeItem,
                )}`}
              >
                <div
                  className={`relative h-[240px] shrink-0 bg-slate-900/10 @2xl/page:h-[280px] ${
                    story ? "@7xl/page:h-[393px]" : "@7xl/page:h-[350px]"
                  }`}
                >
                  {photo?.url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={fileUrl(photo.url)}
                      alt={photo.alt ?? ""}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  ) : null}
                </div>

                <div className="flex flex-col gap-6 p-6">
                  <div className="flex flex-col gap-4">
                    <h3
                      className={`border-b border-black/10 pb-6 font-medium text-[#171813] ${
                        story
                          ? "text-2xl font-semibold leading-10 tracking-[-1px] @7xl/page:pb-4"
                          : "t-h3"
                      }`}
                    >
                      {str(row.title) || "Title"}
                    </h3>
                    <p className={`t-body ${story ? "text-[#171813]/90" : "text-[#171813]"}`}>
                      {str(row.body)}
                    </p>
                  </div>
                  {!story && (
                    <span className="t-tag inline-flex items-center gap-2 font-bold text-[#171813]">
                      {str(row.linkLabel) || "Learn more"}
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** A photo that fills its box. */
function Cover({
  image,
  className = "",
}: {
  image: FileRef | null;
  className?: string;
}) {
  if (!image?.url) return null;
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={fileUrl(image.url)}
      alt={image.alt ?? ""}
      className={`absolute inset-0 h-full w-full object-cover ${className}`}
    />
  );
}

/** An eyebrow, a big heading and a line under it, on a plain band. */
function SectionHeading({ data }: SectionProps) {
  const bg = str(data.background);
  const dark = bg === "ink";
  const tight = str(data.bottomSpace) === "tight";

  return (
    <section
      className={`px-6 pt-12 nb-measure @2xl/page:px-10 ${
        dark
          ? "pb-6 @7xl/page:pb-6 @7xl/page:pt-[100px]"
          : tight
            ? "pb-8 @7xl/page:pb-12 @7xl/page:pt-16"
            : "pb-8 @7xl/page:pb-10 @7xl/page:pt-[80px]"
      }`}
      style={{
        background: dark ? "#1c1e1a" : bg === "white" ? "#ffffff" : "#f4f1e9",
      }}
    >
      <div className="flex flex-col gap-4">
        {dark ? (
          <span className="t-tag font-bold" style={{ color: AMBER }}>
            {str(data.eyebrow)}
          </span>
        ) : (
          <span className="t-tag font-bold text-[#1c1e1a]">
            {str(data.eyebrow)}
          </span>
        )}
        <Display
          className={`t-h2 whitespace-pre-line font-medium ${
            dark ? "text-white" : "text-[#121212]"
          }`}
        >
          {str(data.heading) || "Untitled heading"}
        </Display>
        {str(data.subheading) && (
          <p
            className={`max-w-[821px] text-xl leading-[30px] ${
              dark ? "text-white/70" : "text-black/70"
            }`}
          >
            {str(data.subheading)}
          </p>
        )}
      </div>
    </section>
  );
}

/** Heading and button over a crew photo beside three bordered figures. */
function ImpactPanel({ data, activeItem = null }: SectionProps) {
  const figures = rows(data.figures);
  const photo = ref(data.image);

  return (
    <section
      className="flex flex-col gap-10 px-6 py-12 nb-measure @2xl/page:px-10 @7xl/page:py-[100px]"
      style={{ background: "#1c1e1a" }}
    >
      <div className="flex flex-col gap-5">
        <span className="t-tag font-bold" style={{ color: AMBER }}>
          {str(data.eyebrow)}
        </span>
        <Display className="t-h2 max-w-[1166px] font-medium text-white">
          {str(data.heading) || "Untitled heading"}
        </Display>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <p className="max-w-[697px] text-xl leading-[30px] text-white/70">
            {str(data.body)}
          </p>
          <Pill
            label={str(data.buttonLabel)}
            action={link(data.buttonAction)}
            tone="amber"
          />
        </div>
      </div>

      <div className="grid gap-6 bg-white/[0.08] @5xl/page:grid-cols-[minmax(0,653fr)_minmax(0,707fr)] @7xl/page:min-h-[499px] @7xl/page:gap-0">
        <div className="flex flex-col gap-4 p-4 @7xl/page:gap-5 @7xl/page:p-0">
          {figures.map((row, index) => (
            <div
              key={index}
              className={`flex flex-1 flex-col justify-center gap-2 border border-[#92918c] p-6 ${itemOutline(
                index,
                activeItem,
              )}`}
            >
              <Display className="text-2xl font-bold leading-10 tracking-[-1px] @7xl/page:text-[32px]" >
                <span style={{ color: AMBER }}>{str(row.title)}</span>
              </Display>
              <p className="t-body text-white">{str(row.body)}</p>
            </div>
          ))}
        </div>
        <div className="relative min-h-[260px] bg-white/[0.06]">
          <Cover image={photo} />
        </div>
      </div>
    </section>
  );
}

/** Tall photo cards with a title and a line over the foot. */
function ImageCards({ data, activeItem = null }: SectionProps) {
  const cards = rows(data.cards);

  return (
    <section
      className="flex flex-col gap-10 px-6 py-12 nb-measure @2xl/page:px-10 @7xl/page:py-[100px]"
      style={{ background: "#f4f1e9" }}
    >
      <div className="flex flex-col gap-4">
        <span className="t-tag font-bold text-[#121212]">
          {str(data.eyebrow)}
        </span>
        <Display className="t-h2 whitespace-pre-line font-medium text-[#121212]">
          {str(data.heading) || "Untitled heading"}
        </Display>
        {str(data.subheading) && (
          <p className="max-w-[821px] text-xl leading-[30px] text-black/70">
            {str(data.subheading)}
          </p>
        )}
      </div>

      <div className="grid gap-5 @2xl/page:grid-cols-3">
        {cards.map((row, index) => (
          <article
            key={index}
            className={`relative h-[320px] overflow-hidden @7xl/page:h-[433px] ${itemOutline(
              index,
              activeItem,
            )}`}
            style={{ background: "#1c1e1a" }}
          >
            <Cover image={ref(row.image)} className="opacity-80" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 via-30% to-transparent to-60%" />
            <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-6">
              <p className="text-2xl font-semibold leading-7 text-white">
                {str(row.title) || "Title"}
              </p>
              <p className="t-body text-white">{str(row.body)}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/** Dark panels of ticked-off commitments beside a photo. */
function CredentialsPanel({ data, activeItem = null }: SectionProps) {
  const panels = rows(data.panels);
  const photo = ref(data.image);

  return (
    <section
      className="flex flex-col gap-10 px-6 py-12 nb-measure @2xl/page:px-10 @7xl/page:py-[100px]"
      style={{ background: "#121212" }}
    >
      <div className="flex flex-col gap-4">
        <span className="t-tag font-bold" style={{ color: AMBER }}>
          {str(data.eyebrow)}
        </span>
        <Display className="t-h2 whitespace-pre-line font-medium text-white">
          {str(data.heading) || "Untitled heading"}
        </Display>
      </div>

      <div className="flex flex-col gap-4 @5xl/page:flex-row @7xl/page:gap-4">
        <div className="flex flex-1 flex-col gap-4">
          {panels.map((panel, index) => (
            <div
              key={index}
              className={`flex flex-col gap-4 border border-[#1e1e1e] bg-white/[0.04] p-6 ${itemOutline(
                index,
                activeItem,
              )}`}
            >
              <Display className="text-3xl font-medium text-white @7xl/page:text-[40px] @7xl/page:leading-[1.1]">
                {str(panel.title) || "Panel"}
              </Display>
              <ul>
                {rows(panel.points).map((point, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-4 border-t border-white/10 py-3 first:border-t-0 first:pt-0"
                  >
                    <span
                      className="mt-[7px] h-2 w-2 shrink-0 rounded-full"
                      style={{ background: AMBER }}
                    />
                    <span className="t-body text-white/80">
                      {str(point.text)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="relative min-h-[260px] bg-white/[0.06] @5xl/page:w-[44%] @7xl/page:h-[440px] @7xl/page:w-[672px] @7xl/page:shrink-0">
          <Cover image={photo} />
        </div>
      </div>
    </section>
  );
}

/** Scroll a rail so that its `index`th child sits where the first one did. */
function railTo(el: HTMLDivElement | null, index: number) {
  const first = el?.children[0] as HTMLElement | undefined;
  const card = el?.children[index] as HTMLElement | undefined;
  if (!el || !first || !card) return;

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollTo({
    left: card.offsetLeft - first.offsetLeft,
    behavior: calm ? "auto" : "smooth",
  });
}

/**
 * A story in numbered steps, over a rail of photographs that moves with it.
 *
 * Two rails and one position: the steps and the photographs are scrolled to
 * the same index, by whatever their own widths are, so the pair stays in
 * step at any page width without either knowing the other's pitch. One
 * button moves both. The step in view is full strength and carries its tags;
 * the rest wait at 40%.
 */
function LegacyCarousel({ data, activeItem = null }: SectionProps) {
  const items = rows(data.items);
  const [picked, setPicked] = React.useState(0);
  const stepsRef = React.useRef<HTMLDivElement | null>(null);
  const photosRef = React.useRef<HTMLDivElement | null>(null);

  /* The panel wins, as it does for the testimonials: opening a step in the
     editor should show that step. */
  const current = Math.min(activeItem ?? picked, Math.max(items.length - 1, 0));

  React.useEffect(() => {
    railTo(stepsRef.current, current);
    railTo(photosRef.current, current);
  }, [current]);

  return (
    <section
      className="overflow-hidden py-12 @7xl/page:py-[100px]"
      style={{ background: "#1c1e1a" }}
    >
      <div className="flex flex-col gap-10 @5xl/page:flex-row @5xl/page:gap-0">
        <div
          className="px-6 nb-measure @2xl/page:px-10 @5xl/page:w-1/2 @5xl/page:shrink-0"
          style={{ paddingRight: 0 }}
        >
          <div className="flex flex-col items-start gap-4 pr-6 @2xl/page:pr-10 @5xl/page:max-w-[680px] @5xl/page:pr-0">
            <span className="t-tag font-bold" style={{ color: AMBER }}>
              {str(data.eyebrow)}
            </span>
            <Display className="t-h2 max-w-[559px] font-medium text-white">
              {str(data.heading) || "Untitled heading"}
            </Display>
            <div className="@7xl/page:mt-[10px]">
              <Pill
                label={str(data.buttonLabel)}
                action={link(data.buttonAction)}
                tone="outlineSoft"
                padX={6}
                gap={5}
              />
            </div>
          </div>
        </div>

        <div className="relative min-w-0 flex-1">
          <div
            ref={stepsRef}
            className="relative flex gap-10 overflow-x-hidden px-6 @2xl/page:px-10 @5xl/page:px-0"
          >
            {items.map((row, index) => {
              const on = index === current;
              const tags = rows(row.tags).filter((tag) => str(tag.label));
              return (
                /* Each step draws its own stretch of the rule — its width
                   and the gap after it — so the line is unbroken while the
                   steps scroll and ends with the last of them. */
                <article
                  key={index}
                  className={`relative flex w-[260px] shrink-0 flex-col gap-5 after:absolute after:left-0 after:top-[43px] after:h-px after:w-[300px] after:bg-white/20 @2xl/page:w-[320px] @2xl/page:after:w-[360px] ${itemOutline(
                    index,
                    activeItem,
                  )}`}
                >
                  <span
                    className={`t-tag font-bold transition-colors ${
                      on ? "text-white" : "text-white/20"
                    }`}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span
                    className="relative z-10 block h-2 w-2 rounded-full"
                    style={{ background: AMBER }}
                  />

                  <div
                    className={`flex flex-col gap-5 transition-opacity duration-300 ${
                      on ? "" : "opacity-40"
                    }`}
                  >
                    <h3 className="max-w-[260px] text-[22px] font-medium leading-[26px] tracking-[-1px] text-white @7xl/page:text-[26px] @7xl/page:leading-[30px]">
                      {str(row.title) || "Title"}
                    </h3>
                    <p className="t-body max-w-[296px] text-white">
                      {str(row.body)}
                    </p>
                  </div>

                  {on && tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {tags.map((tag, i) => (
                        <span
                          key={i}
                          className="rounded-[30px] bg-white/5 px-4 py-2 t-body text-white/60"
                        >
                          {str(tag.label)}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {items.length > 1 && (
            <button
              type="button"
              aria-label="Next"
              onClick={(e) => {
                e.stopPropagation();
                setPicked((current + 1) % items.length);
              }}
              className="absolute right-6 top-4 z-20 inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-[#ffaf00] text-slate-900 hover:opacity-85 @2xl/page:right-10 @2xl/page:h-14 @2xl/page:w-14"
            >
              <ArrowRight className="h-5 w-5 @2xl/page:h-6 @2xl/page:w-6" />
            </button>
          )}
        </div>
      </div>

      <div
        ref={photosRef}
        className="relative mt-10 flex gap-5 overflow-x-hidden px-6 nb-measure @2xl/page:px-10 @7xl/page:mt-[62px]"
      >
        {items.map((row, index) => {
          const photo = ref(row.image);
          return (
            <figure
              key={index}
              className="relative h-[220px] w-[86%] shrink-0 bg-white/[0.06] @2xl/page:h-[340px] @2xl/page:w-[640px] @7xl/page:h-[470px] @7xl/page:w-[1020px]"
            >
              {photo?.url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={fileUrl(photo.url)}
                  alt={photo.alt ?? str(row.title)}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : null}
            </figure>
          );
        })}
      </div>
    </section>
  );
}

const RENDERERS: Record<string, React.ComponentType<SectionProps>> = {
  hero: Hero,
  richtext: RichText,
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

  hero_gateway: HeroGateway,
  story_timeline: StoryTimeline,
  duo_panels: DuoPanels,
  testimonials: Testimonials,
  photo_row: PhotoRow,
  faq_accordion: FaqAccordion,
  newsletter: Newsletter,

  news_rail: NewsRail,
  homes_finder: HomesFinder,
  service_cards: ServiceCards,
  legacy_carousel: LegacyCarousel,
  section_heading: SectionHeading,
  impact_panel: ImpactPanel,
  image_cards: ImageCards,
  credentials_panel: CredentialsPanel,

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
  grow = false,
}: {
  section: PageSectionData;
  activeItem?: number | null;
  record?: ItemRecord | null;
  /** Take the leftover height of the opening screen. */
  grow?: boolean;
}) {
  const inEditor = useInEditor();

  /*
   * Sections written before the library existed keep their fields on
   * the section itself rather than under `data`, and localised. Reading
   * them here means the renderers never have to know there were two
   * shapes.
   */
  const old = section as unknown as Record<string, unknown>;
  const legacy =
    section.data && Object.keys(section.data).length
      ? null
      : {
          heading: localText(old.heading as never),
          body: localText(old.body as never),
          media: old.media,
        };
  const Component = RENDERERS[section.type];

  if (!Component) {
    /* The editor has to show something: an invisible section cannot be
       selected, moved or deleted. A visitor gets nothing, because to
       them this is not a missing renderer, it is a hole in the page
       with developer text in it. */
    return inEditor ? (
      <section className="border border-dashed border-white/20 px-10 py-10 text-center text-xs font-medium text-white/50">
        No preview for “{section.type}” yet.
      </section>
    ) : null;
  }

  const drawn = (
    <Component
      data={legacy ?? section.data}
      activeItem={activeItem}
      record={record}
    />
  );

  /* The section itself knows nothing about screens, so the stretch is
     put around it rather than into it: every renderer would otherwise
     need a prop it has no use for. */
  return grow ? (
    <div className="flex min-h-0 flex-1 flex-col [&>section]:flex-1">
      {drawn}
    </div>
  ) : (
    drawn
  );
}
