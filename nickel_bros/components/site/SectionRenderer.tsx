"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Download,
  Menu,
  SquareCheck,
  TriangleAlert,
  X,
} from "lucide-react";
import { api, ApiError, fileUrl } from "@/lib/api";
import { CONTACT } from "@/lib/globals";
import { crossing } from "./SideVeil";
import HomeCard, { HOME_GRID } from "@/components/site/HomeCard";
import { FileRef, House, Project, formatMoney } from "@/lib/types";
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
import ListingsBoard from "./ListingsBoard";
import {
  HomeAboutView,
  HomeCtaView,
  HomeLocationView,
  HomeSummaryView,
  HomeVideoView,
} from "./HomeDetail";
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
 * Where a button or a menu row points, empty when it points nowhere.
 *
 * /contact-us is the one address the whole site was drawn around and no
 * page answers on yet, so every button stored against it is sent to the
 * page that does hold a form. One line here, and in CONTACT, is the
 * whole of the arrangement: when the contact page is built, both go.
 */
const hrefOf = (action: LinkValue): string => {
  const href =
    action.mode === "file"
      ? action.file?.url
        ? fileUrl(action.file.url)
        : ""
      : str(action.href);
  return href === "/contact-us" ? CONTACT : href;
};

/**
 * A link on the site, and plain text inside the editor.
 *
 * The editor draws these same sections in its preview, and a link
 * followed from there takes the editor off the page being edited —
 * so in the editor they are read rather than travelled.
 */
/* A path with no trailing slash, so /residential/faq and
   /residential/faq/ are the same address. */
const trimPath = (value: string) =>
  value.length > 1 ? value.replace(/\/+$/, "") : value;

/**
 * The page the reader is standing on.
 *
 * Empty in the editor: the address there is the dashboard's, and a
 * header drawn on the canvas should not mark one of its own rows
 * because of where the admin happens to be.
 */
function useHere(): string {
  const path = usePathname();
  const inEditor = useInEditor();
  return inEditor ? "" : trimPath(path ?? "");
}

/** Whether a link points at that page. */
const onThisPage = (href: unknown, here: string) => {
  const target = trimPath(str(href));
  return Boolean(here && target && target === here);
};

/**
 * Whether a row of the navigation leads to that page.
 *
 * A row with pages under it counts when any of them is the one being
 * read: standing on House Moving, the reader should see Our Services
 * marked, not a header that looks the same everywhere.
 */
const rowIsHere = (item: Record<string, unknown>, here: string) =>
  onThisPage(item.href, here) ||
  rows(item.links).some((link) => onThisPage(link.href, here));

/* Inline, because the class it would otherwise fight with sets the
   same property and neither wins by being written later. */
const hereMark = { color: AMBER } as const;

function SiteLink({
  href,
  className,
  children,
  ...rest
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
} & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  const inEditor = useInEditor();

  if (inEditor || !href) {
    const marks = Object.fromEntries(
      Object.entries(rest).filter(([key]) => key.startsWith("data-"))
    );
    return (
      <span className={className} style={rest.style} {...marks}>
        {children}
      </span>
    );
  }

  /* Inside the site it travels without a full page load. A download,
     or an address on somebody else's domain, is a plain anchor. */
  if (href.startsWith("/") && !rest.download) {
    return (
      <Link href={href} className={className} {...rest}>
        {children}
      </Link>
    );
  }

  return (
    <a href={href} className={className} {...rest}>
      {children}
    </a>
  );
}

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
  padX = 6,
  gap = 4,
  className = "",
}: {
  label: string;
  action?: LinkValue;
  tone?:
    | "amber"
    | "yellow"
    | "ink"
    | "white"
    | "outline"
    | "outlineSoft"
    | "outlineDark";
  padX?: keyof typeof PILL_PAD;
  gap?: keyof typeof PILL_GAP;
  className?: string;
}) {
  if (!label) return null;

  /* It was reading the action only to choose between the arrow and the
     download mark, and then not going anywhere: every button drawn
     with this was a picture of a button. It now travels, the same way
     ActionButton always has, and still draws as plain text where no
     destination has been set and inside the editor. */
  const downloads = action?.mode === "file";

  const skin =
    tone === "amber"
      ? "bg-[#ffaf00] text-slate-900"
      : tone === "yellow"
        ? "bg-[#ffb81c] text-black"
        : tone === "white"
        ? "bg-white text-slate-900"
        : tone === "ink"
        ? "bg-slate-900 text-white"
        : tone === "outline"
          ? "border border-[#ffffff99] text-white"
          : tone === "outlineSoft"
            ? "border border-white/30 text-white"
            : "border border-slate-900/25 text-slate-900";

  return (
    <SiteLink
      href={action ? hrefOf(action) : ""}
      download={downloads || undefined}
      /* 52 tall on the phone, 56 at the measure; 24 of side padding, 16
         between label and mark and a 16px label at both. The phone was
         wearing the measure's shape at three quarters scale, which is
         the one thing a drawing of a phone never asks for. */
      className={`nb-pill inline-flex min-h-[52px] items-center gap-4 rounded-full ${
        tone === "ink" ? "px-8" : "px-6"
      } py-3.5 text-base font-medium leading-6 @2xl/page:h-14 @2xl/page:min-h-0 @2xl/page:py-0 ${PILL_GAP[gap]} ${PILL_PAD[padX]} ${skin} ${className}`}
    >
      <span>{label}</span>
      {downloads ? (
        <Download className="h-4 w-4" />
      ) : (
        <ArrowRight className="h-4 w-4" />
      )}
    </SiteLink>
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
  forwardOnly = false,
}: {
  railRef: React.RefObject<HTMLDivElement | null>;
  at: { start: boolean; end: boolean };
  tone?: "amber" | "outline";
  className?: string;
  /* The phone drawing carries one arrow, not two: a thumb drags the row
     back, so the only press worth drawing is the one forward. */
  forwardOnly?: boolean;
}) {
  const buttons: Array<{ dir: 1 | -1; disabled: boolean; label: string }> = [
    { dir: -1, disabled: at.start, label: "Previous" },
    { dir: 1, disabled: at.end, label: "Next" },
  ].filter((button) => !forwardOnly || button.dir === 1) as Array<{
    dir: 1 | -1;
    disabled: boolean;
    label: string;
  }>;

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

/**
 * An answer that folds rather than blinks.
 *
 * It animates its own measured height, not a max-height guess: a guess
 * that is too large spends the end of the curve on nothing, and one
 * that is too small cuts a long answer off. The answers here run from
 * one line to seven, so there is no guess that suits them all.
 *
 * Height starts unmeasured and renders as `auto`, which is what the
 * server sends and what an answer that is open from the first paint
 * needs; the first measurement replaces it with the same number, so
 * nothing moves on arrival and only a press animates.
 *
 * The observer is for reflow: a narrowed window gives the text another
 * line, and a fold still holding yesterday's number would clip it.
 */
function Collapse({
  open,
  children,
}: {
  open: boolean;
  children: React.ReactNode;
}) {
  /*
   * A row of the grid, from none of it to all of it.
   *
   * It used to measure its contents and animate to that many pixels,
   * which went wrong in the story rail: the measured height ended up
   * at nothing, the text spilled out of a box that thought it was
   * empty, and the section clipped it in mid-sentence. A grid row
   * needs no measuring — 0fr to 1fr is the whole of the content
   * either way, so nothing can disagree about how tall that is.
   */
  return (
    <div
      className="grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
      style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      aria-hidden={!open}
    >
      <div className="overflow-hidden">{children}</div>
    </div>
  );
}

/**
 * Where the mark sits on a two-sided switch.
 *
 * One block of colour that moves, rather than a colour that goes out on
 * one half and comes on over the other. The halves are words of
 * different lengths — Industrial and Residential are not the same width
 * — so the mark's place and size are read from the half it covers
 * instead of being half of the whole.
 *
 * Read through a ResizeObserver, which reports once as soon as it is
 * given the element. That matters: a switch is not always on the page
 * on the first pass, and anything measured before it arrives measures
 * nothing.
 */
function useKnob(active: number) {
  const track = React.useRef<HTMLElement | null>(null);
  const [box, setBox] = React.useState<{
    x: number;
    w: number;
    /* False on the very first reading. The mark has no place to be
       until it has been measured, and a mark that travels from
       nothing to its first home is a mark that grows out of the left
       edge as the page opens. It arrives where it belongs, and only
       moves once it has somewhere to move from. */
    settled: boolean;
  } | null>(null);

  /*
   * Settling is a frame of its own, not a second reading.
   *
   * Taking it from 'we have measured before' looked right and was
   * not: React folds the first measurement and the observer's into
   * one update, so the first frame the reader sees is already the
   * settled one, and the mark eases up from nothing instead of
   * being there. The header is built again on every page, so that
   * ran on every crossing — the mark lit on the press, the next
   * page arrived, and it lit a second time.
   *
   * Waiting a frame guarantees one painted frame with no transition
   * at all, which is the frame the mark simply exists in.
   */
  const [settled, setSettled] = React.useState(false);

  const place = React.useCallback(() => {
    const el = track.current;
    if (!el) return;
    const half = el.querySelectorAll<HTMLElement>("[data-half]")[active];
    if (!half || !half.offsetWidth) return;
    setBox({ x: half.offsetLeft, w: half.offsetWidth, settled: false });
  }, [active]);

  const hold = React.useCallback(
    (node: HTMLElement | null) => {
      track.current = node;
      if (node) place();
    },
    [place]
  );

  React.useEffect(() => {
    const el = track.current;
    if (!el) return;
    const watch = new ResizeObserver(place);
    watch.observe(el);
    for (const half of el.querySelectorAll<HTMLElement>("[data-half]")) {
      watch.observe(half);
    }
    return () => watch.disconnect();
  }, [place]);

  React.useEffect(() => {
    if (!box || settled) return;
    const next = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(next);
  }, [box, settled]);

  return { hold, box: box && { ...box, settled } };
}

/** The moving mark itself. Hidden until it knows where it belongs. */
const KNOB_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

function Knob({
  box,
  on = true,
  className,
  style,
}: {
  box: { x: number; w: number; settled: boolean } | null;
  /* False where neither choice is the one being read. The universal
     home page belongs to no half, so the switch offers two places to
     go and claims neither; the mark fades in on the half pressed. */
  on?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute bottom-0 left-0 top-0 motion-reduce:transition-none ${className ?? ""}`}
      style={{
        width: box?.w ?? 0,
        transform: `translateX(${box?.x ?? 0}px)`,
        opacity: box && on ? 1 : 0,
        /* Nothing until it has been measured. A mark that fades in on
           its first reading fades in again every time the header is
           built, and the header is built fresh on every page — so
           pressing the switch lit the mark, the new page arrived, and
           it lit a second time. It is simply there, and animates only
           once it has somewhere to animate from. */
        transition: box?.settled
          ? `transform 260ms ${KNOB_EASE}, width 260ms ${KNOB_EASE}, opacity 200ms ease`
          : "none",
        ...style,
      }}
    />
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
  const picked = Math.max(
    0,
    BUSINESS_SIDES.findIndex((side) => side.value === value)
  );
  const { hold, box } = useKnob(picked);

  return (
    <div
      ref={hold}
      /* 56 tall at the measure, which is the drawing's: the control sits
         under a 68px heading and a smaller one reads as a filter rather
         than the choice the page is asking the reader to make. */
      className={`relative inline-flex h-12 items-center rounded-full border p-1 @7xl/page:h-14 ${
        dark ? "border-white/25" : "border-slate-900/20"
      }`}
    >
      <Knob
        box={box}
        className="my-1 rounded-full"
        style={{ background: dark ? "#ffffff" : "#0f172a" }}
      />

      {BUSINESS_SIDES.map((side) => {
        const on = side.value === value;
        return (
          <button
            key={side.value}
            data-half
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange(side.value);
            }}
            className={`relative flex h-full cursor-pointer items-center rounded-full px-5 text-sm font-medium transition-colors @7xl/page:text-base ${
              on
                ? dark
                  ? "text-slate-900"
                  : "text-white"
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
    <SiteLink
      href={hrefOf(action)}
      download={downloads || undefined}
      className={`inline-flex min-h-[52px] items-center gap-4 rounded-[5px] px-6 py-3.5 text-base font-bold @2xl/page:min-h-0 @2xl/page:gap-2 @2xl/page:px-5 @2xl/page:py-3 @2xl/page:text-sm ${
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
    </SiteLink>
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

      <div className="px-4 py-14 nb-measure @2xl/page:px-10 @2xl/page:py-20">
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

  /* The Residential pages' version: white ground, cream cards, each with
     a round grey tile behind its icon.

     Ink is the same grid on the industrial side — charcoal ground, the
     cards a wash of white over it, and the tile a filled amber square
     rather than a grey disc. Same structure, same hairline, different
     skin, so the two stay one component. */
  const inkTone = str(data.tone) === "ink";
  /* Logistic Management draws this grid as one of the page's bands: the
     ground the other bands take rather than the near-black of the
     Capabilities drawing, the rhythm every band heading has — 24 under
     the tag, 20 under the heading — the sentence running the measure
     rather than held to 695, and the tile titles in the body face the
     drawing sets them in. */
  const band = inkTone && str(data.variant) === "band";
  if (str(data.tone) === "light" || inkTone) {
    return (
      <section
        className={`px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-12 @7xl/page:py-[50px] ${
          inkTone ? (band ? "bg-[#171813]" : "bg-[#121212]") : "bg-white"
        }`}
      >
        <div className={`flex flex-col ${band ? "gap-6" : "gap-4"}`}>
          {str(data.eyebrow) && (
            <span
              className={`t-tag font-bold ${inkTone ? "text-[#ffaf00]" : "text-black"}`}
            >
              {str(data.eyebrow)}
            </span>
          )}
          <Display
            className={`t-h2 whitespace-pre-line font-medium ${
              inkTone ? "capitalize text-white" : "text-black"
            }`}
          >
            {str(data.heading) || "Untitled heading"}
          </Display>
          {str(data.subheading) && (
            <p
              className={`t-body ${
                band ? "-mt-1" : "-mt-2 max-w-[695px]"
              } ${inkTone ? "text-white/60" : "text-black/60"}`}
            >
              {str(data.subheading)}
            </p>
          )}
        </div>

        {items.length > 0 && (
          <div
            className={`grid gap-3 @2xl/page:gap-4 @2xl/page:grid-cols-2 ${
              str(data.columns) === "three"
                ? "@5xl/page:grid-cols-3"
                : "@5xl/page:grid-cols-4"
            } ${
              str(data.headingGap) === "tight"
                ? "mt-6"
                : str(data.headingGap) === "normal"
                  ? "mt-6 @2xl/page:mt-8"
                  : str(data.headingGap) === "roomy" || !str(data.eyebrow)
                    ? "mt-6 @2xl/page:mt-8 @7xl/page:mt-10"
                    : "mt-6 @2xl/page:mt-8"
            }`}
          >
            {items.map((item, index) => {
              const icon = item.icon as IconValue;
              const Icon =
                !isUploadedIcon(icon) && icon ? ICONS[String(icon)] : undefined;
              return (
                <div
                  key={index}
                  className={`flex flex-col border border-[#92918c]/30 ${
                    inkTone
                      ? /* The drawings draw this hairline inside the
                           tile's 24, where the browser draws it outside
                           and every tile stands 2 taller than it should.
                           Twenty-three and the line put it back. */
                        `justify-center gap-8 bg-white/[0.05] ${band ? "p-[23px]" : "p-6"}`
                      : `gap-4 bg-[#faf7ee] px-4 pb-6 pt-4 @2xl/page:gap-6 ${str(data.tileSize) === "large" ? "@2xl/page:p-[19px]" : "@2xl/page:p-5"}`
                  } ${itemOutline(index, activeItem)}`}
                >
                  <span
                    className={`flex shrink-0 items-center justify-center ${
                      inkTone
                        ? "h-14 w-14 bg-[#ffb81c]"
                        : str(data.columns) === "three" &&
                            str(data.tileSize) !== "large"
                          ? "h-14 w-14 rounded-full bg-[#252723]/[0.11]"
                          : "h-14 w-14 rounded-full bg-[#252723]/10 @2xl/page:h-16 @2xl/page:w-16"
                    }`}
                  >
                    {isUploadedIcon(icon) ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={fileUrl(icon.url)}
                        alt=""
                        className={`object-contain ${
                          str(data.tileSize) === "large"
                            ? "h-9 w-9 @2xl/page:h-10 @2xl/page:w-10"
                            : "h-9 w-9 @2xl/page:h-[38px] @2xl/page:w-[38px]"
                        }`}
                      />
                    ) : Icon ? (
                      <Icon className="h-[38px] w-[38px] text-[#252723] [&_*]:stroke-[1.5]" />
                    ) : null}
                  </span>
                  <div className="flex flex-col gap-2">
                    <h3
                      className={`font-medium ${band ? "font-body " : ""}${
                        inkTone
                          ? "text-2xl capitalize leading-[29px] tracking-[-1px] text-white"
                          : "text-lg leading-[26px] text-black @2xl/page:text-2xl @2xl/page:leading-[29px] @2xl/page:tracking-[-1px]"
                      }`}
                    >
                      {str(item.title) || "Card title"}
                    </h3>
                    {str(item.body) && (
                      <p
                        className={
                          inkTone
                            ? "text-base leading-[22px] text-white/60"
                            : "t-body text-black/60"
                        }
                      >
                        {str(item.body)}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {str(data.note) && (
          <p
            className={`mt-6 t-body font-medium ${
              inkTone ? "text-white/70" : "text-black"
            }`}
          >
            {str(data.note)}
          </p>
        )}
      </section>
    );
  }

  return (
    <section
      className="px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-16"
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

/* The Winners page's run of panels, one for each reader. */
const AUDIENCE_LOOK: Record<
  string,
  {
    min: string;
    panel: string;
    eyebrow: string;
    heading: string;
    body: string;
    /* Whether the paragraph hangs apart from the heading, taking the
       panel's own gap, rather than sitting inside the heading's group. */
    apart?: boolean;
    /* The height the photograph takes before the panel sits beside it
       rather than over it. Most of these drawings give it 320; the
       Partnerships one gives 260. */
    photo?: string;
  }
> = {
  cream: {
    min: "@7xl/page:min-h-[624px]",
    panel: "bg-[#f4f1e9] justify-start gap-4",
    eyebrow: "text-[#171813]",
    heading:
      "text-[30px] leading-[34px] text-[#121212] @2xl/page:text-[40px] @2xl/page:leading-[1.1] @7xl/page:text-[56px] @7xl/page:leading-[66px]",
    body: "text-[#121212]/80 @max-2xl/page:[&_p]:mb-0!",
  },
  sage: {
    min: "@7xl/page:min-h-[527px]",
    panel: "bg-[#d9ddd2] justify-center gap-4 @2xl/page:gap-[26px]",
    eyebrow: "text-[#171813]",
    heading: "t-h2 text-[#171813]",
    body: "text-black",
  },
  white: {
    min: "@7xl/page:min-h-[527px]",
    panel: "bg-white justify-center gap-4 @2xl/page:gap-[26px]",
    eyebrow: "text-[#171813]",
    heading: "t-h2 text-[#171813]",
    body: "font-bold text-black @max-2xl/page:text-lg! @max-2xl/page:leading-[26px]! @2xl/page:text-xl @2xl/page:font-semibold @2xl/page:leading-7",
  },
  charcoal: {
    min: "@7xl/page:min-h-[527px]",
    panel: "bg-[#171813] justify-center gap-4 @2xl/page:gap-14 @7xl/page:!py-[41px]",
    eyebrow: "text-[#ffaf00]",
    heading: "t-h2 text-white",
    body: "text-white/65",
  },
  /* The Fagioli band on Partnerships. The page's own charcoal rather
     than the shade up the slate panel takes, the heading at the same
     56, and 56 between it and the paragraph. That drawing sets no
     eyebrow over it, and the panel simply leaves the slot empty. */
  onyx: {
    min: "@7xl/page:min-h-[455px]",
    /* The phone drawing gives this panel 32 of padding and 16 between
       its two blocks, where the wide one gives 60 and 56. */
    panel: "bg-[#171813] justify-center gap-4 @7xl/page:gap-14",
    photo: "min-h-[260px] @2xl/page:min-h-[320px]",
    eyebrow: "text-[#ffaf00]",
    heading:
      "capitalize text-[30px] leading-[34px] text-[#f5f6f7] @2xl/page:text-[40px] @2xl/page:leading-[1.14] @7xl/page:text-[3.5em] @7xl/page:leading-[1.1429]",
    body: "text-[#f5f6f7]",
    /* The paragraph hangs its own 56 off the heading. Held inside the
       heading's group it took that group's 15, and the panel read as
       one block of text where the drawing gives it two. */
    apart: true,
  },
  /* The two panels of Heavy Lift and Installation. Slate is a shade up
     from the charcoal the page sits on, so the words read as a plate
     laid on it; the yellow one leads its paragraph wider, which is how
     the same drawing sets the accessories. */
  slate: {
    min: "@7xl/page:min-h-[399px]",
    panel: "bg-[#252723] justify-between gap-[3.125em]",
    eyebrow: "text-[#ffaf00]",
    heading:
      "capitalize text-[40px] leading-[1.14] text-[#f5f6f7] @7xl/page:text-[3.5em] @7xl/page:leading-[1.1429]",
    body: "text-[#f5f6f7]",
    apart: true,
  },
  yellow: {
    min: "@7xl/page:min-h-[460px]",
    panel: "bg-[#ffb81c] justify-center gap-[1.5625em] @7xl/page:!p-[2.5em]",
    eyebrow: "text-[#171813]",
    /* The one heading on the site the drawings set in the body face
       rather than the grotesque. It is not a style choice we can read
       past: "Integrated Transport Services" measures 620 in Host
       Grotesk and 655 in Inter against a 641 panel, so the face alone
       decides whether the drawing's two lines are two or one. */
    heading:
      /* No capitalize here. Every drawing of this band writes its
         heading out in full, small words and all — "One Point of
         Contact", "Five Types of Coverage" — and the rule was quietly
         turning each of those into "Of". The words are the client's;
         they are set as they were written. */
      "font-body text-[36px] leading-[1.2] tracking-[-1px] text-black @7xl/page:text-[3em] @7xl/page:leading-[1.2083] @7xl/page:tracking-[-0.0208em]",
    /* 22, as both drawings set it. Held at 28 the panel on Heavy
       Transport stood 30 past the 331 it is drawn to, which I had put
       down to Figma clipping the paragraph's box. It was the leading. */
    body: "text-[#121212] [&_p]:leading-7 @7xl/page:[&_p]:leading-[1.375]",
    apart: true,
  },
  amber: {
    min: "@7xl/page:min-h-[571px]",
    panel: "bg-[#ffaf00] justify-center gap-4 @2xl/page:gap-14",
    eyebrow: "text-[#171813]",
    heading: "t-h2 text-[#171813]",
    body: "text-black/60 @2xl/page:pt-3",
  },
};

function TextImage({ data }: SectionProps) {
  const image = ref(data.image);
  const first = imageFirst(data);
  const panel = str(data.tone);

  if (str(data.variant) === "resource") {
    const emphasis = str(data.emphasis);
    const charcoal = panel === "charcoal";
    /* Cream with a highlighted line is the 477 panel, plain cream the 442,
       and Charcoal the 507. */
    const min = charcoal
      ? "@7xl/page:min-h-[507px]"
      : emphasis
        ? "@7xl/page:min-h-[477px]"
        : "@7xl/page:min-h-[442px]";
    return (
      <section className={`nb-measure-split grid @2xl/page:grid-cols-2 ${min}`}>
        <div
          className={`flex flex-col px-4 py-8 nb-measure @2xl/page:px-10 @2xl/page:py-12 @7xl/page:p-[60px] ${
            charcoal
              ? "justify-start bg-[#171813]"
              : "justify-center bg-[#f4f1e9]"
          } ${emphasis ? "gap-4 @2xl/page:gap-[30px]" : ""} ${first ? "@2xl/page:order-2" : ""}`}
        >
          <div
            className={`flex flex-col gap-4 ${emphasis ? "@2xl/page:gap-5" : ""}`}
          >
            <Display
              className={`t-h2 font-medium @2xl/page:whitespace-pre-line ${
                charcoal ? "text-white" : "text-[#171813]"
              }`}
            >
              {str(data.heading) || "Untitled heading"}
            </Display>
            {str(data.body) && (
              <div
                className={`t-body [&_p]:mb-6 [&_p:last-child]:mb-0 @2xl/page:[&_p]:mb-[22px] ${
                  charcoal
                    ? "text-white/65"
                    : emphasis
                      ? "text-black"
                      : "max-w-[530px] text-black/60 @2xl/page:pt-3"
                }`}
                dangerouslySetInnerHTML={{ __html: str(data.body) }}
              />
            )}
          </div>
          {emphasis && (
            <p className="whitespace-pre-line text-lg font-bold leading-[26px] text-[#171714] @2xl/page:text-xl @2xl/page:font-semibold @2xl/page:leading-7">
              {emphasis}
            </p>
          )}
          {str(data.buttonLabel) && (
            <div>
              <Pill
                label={str(data.buttonLabel)}
                action={link(data.buttonAction)}
                tone={charcoal ? "amber" : "ink"}
                padX={6}
              />
            </div>
          )}
        </div>
        <Photo
          image={image}
          className={first ? "@2xl/page:order-1" : ""}
          minHeight="min-h-[260px] @2xl/page:min-h-[320px]"
        />
      </section>
    );
  }

  if (str(data.variant) === "audience") {
    const look = AUDIENCE_LOOK[panel] ?? AUDIENCE_LOOK.sage;
    /* Each of these bands is drawn to its own height — 399 and 460 on
       Heavy Lift and Installation, 447 and 361 on Heavy Transport — so
       the page carries the number and the panel style only sets the
       floor for one that does not.
     *
     * The number is read as a proportion rather than a height. Pinned
     * as a height it was right at the 1440 the drawing is made at and
     * wrong at every width past it: the half stayed 447 tall while it
     * grew to 839 wide, and the photograph lost a quarter of its top
     * and bottom at 1920. Held as a shape, the band grows with the
     * page and the photograph stays whole. */
    const tall =
      typeof data.panelHeight === "number" && data.panelHeight > 0
        ? data.panelHeight
        : 0;
    /* Sage and White hang the paragraph apart from the heading; the rest
       keep it under the heading and put the button after both. */
    const apart = look.apart ?? (panel === "sage" || panel === "white");
    const body = str(data.body) ? (
      <div
        className={`t-body [&_p]:mb-6 [&_p:last-child]:mb-0 @2xl/page:[&_p]:mb-[22px] ${look.body}`}
        dangerouslySetInnerHTML={{ __html: str(data.body) }}
      />
    ) : null;
    const head = (
      <>
        {str(data.eyebrow) && (
          <span
            className={`t-tag font-semibold @max-2xl/page:leading-[normal]! @max-2xl/page:tracking-[2.25px]! ${look.eyebrow}`}
          >
            {str(data.eyebrow)}
          </span>
        )}
        <Display
          className={`whitespace-pre-line font-medium ${look.heading}`}
        >
          {str(data.heading) || "Untitled heading"}
        </Display>
      </>
    );
    return (
      <section
        className={`nb-measure-split grid @2xl/page:grid-cols-2 ${
          tall ? "nb-audience-tall" : look.min
        }`}
        style={
          tall
            ? ({ "--nb-audience-ar": `720 / ${tall}` } as React.CSSProperties)
            : undefined
        }
      >
        <div
          className={`flex flex-col px-4 py-8 nb-measure @2xl/page:px-10 @2xl/page:py-12 @7xl/page:p-[3.75em] ${
            tall ? "nb-band-panel" : ""
          } ${look.panel} ${first ? "@2xl/page:order-2" : ""}`}
        >
          {apart ? (
            <>
              <div className="flex flex-col gap-[1em]">{head}</div>
              {body}
            </>
          ) : (
            <div className="flex flex-col gap-[1em]">
              {head}
              {body}
            </div>
          )}
          {str(data.buttonLabel) && (
            <div className="@max-2xl/page:pt-2">
              <Pill
                label={str(data.buttonLabel)}
                action={link(data.buttonAction)}
                tone={panel === "charcoal" ? "amber" : "ink"}
                className={panel === "amber" ? "!bg-[#181818]" : ""}
                padX={6}
              />
            </div>
          )}
        </div>
        <Photo
          image={image}
          className={`${tall ? "nb-audience-photo" : ""} ${
            first ? "@2xl/page:order-1" : ""
          }`}
          minHeight={
            look.photo ??
            `${panel === "cream" ? "min-h-[300px]" : "min-h-[260px]"} @2xl/page:min-h-[320px]`
          }
        />
      </section>
    );
  }

  if (panel === "cream" || panel === "charcoal") {
    const cream = panel === "cream";
    const story = str(data.variant) === "story";
    return (
      <section
        className={`nb-measure-split grid @2xl/page:grid-cols-2 ${
          story ? "@7xl/page:min-h-[588px]" : "@7xl/page:min-h-[658px]"
        }`}
      >
        <div
          className={`flex flex-col justify-center px-4 py-8 nb-measure @2xl/page:px-10 @2xl/page:py-12 @7xl/page:py-[60px] ${
            cream
              ? "bg-[#f4f1e9] gap-4 @2xl/page:gap-[30px]"
              : "bg-[#171813] gap-4 @2xl/page:gap-14 @7xl/page:py-[50px]"
          } ${first ? "@2xl/page:order-2" : ""}`}
        >
          <div className={cream ? "flex flex-col gap-4 @2xl/page:gap-[30px]" : "flex flex-col gap-4"}>
            <Display
              className={`font-medium @2xl/page:whitespace-pre-line ${
                story && cream
                  ? "t-h2 text-black"
                  : `text-[30px] leading-[34px] @2xl/page:text-[40px] @2xl/page:leading-[1.1] @7xl/page:text-[56px] ${
                      cream
                        ? "@7xl/page:leading-[59px] text-black"
                        : "@7xl/page:leading-[70.56px] text-white"
                    }`
              }`}
            >
              {str(data.heading) || "Untitled heading"}
            </Display>
            {str(data.body) && (
              <div
                className={`t-body [&_li]:ml-6 [&_li]:list-disc [&_p]:mb-6 [&_p:last-child]:mb-0 @2xl/page:[&_p]:mb-[22px] ${
                  cream ? "text-black/70" : "max-w-[554px] text-white/80"
                }`}
                dangerouslySetInnerHTML={{ __html: str(data.body) }}
              />
            )}
          </div>
          {str(data.buttonLabel) && (
            <div className="@max-2xl/page:pt-2">
              <Pill
                label={str(data.buttonLabel)}
                action={link(data.buttonAction)}
                tone="yellow"
                padX={7}
              />
            </div>
          )}
        </div>
        <Photo
          image={image}
          className={first ? "@2xl/page:order-1" : ""}
          minHeight="min-h-[260px] @2xl/page:min-h-[320px]"
        />
      </section>
    );
  }
  const yellow = str(data.tone) === "yellow";
  /* The Residential panel is the light one's sibling: yellow where the
     About page's is sage, with no eyebrow and a narrower paragraph. */
  const sage = str(data.tone) === "sage" || yellow;
  const story = yellow && str(data.variant) === "story";
  const marks = rows(data.logos);

  return (
    <section
      className={`nb-measure-split grid @2xl/page:grid-cols-2 ${
        yellow
          ? `${story ? "@7xl/page:min-h-[588px]" : "@7xl/page:min-h-[478px]"} ${
              first ? "@7xl/page:grid-cols-[698fr_742fr]" : ""
            }`
          : sage
            ? "@7xl/page:min-h-[373px]"
            : ""
      }`}
      style={{ background: yellow ? "#ffb81c" : sage ? "#d9ddd2" : INK }}
    >
      <div
        /* The drawing's panel is 40 in from the page edge and 60 from the
           top, which is the section margin everywhere else on the site —
           so the horizontal padding is the shared one and only the
           vertical is the panel's own. */
        className={`flex flex-col justify-center px-4 py-8 nb-measure @2xl/page:px-10 @2xl/page:py-[66px] ${
          yellow
            ? "gap-4 @2xl/page:gap-10 @7xl/page:py-[50px]"
            : sage
              ? `gap-4 @7xl/page:py-[60px] ${marks.length > 0 ? "@2xl/page:gap-14" : "@2xl/page:gap-10"}`
              : "gap-4"
        } ${first ? "@2xl/page:order-2" : ""}`}
      >
        <div
          className={`flex flex-col ${
            story
              ? "gap-4 @2xl/page:gap-[38px]"
              : sage
                ? "gap-4 @2xl/page:gap-5"
                : "gap-4"
          }`}
        >
          {yellow ? (
            str(data.eyebrow) && (
              <span className="t-tag font-bold text-[#171813]">
                {str(data.eyebrow)}
              </span>
            )
          ) : sage ? (
            <span className="t-tag font-bold text-[#171813]">
              {str(data.eyebrow)}
            </span>
          ) : (
            <Eyebrow>{str(data.eyebrow)}</Eyebrow>
          )}
          <Display
            className={`font-medium @2xl/page:whitespace-pre-line ${
              story
                ? "text-[30px] leading-[34px] text-black @2xl/page:text-[40px] @2xl/page:leading-[1.1] @7xl/page:text-[58px] @7xl/page:leading-[54px]"
                : `${str(data.headingSize) === "panel" ? "t-h2-panel" : "t-h2"} ${
                    yellow
                      ? "max-w-[533px] text-black"
                      : sage
                        ? "text-[#171813]"
                        : "text-white"
                  }`
            }`}
          >
            {str(data.heading) || "Untitled heading"}
          </Display>
          {str(data.body) && (
            <div
              className={`t-body [&_a]:text-[#ffaf00] ${
                yellow
                  ? story
                    ? "max-w-[576px] text-black/60 @2xl/page:pt-[12.7px]"
                    : str(data.bodyStyle) === "full"
                      ? "max-w-[576px] text-black/80"
                      : "max-w-[486px] text-black/60 @2xl/page:pt-3"
                  : sage
                    ? "max-w-[634px] text-black/70"
                    : "max-w-[634px] text-white/65"
              }`}
              dangerouslySetInnerHTML={{ __html: str(data.body) }}
            />
          )}
        </div>

        {/* The Credentials panel closes on a row of certification marks
            rather than a button. They sit at their drawn heights so the
            four keep the proportions their owners publish them in. */}
        {marks.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 @7xl/page:min-h-[82px]">
            {marks.map((mark, index) => {
              const picture = ref(mark.image);
              if (!picture?.url) return null;
              return (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  key={index}
                  src={fileUrl(picture.url)}
                  alt={picture.alt || str(mark.name)}
                  className="h-auto max-h-[52px] w-auto max-w-[140px] object-contain @7xl/page:max-h-[82px] @7xl/page:max-w-[170px]"
                />
              );
            })}
          </div>
        )}

        {str(data.buttonLabel) && (
          <div>
            <Pill
              label={str(data.buttonLabel)}
              action={link(data.buttonAction)}
              tone={sage ? "ink" : "amber"}
              padX={6}
            />
          </div>
        )}
      </div>

      <Photo
        image={image}
        className={first ? "@2xl/page:order-1" : ""}
        minHeight="min-h-[260px] @2xl/page:min-h-[240px]"
      />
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
      className="px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-16"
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

  /* The Resources drawings set this band out differently: the whole
     thing sits inside the page margin on one dark ground, the intro
     panel is a card rather than a full-bleed half, and each checklist
     line gets a tile of its own instead of a bullet. */
  if (str(data.skin) === "resource") {
    return (
      <section
        className="flex flex-col gap-10 px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-[50px]"
        style={{ background: "#121212" }}
      >
        <div className="grid items-stretch @3xl/page:grid-cols-2">
          <div
            className={`flex flex-col gap-4 px-6 py-10 @2xl/page:p-10 @7xl/page:px-10 @7xl/page:py-[60px] ${
              imageFirst(data) ? "@3xl/page:order-2" : ""
            }`}
            style={{ background: "#ffb81c" }}
          >
            <span className="t-tag font-bold text-black">
              {str(data.eyebrow)}
            </span>
            <Display className="t-h2-panel whitespace-pre-line font-medium capitalize text-black">
              {str(data.heading) || "Untitled heading"}
            </Display>
            {str(data.body) && (
              <div
                className="max-w-[538px] t-body text-black/60 [&_a]:underline"
                dangerouslySetInnerHTML={{ __html: str(data.body) }}
              />
            )}
          </div>

          <Photo
            image={image}
            minHeight="min-h-[240px]"
            className={imageFirst(data) ? "@3xl/page:order-1" : ""}
          />
        </div>

        {columns.length > 0 && (
          <div className="grid gap-4 @md/page:grid-cols-2 @3xl/page:grid-cols-3">
            {columns.map((column, index) => {
              const items = rows(column.items);
              const icon = column.icon as IconValue;
              const Icon =
                !isUploadedIcon(icon) && icon
                  ? ICONS[String(icon)]
                  : undefined;
              return (
                <div
                  key={index}
                  className={`flex flex-col gap-6 bg-white/[0.05] p-6 ${itemOutline(
                    index,
                    activeItem,
                  )}`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-14 w-14 shrink-0 items-center justify-center"
                      style={{ background: "#ffb81c" }}
                    >
                      {isUploadedIcon(icon) ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={fileUrl(icon.url)}
                          alt=""
                          className="h-[38px] w-[38px] object-contain"
                        />
                      ) : Icon ? (
                        <Icon className="h-[38px] w-[38px] text-[#252723] [&_*]:stroke-[1.5]" />
                      ) : null}
                    </span>
                    <span className="font-site text-lg font-bold leading-[17.6px] text-white">
                      {str(column.title) || "Column"}
                    </span>
                  </div>

                  <ul className="flex flex-col gap-2">
                    {items.map((item, i) => (
                      <li
                        key={i}
                        className="flex items-center gap-2.5 bg-[#fffdf8]/[0.08] p-4 text-base font-medium capitalize leading-[1.5] text-white"
                      >
                        <Check
                          className="h-[18px] w-[18px] shrink-0"
                          strokeWidth={1.8}
                          style={{ color: AMBER }}
                          aria-hidden
                        />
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

  return (
    <section style={{ background: INK }}>
      {/* The intro sits on amber beside the photo; the columns below on ink. */}
      <div className="nb-measure-split grid @2xl/page:grid-cols-2">
        <div
          className={`flex flex-col justify-center gap-3 px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-12 ${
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
        <div className="grid gap-4 px-4 py-10 @md/page:grid-cols-2 @3xl/page:grid-cols-3 nb-measure @2xl/page:px-10 @2xl/page:py-12">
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
  const note = str(data.note);

  /* The coverage band: each cover gets a tile of its own with a tick, so
     the list reads as a set of things that are in place rather than as a
     sentence of comma-separated terms. */
  if (str(data.layout) === "grid") {
    return (
      <section
        className="flex flex-col gap-5 px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-[50px]"
        style={{ background: "#1e1e1e" }}
      >
        <Display className="text-lg font-bold uppercase leading-[17.6px] text-white">
          {str(data.heading) || "Untitled heading"}
        </Display>

        {/* Five covers fit across the Health & Safety band; six on the
            Capabilities page want three to a line. */}
        <div
          className={`grid gap-2 @2xl/page:grid-cols-2 ${
            str(data.columns) === "row"
              ? "@5xl/page:grid-cols-3 @7xl/page:grid-cols-5"
              : "@5xl/page:grid-cols-3"
          }`}
        >
          {tags.map((tag, index) => (
            <span
              key={index}
              className={`flex items-center bg-[#fffdf8]/[0.08] font-medium text-white ${
                str(data.columns) === "row"
                  ? "gap-4 px-4 py-6 text-lg uppercase"
                  : "gap-2.5 p-4 text-base capitalize"
              } ${itemOutline(index, activeItem)}`}
            >
              <Check
                className="h-[18px] w-[18px] shrink-0"
                strokeWidth={1.8}
                style={{ color: AMBER }}
                aria-hidden
              />
              {str(tag.label) || "Tag"}
            </span>
          ))}
        </div>

        {note && <p className="t-body text-white/75">{note}</p>}
      </section>
    );
  }

  return (
    <section
      className="px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-14"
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

      {note && <p className="mt-5 t-body text-white/75">{note}</p>}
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
      className={`nb-logo-even nb-logo-band px-4 nb-measure @2xl/page:px-10 ${
        above
          ? "py-8 text-center @2xl/page:py-10"
          : `flex flex-wrap items-center gap-x-10 gap-y-2 pb-4 pt-6 @2xl/page:gap-x-[69px] @2xl/page:gap-y-5 @2xl/page:py-8 ${
              /* How tall this band stands is in the stylesheet, under
                 .nb-logo-roomy: the industrial drawing gives it 126,
                 and the other halves of the site have bands of their
                 own that nothing here should reach into. */
              large ? "@2xl/page:py-[3.5px]" : "nb-logo-roomy @2xl/page:py-[3px]"
            }`
      }`}
      /* The band goes out as a variable so the narrow page can hold it
         down: a 120px logo on a phone is a logo per screenful. */
      style={
        { background: ground, "--nb-band": `${band}px` } as React.CSSProperties
      }
    >
      <div
        /* The rule after the label belongs to this layout rather than to
           the dividers setting: in the drawing it is the one line in the
           band, and the logos beyond it have none between them. */
        className={
          above
            ? "mb-5"
            : large
              ? "mb-5 w-full shrink-0 flex-col gap-2 border-r-0 pr-0 @2xl/page:mb-0 @2xl/page:flex @2xl/page:h-[88px] @2xl/page:w-[320px] @2xl/page:justify-center @2xl/page:border-r"
              : "nb-logo-label mb-5 w-full shrink-0 border-r-0 pr-0 @2xl/page:mb-0 @2xl/page:w-[184px] @2xl/page:border-r @2xl/page:pr-0"
        }
        style={
          above ? undefined : { borderColor: large ? "#1212123d" : hairline }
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
        <div
          className={
            above ? "" : "nb-bleed-end min-w-0 flex-1 overflow-hidden"
          }
        >
          <div
            className={`flex items-center gap-x-7 gap-y-4 ${
              above
                ? "flex-wrap justify-center gap-x-[34px] @2xl/page:gap-x-20"
                : `justify-start ${
                    large ? "@2xl/page:gap-x-16" : "@2xl/page:gap-x-[50px]"
                  }`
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
                      /* The box is the band's height and nothing else, so
                       nothing is ever stretched to fit; what sits inside
                       it is one rectangle for every logo on the page, cut
                       in the stylesheet. The rule between two of them is
                       drawn rather than bordered, because the drawing
                       gives it 56 of the band's height and not all of
                       it. */
                      className={`nb-logo relative inline-flex shrink-0 items-center justify-center ${
                        dividers && (index > 0 || pass > 0)
                          ? "nb-logo-rule"
                          : ""
                      } ${pass === 0 ? itemOutline(index, activeItem) : ""}`}
                      style={
                        dividers && (index > 0 || pass > 0)
                          ? ({ "--nb-rule": hairline } as React.CSSProperties)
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
                          className="nb-logo-img"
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
type StudyCard = {
  eyebrow: string;
  title: string;
  challenge: string;
  solution: string;
  image: FileRef | null;
  /* Where READ MORE goes. Empty draws the words without a link, which
     is what the bands have always done. */
  href: string;
  /* Only the bands show these; the other two layouts have nowhere to
     put them and read an empty list. */
  figures: { value: string; label: string }[];
};

/**
 * Three case studies side by side.
 *
 * The Resources pages close on the portfolio card rather than on a
 * band: the photograph on top, the client above a one-line account of
 * what the job asked of us, and READ MORE to the project itself. The
 * run of further client names sits under them on one line.
 */
function StudyGrid({
  data,
  activeItem,
  cards,
  linkText,
}: {
  data: Record<string, unknown>;
  activeItem: number | null;
  cards: StudyCard[];
  linkText: string;
}) {
  const eyebrow = str(data.eyebrow);
  const heading = str(data.heading);

  return (
    <section
      className="flex flex-col gap-10 px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-[50px]"
      style={{ background: INK }}
    >
      {(eyebrow || heading) && (
        <div className="flex flex-col gap-4">
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          {heading && (
            <Display className="t-h2 font-medium capitalize text-white">
              {heading}
            </Display>
          )}
        </div>
      )}

      {cards.length === 0 ? (
        <p className="border border-dashed border-white/15 px-6 py-8 text-center text-xs font-medium text-white/40">
          No projects linked yet.
        </p>
      ) : (
        <div className="grid gap-4 @3xl/page:grid-cols-2 @6xl/page:grid-cols-3">
          {cards.map((card, index) => (
            <article
              key={index}
              className={`flex flex-col ${itemOutline(index, activeItem)}`}
            >
              <Photo image={card.image} minHeight="min-h-[260px] @6xl/page:min-h-[400px]" />
              <div className="flex flex-1 flex-col gap-5 border-x border-b border-white/[0.06] bg-white/[0.05] px-4 py-6">
                <h3 className="text-[28px] font-semibold leading-[31px] text-white">
                  {card.title || "Untitled project"}
                </h3>
                <div className="flex flex-1 flex-col justify-between gap-10">
                  {card.challenge && (
                    <p className="border-t border-white/10 pt-4 text-lg leading-6 text-white/65">
                      {card.challenge}
                    </p>
                  )}
                  <SiteLink
                    href={card.href}
                    className="inline-flex items-center gap-2 text-base font-bold uppercase tracking-[3px] text-[#ffb81c] transition-opacity hover:opacity-80"
                  >
                    {linkText}
                    <ArrowRight className="h-4 w-4" />
                  </SiteLink>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {str(data.note) && (
        <div className="flex flex-col gap-2 @3xl/page:flex-row @3xl/page:gap-10">
          <span className="shrink-0 font-site text-2xl font-medium text-white @3xl/page:leading-[48px]">
            {str(data.noteLabel) || "Also trusted with"}
          </span>
          <p className="t-body text-white/55 @3xl/page:leading-[48px]">
            {str(data.note)}
          </p>
        </div>
      )}
    </section>
  );
}

/**
 * Featured projects, one at a time.
 *
 * The grid treats projects as a list to scan. This treats them as one
 * photograph at a time, the way the Industrial page does: the picture has
 * the whole width, the project's name sits on the dark foot of it, and the
 * arrows are the only way through — so the page shows a job rather than a
 * catalogue of them.
 */
function FeatureStudies({
  data,
  activeItem,
  cards,
}: {
  data: Record<string, unknown>;
  activeItem: number | null;
  cards: StudyCard[];
}) {
  const [picked, setPicked] = React.useState(0);
  const current = Math.min(activeItem ?? picked, Math.max(cards.length - 1, 0));
  const card = cards[current];
  const step = (by: number) =>
    setPicked((cards.length + current + by) % cards.length);

  return (
    <section
      className="flex flex-col gap-10 pt-12 @7xl/page:gap-14 @7xl/page:pt-[50px]"
      style={{ background: "#1c1e1a" }}
    >
      {(str(data.eyebrow) || str(data.heading) || str(data.buttonLabel)) && (
        <div className="flex flex-col gap-6 px-4 nb-measure @2xl/page:px-10 @5xl/page:flex-row @5xl/page:items-end @5xl/page:justify-between">
          <div className="flex flex-col gap-5 @5xl/page:max-w-[802px]">
            <span className="t-tag font-bold" style={{ color: AMBER }}>
              {str(data.eyebrow)}
            </span>
            <Display className="t-h2 font-medium text-white">
              {str(data.heading) || "Untitled heading"}
            </Display>
          </div>
          {str(data.buttonLabel) && (
            <div className="shrink-0">
              <Pill
                label={str(data.buttonLabel)}
                action={link(data.buttonAction)}
                tone="outlineSoft"
                padX={6}
              />
            </div>
          )}
        </div>
      )}

      {!card ? (
        <p className="mx-6 mb-10 border border-dashed border-white/15 px-6 py-8 text-center text-xs font-medium text-white/40 @2xl/page:mx-10">
          No projects linked yet.
        </p>
      ) : (
        <div className="relative aspect-[1440/663] w-full bg-white/[0.06]">
          {card.image?.url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={fileUrl(card.image.url)}
              alt={card.image.alt ?? card.title}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : null}
          {/* The name is set on the photograph, so the photograph has to
              darken towards its foot for the name to be readable on any
              of them. */}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/[0.56]" />

          <div
            className={`absolute inset-x-0 bottom-0 flex items-end justify-between gap-6 px-4 pb-6 nb-measure @2xl/page:px-10 @7xl/page:pb-16 ${itemOutline(
              current,
              activeItem,
            )}`}
          >
            <div className="flex max-w-[630px] flex-col">
              {card.eyebrow && (
                <span className="t-tag font-bold" style={{ color: AMBER }}>
                  {card.eyebrow}
                </span>
              )}
              <h3 className="t-h3 mt-2 font-medium text-white">
                {card.title || "Untitled project"}
              </h3>
              {card.challenge && (
                <p className="mt-2 max-w-[512px] t-body text-white">
                  {card.challenge}
                </p>
              )}
            </div>

            {cards.length > 1 && (
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  aria-label="Previous project"
                  onClick={(e) => {
                    e.stopPropagation();
                    step(-1);
                  }}
                  className="inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-[#ffaf00] text-[#171813] hover:opacity-85 @2xl/page:h-14 @2xl/page:w-14"
                >
                  <ArrowRight className="h-5 w-5 rotate-180 @2xl/page:h-6 @2xl/page:w-6" />
                </button>
                <button
                  type="button"
                  aria-label="Next project"
                  onClick={(e) => {
                    e.stopPropagation();
                    step(1);
                  }}
                  className="inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-[#ffaf00] text-[#171813] hover:opacity-85 @2xl/page:h-14 @2xl/page:w-14"
                >
                  <ArrowRight className="h-5 w-5 @2xl/page:h-6 @2xl/page:w-6" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/**
 * The projects, one band to a project, the photograph changing sides.
 *
 * Each band is half photograph and half words: the project's name, who
 * it was for and where, a paragraph on what happened, and three figures
 * in a row of boxes. The side the photograph takes turns over band by
 * band, so the eye crosses the page instead of running down one edge of
 * it. A phone has no other side to put it on, so there the photograph
 * goes above the words and every band reads the same way.
 *
 * The boxes share their walls. Each one carries its left and its two
 * long sides and the last one closes the row, which is four hairlines
 * rather than the six a plain border on each would draw.
 */
function StudyRows({
  data,
  activeItem,
  cards,
  side,
  linkText,
}: {
  data: Record<string, unknown>;
  activeItem: number | null;
  cards: StudyCard[];
  side: string;
  linkText: string;
}) {
  const eyebrow = str(data.eyebrow);
  const heading = str(data.heading);
  const buttonLabel = str(data.buttonLabel);

  return (
    <section style={{ background: INK }}>
      {(eyebrow || heading) && (
        <div className="flex flex-col gap-4 px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:pb-12 @2xl/page:pt-[100px]">
          {eyebrow && (
            <span className="t-tag font-bold" style={{ color: AMBER }}>
              {eyebrow}
            </span>
          )}
          {heading && (
            <Display className="t-h2 max-w-[928px] font-medium text-white">
              {heading}
            </Display>
          )}
        </div>
      )}

      {cards.length === 0 ? (
        <p className="mx-4 mb-10 border border-dashed border-white/15 px-6 py-8 text-center text-xs font-medium text-white/40 @2xl/page:mx-10">
          No projects linked yet.
        </p>
      ) : (
        cards.map((card, index) => {
          /* Alternating opens with the words, so the first band runs the
             way the page does. */
          const photoRight =
            side === "alternate" ? index % 2 === 0 : side !== "left";

          return (
            <div
              key={index}
              className={[
                "flex flex-col-reverse",
                photoRight
                  ? "@5xl/page:flex-row"
                  : "@5xl/page:flex-row-reverse",
                itemOutline(index, activeItem),
              ].join(" ")}
            >
              <div className="w-full border-t border-white/30 bg-white/[0.05] px-4 py-10 @5xl/page:w-1/2 @5xl/page:px-10 @5xl/page:py-[60px]">
                <div className="flex flex-col gap-6 @5xl/page:gap-[25px]">
                  <div className="flex flex-col gap-3 @5xl/page:gap-5">
                    <h3 className="font-site text-[32px] font-medium leading-[34px] tracking-[-0.5px] text-white @5xl/page:text-[52px] @5xl/page:leading-[54px] @5xl/page:tracking-[-1px]">
                      {card.title || "Untitled project"}
                    </h3>

                    {card.eyebrow && (
                      <p
                        className="text-[12px] font-semibold uppercase leading-normal tracking-[2.2px] @5xl/page:text-[14px] @5xl/page:tracking-[3px]"
                        style={{ color: AMBER }}
                      >
                        {card.eyebrow}
                      </p>
                    )}

                    {card.challenge && (
                      <p className="text-base leading-6 text-white/55">
                        {card.challenge}
                      </p>
                    )}
                  </div>

                  {card.figures.length > 0 && (
                    <div className="flex">
                      {card.figures.map((figure, place) => (
                        <div
                          key={place}
                          className={[
                            "flex min-w-0 flex-1 flex-col gap-2 border-y-[0.5px] border-l-[0.5px] border-white/30 px-4 py-4 @5xl/page:px-6 @5xl/page:py-5",
                            place === card.figures.length - 1
                              ? "border-r-[0.5px]"
                              : "",
                          ].join(" ")}
                        >
                          <p className="font-site text-[28px] font-medium capitalize leading-none text-white @5xl/page:text-[40px]">
                            {figure.value}
                          </p>
                          <p className="text-[11px] uppercase leading-normal text-white @5xl/page:text-[12px]">
                            {figure.label}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <span
                    className="inline-flex items-center gap-2 text-[14px] font-bold uppercase tracking-[2.2px] @5xl/page:text-base @5xl/page:tracking-[3px]"
                    style={{ color: "#ffb81c" }}
                  >
                    {linkText}
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </div>

              <div className="relative aspect-[720/599] w-full bg-white/[0.06] @5xl/page:w-1/2 @5xl/page:self-stretch">
                {card.image?.url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={fileUrl(card.image.url)}
                    alt={card.image.alt ?? card.title}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : null}
              </div>
            </div>
          );
        })
      )}

      {buttonLabel && (
        <div className="flex justify-center px-4 py-10 @2xl/page:px-10 @2xl/page:pb-[100px] @2xl/page:pt-[60px]">
          <Pill
            label={buttonLabel}
            action={link(data.buttonAction)}
            tone="outlineSoft"
            padX={6}
          />
        </div>
      )}
    </section>
  );
}

function CaseStudies({ data, activeItem = null }: SectionProps) {
  const { projects } = useProjects();
  const manual = str(data.cardSource) === "manual";
  const linkText = str(data.linkText) || "READ MORE";
  const side = str(data.imageSide) || "alternate";
  const allDark = str(data.cardColours) === "dark";

  /* The height the drawing gives each of these bands — 560 on Marine
     Transport, where Heavy Lift and Installation draws 516. The number
     is read as a shape rather than a height, the same way the audience
     bands read theirs: pinned as a height the photograph would lose its
     top and bottom on every screen past the 1440 the drawing is made
     at. At zero the rows keep the floor they have always had. */
  const rowHeight =
    typeof data.cardHeight === "number" && data.cardHeight > 0
      ? data.cardHeight
      : 0;

  const cards = manual
    ? rows(data.cards).map((card) => ({
        eyebrow: [str(card.label), str(card.year)].filter(Boolean).join(" · "),
        label: str(card.label),
        place: str(card.place),
        year: str(card.year),
        title: str(card.title),
        challenge: str(card.summary),
        solution: str(card.solution),
        image: ref(card.image),
        href: hrefOf(link(card.action)),
        figures: rows(card.figures).map((figure) => ({
          value: str(figure.value),
          label: str(figure.label),
        })),
      }))
    : projectsByIds(projects, data.projects).map((project) => ({
        eyebrow: [project.client, project.year].filter(Boolean).join(" · "),
        label: project.client ?? "",
        place: "",
        year: project.year ? String(project.year) : "",
        title: localText(project.title),
        challenge: localText(project.challenge) || localText(project.excerpt),
        solution: localText(project.solution),
        image: project.thumbnail ?? null,
        href: project.slug ? `/industrial/portfolio/${project.slug}` : "",
        figures: [],
      }));

  if (str(data.layout) === "cards") {
    return (
      <StudyGrid
        data={data}
        activeItem={activeItem}
        cards={cards}
        linkText={linkText}
      />
    );
  }

  if (str(data.layout) === "feature") {
    return <FeatureStudies data={data} activeItem={activeItem} cards={cards} />;
  }

  if (str(data.layout) === "rows") {
    return (
      <StudyRows
        data={data}
        activeItem={activeItem}
        cards={cards}
        side={side}
        linkText={linkText}
      />
    );
  }

  /*
   * The two-column layout, as Heavy Lift and Installation draws it: a
   * heading band with the way to the rest of the work at its right,
   * then a run of bands, each half photograph and half story, told as
   * the challenge and what was done about it. Alternating the side the
   * photograph falls on keeps them from reading as identical tiles.
   */
  return (
    <section style={{ background: "#1c1e1a" }}>
      {(str(data.eyebrow) || str(data.heading)) && (
        <div
          className="flex flex-col gap-6 px-4 py-10 nb-measure @2xl/page:px-10 @7xl/page:flex-row @7xl/page:items-end @7xl/page:justify-between @7xl/page:gap-10 @7xl/page:py-[50px]"
          style={{ background: "#171813" }}
        >
          <div className="flex flex-col gap-[19px]">
            {str(data.eyebrow) && (
              <span className="t-tag font-bold" style={{ color: AMBER }}>
                {str(data.eyebrow)}
              </span>
            )}
            <Display className="t-h2 whitespace-pre-line font-medium text-white">
              {str(data.heading) || "Untitled heading"}
            </Display>
          </div>
          {str(data.buttonLabel) && (
            <div className="shrink-0">
              <Pill
                label={str(data.buttonLabel)}
                action={link(data.buttonAction)}
                tone="outlineSoft"
                /* The same 24 and 20 the band at the foot of the page
                   takes, which comes to the 214 the drawings give this
                   button. At 32 it stood twelve wide. */
                padX={6}
                gap={5}
              />
            </div>
          )}
        </div>
      )}

      {cards.length === 0 ? (
        <p className="mx-6 my-8 border border-dashed border-white/15 px-6 py-8 text-center text-xs font-medium text-white/40 @2xl/page:mx-10">
          {manual
            ? "No cards yet."
            : "No projects linked yet. Pick them from Industrial Portfolio."}
        </p>
      ) : (
        <div>
          {cards.map((card, index) => {
            const photoFirst =
              side === "left" || (side === "alternate" && index % 2 === 0);
            const amber = !allDark && index % 2 === 1;

            return (
              <div
                className="grid @2xl/page:grid-cols-2"
                key={index}
                style={
                  rowHeight
                    ? ({
                        "--nb-audience-ar": `720 / ${rowHeight}`,
                      } as React.CSSProperties)
                    : undefined
                }
              >
                <Photo
                  image={card.image}
                  minHeight="min-h-[260px]"
                  className={`${
                    rowHeight ? "nb-audience-photo" : "@7xl/page:aspect-[720/516]"
                  } ${photoFirst ? "" : "@2xl/page:order-2"}`}
                />
                <div
                  className={`nb-band-panel flex flex-col justify-center gap-6 px-4 py-10 @2xl/page:px-10 @7xl/page:gap-[1.5625em] @7xl/page:px-[3.75em] ${
                    /* Where the page gives the run a height of its own,
                       the words are centred in it and the 60 is only a
                       floor the drawing never reaches. Left at 60 it is
                       the one thing that can push a band past the height
                       it was drawn to, which is what the first of these
                       three did. */
                    rowHeight
                      ? "@7xl/page:py-[1.25em]"
                      : "@7xl/page:min-h-[516px] @7xl/page:py-[3.75em]"
                  } ${
                    photoFirst ? "" : "@2xl/page:order-1"
                  } ${itemOutline(index, activeItem)}`}
                  style={{ background: amber ? AMBER : "#1c1e1a" }}
                >
                  <div className="flex flex-col gap-4 @7xl/page:gap-[1em]">
                    {(card.label || card.year) && (
                      <div
                        className={`flex items-start justify-between gap-5 text-sm font-bold uppercase leading-none tracking-[3px] @7xl/page:text-[0.875em] @7xl/page:tracking-[0.1875em] ${
                          amber ? "text-[#121212]" : "text-[#ffaf00]"
                        }`}
                      >
                        <span className="flex flex-col gap-[5px] @7xl/page:gap-[0.3125em]">
                          <span>{card.label}</span>
                          {card.place && <span>{card.place}</span>}
                        </span>
                        {card.year && (
                          /* On the wide screens this slot holds a year
                             and never needs the room; Marine Transport
                             puts a route in it — "Sidney, BC to Port
                             McNeil, BC", 316 wide — and on a 390 phone
                             an unshrinkable 316 pushed the page 58 off
                             its own right edge. It may shrink there. */
                          <span className="text-right @2xl/page:shrink-0">
                            {card.year}
                          </span>
                        )}
                      </div>
                    )}

                    <Display
                      className={`font-site text-[32px] font-medium capitalize leading-[1.15] @7xl/page:text-[3em] @7xl/page:leading-[1.1458] ${
                        amber ? "text-[#121212]" : "text-white"
                      }`}
                    >
                      {card.title || "Untitled project"}
                    </Display>
                  </div>

                  {(card.challenge || card.solution) && (
                    <div className="flex flex-col gap-6 @7xl/page:gap-[1.5em]">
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
                    </div>
                  )}

                  <SiteLink
                    href={card.href}
                    className={`inline-flex items-center gap-2 text-base font-bold uppercase tracking-[3px] @7xl/page:text-[1em] @7xl/page:tracking-[0.1875em] ${"transition-opacity hover:opacity-70 "}${
                      amber ? "text-[#121212]" : "text-[#ffaf00]"
                    }`}
                  >
                    {linkText}
                    <ArrowRight className="h-4 w-4" />
                  </SiteLink>
                </div>
              </div>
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
  /* The drawing stacks these: the word in twenty, greyed back, over the
     sentence in sixteen. */
  return (
    <div className="flex flex-col gap-2">
      <span
        className={`text-xl font-semibold leading-7 @7xl/page:text-[1.25em] @7xl/page:leading-[1.4] ${
          amber ? "text-[#121212]/40" : "text-white/40"
        }`}
      >
        {label}
      </span>
      <p className={`t-body ${amber ? "text-[#121212]" : "text-white"}`}>
        {text}
      </p>
    </div>
  );
}

function SplitCta({ data }: SectionProps) {
  const image = ref(data.image);

  const first = imageFirst(data);

  /* A division panel on a division-intro page: cream, the name at the top
     and the sentence and button at the foot, with the button in yellow.
     Dark is the portfolio panel on the Industrial page: charcoal, white
     text, a figure picked out in yellow and an outlined button. */
  const cream = str(data.tone) === "bone";
  const dark = str(data.tone) === "ink";

  /* The Residential pages close on a yellow panel beside a photograph: the
     eyebrow, the heading, a short line and one black button. */
  if (str(data.tone) === "yellow") {
    /* The Resources drawings set the same panel out more widely: 16
       between the three lines and 60 down to the button, where the
       Residential ones use 8, 10 and 30. */
    const roomy = str(data.spacing) === "roomy";
    return (
      <section className="nb-measure-split grid @2xl/page:grid-cols-2 @7xl/page:min-h-[450px]">
        <div
          className={`flex flex-col justify-center gap-4 bg-[#ffb81c] px-4 py-8 nb-measure @2xl/page:px-10 @2xl/page:py-12 @7xl/page:py-[60px] ${
            roomy ? "@2xl/page:gap-[60px]" : "@2xl/page:gap-[30px]"
          } ${imageFirst(data) ? "@2xl/page:order-2" : ""}`}
        >
          <div className={`flex flex-col gap-4 ${roomy ? "@2xl/page:gap-4" : "@2xl/page:gap-2.5"}`}>
            <div
              className={`flex flex-col gap-4 text-black ${roomy ? "@2xl/page:gap-4" : "@2xl/page:gap-2"}`}
            >
              {str(data.eyebrow) && (
                <span className="t-tag font-bold">{str(data.eyebrow)}</span>
              )}
              <Display className="t-h2 font-medium @2xl/page:whitespace-pre-line">
                {str(data.heading) || "Untitled heading"}
              </Display>
            </div>
            {str(data.body) && (
              <p
                className={`max-w-[576px] t-body text-black/60 ${
                  roomy ? "" : "@2xl/page:pt-3"
                }`}
              >
                {str(data.body)}
              </p>
            )}
          </div>
          {str(data.buttonLabel) && (
            <div className="flex flex-col gap-3 pt-2 @2xl/page:flex-row @2xl/page:flex-wrap @2xl/page:pt-0">
              <Pill
                label={str(data.buttonLabel)}
                action={link(data.buttonAction)}
                tone="ink"
                className="!bg-black @max-2xl/page:w-full @max-2xl/page:justify-center"
                padX={7}
              />
              {str(data.secondButtonLabel) && (
                <Pill
                  label={str(data.secondButtonLabel)}
                  action={link(data.secondButtonAction)}
                  tone="outlineDark"
                  className="@max-2xl/page:w-full @max-2xl/page:justify-center"
                  padX={7}
                />
              )}
            </div>
          )}
        </div>
        <Photo
          image={image}
          minHeight="min-h-[260px]"
          className={imageFirst(data) ? "@2xl/page:order-1" : ""}
        />
      </section>
    );
  }
  const spread = str(data.arrangement) === "spread" || dark;

  /* The heading opens with a figure the drawing sets in yellow. It is
     stored as part of the heading rather than beside it, so the line
     still reads as one sentence wherever it is listed or searched. */
  const heading = str(data.heading) || "Untitled heading";
  const lit = str(data.headingHighlight);
  const marked = lit && heading.startsWith(lit);

  return (
    <section
      className="nb-measure-split grid @2xl/page:grid-cols-2"
      style={dark ? { background: "#1c1e1a" } : undefined}
    >
      <div
        className={`flex flex-col gap-8 px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-14 @7xl/page:p-[60px] ${
          spread
            ? `justify-between @7xl/page:gap-[60px] ${
                dark ? "@7xl/page:py-[50px]" : "@7xl/page:min-h-[531px]"
              }`
            : "justify-center @7xl/page:gap-[87px]"
        } ${first ? "@2xl/page:order-2" : ""}`}
        style={{ background: dark ? "#252723" : cream ? "#f4f1e9" : AMBER }}
      >
        {/* The text block and the button are two things 87px apart in the
            drawing, so the gap is between them and not inside either. */}
        <div className="flex flex-col gap-5">
          <span
            className="t-tag font-bold"
            style={{ color: dark ? AMBER : "#171813" }}
          >
            {str(data.eyebrow)}
          </span>
          <Display
            className={`font-medium ${dark ? "text-white" : "text-[#171813]"} ${
              dark
                ? "t-h2"
                : spread
                  ? "text-[40px] leading-[1.15] @7xl/page:text-[52px] @7xl/page:leading-[70.56px]"
                  : "t-h2 max-w-[564px]"
            }`}
          >
            {marked ? (
              <>
                <span style={{ color: AMBER }}>{lit}</span>
                {heading.slice(lit.length)}
              </>
            ) : (
              heading
            )}
          </Display>
          {!spread && str(data.body) && (
            <p className="t-h3 font-medium text-black">{str(data.body)}</p>
          )}
          {dark && str(data.body) && (
            <p className="t-h3 font-medium text-[#f4f1e9]">
              {str(data.body)}
            </p>
          )}
          {dark && str(data.note) && (
            <p className="t-body text-white/75">{str(data.note)}</p>
          )}
        </div>
        <div className="flex flex-col gap-8 @7xl/page:gap-10">
          {spread && !dark && str(data.body) && (
            <p className="text-2xl font-medium leading-9 tracking-[-1px] text-[#171813] @7xl/page:text-[28px] @7xl/page:leading-[40px]">
              {str(data.body)}
            </p>
          )}
          <div>
            <Pill
              label={str(data.buttonLabel)}
              action={link(data.buttonAction)}
              tone={dark ? "outlineSoft" : cream ? "amber" : "ink"}
              padX={6}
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
 * Has the page moved off the top?
 *
 * The header is written on the opening photograph, where it needs no
 * ground of its own. The moment the picture scrolls away it is written
 * on whatever happens to be passing underneath, so it takes a ground at
 * the first sign of movement and keeps it until the page comes home.
 *
 * `scrollY` and not an observer: the header is pinned to the top of the
 * window, so the only thing worth knowing is whether the window is at
 * the top. In the editor the window never moves and this stays false,
 * which is right — there the band is drawn on its own dark anyway.
 */
function useScrolled(): boolean {
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    const read = () => setScrolled(window.scrollY > 8);
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, []);

  return scrolled;
}

/**
 * The site header.
 *
 * One row, as the design has it: who you are on the left, where you can go
 * on the right, and the side switch last because it reframes everything
 * beside it.
 *
 * Below the measure that row does not fit — the tagline alone is 358 of
 * it — so the links and the switch move into a drawer that comes in from
 * the right, and all that is left in the band is the mark and the way in.
 * The drawer hangs off the header rather than off the document because
 * the page is a container query: `contain` makes this element a
 * containing block for anything fixed inside it, so a fixed drawer would
 * pin itself to the page instead of the window. The header is already
 * pinned, so hanging the drawer under it comes to the same thing.
 */
/**
 * The Residential header, as the drawing has it: two rows of 70, a rule
 * between and under them, and the logo plate hanging from the top edge
 * over both. It is drawn on the hero rather than above it — `SitePage`
 * lays it over the opening screen — so its own ground is only a fallback
 * for a page that opens on something else.
 */
/*
 * One entry of the phone menu: a link, or a heading that folds its
 * pages open and shut. The drawing shows every group open, so they
 * start that way.
 */
function MobileMenuGroup({
  item,
  onNavigate,
}: {
  item: Record<string, unknown>;
  onNavigate: () => void;
}) {
  const under = rows(item.links);
  const [shown, setShown] = React.useState(true);
  const label = str(item.label) || "Menu item";
  const row =
    "flex w-full items-center gap-2 py-4 text-left text-base font-medium capitalize leading-6 text-white!";

  return (
    <div className="border-b border-white/15!">
      {under.length === 0 ? (
        <SiteLink href={str(item.href)} className={row} onClick={onNavigate}>
          {label}
        </SiteLink>
      ) : (
        <>
          <button
            type="button"
            aria-expanded={shown}
            onClick={() => setShown((was) => !was)}
            className={row}
          >
            <span className="min-w-0 flex-1">{label}</span>
            <ChevronDown
              aria-hidden
              className={`h-6 w-6 shrink-0 transition-transform ${
                shown ? "rotate-180" : ""
              }`}
            />
          </button>
          {shown && (
            <div className="flex flex-col gap-2 pb-3 pl-4">
              {under.map((entry, index) => (
                <SiteLink
                  key={index}
                  href={str(entry.href)}
                  onClick={onNavigate}
                  className="flex items-center gap-2 py-2.5 pr-1 text-base capitalize leading-6 text-white/80!"
                >
                  <span className="min-w-0 flex-1">
                    {str(entry.label) || "Page"}
                  </span>
                  <ArrowRight aria-hidden className="h-4 w-4 shrink-0" />
                </SiteLink>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function ResidentialHeader({ data, activeItem = null }: SectionProps) {
  const logo = ref(data.logo);
  const menu = rows(data.menu);
  const topLinks = rows(data.topLinks);
  /* Below the measure the two rows fold into one panel behind a button,
     as the Industrial header does: a bar of 64 instead of 300. */
  const [open, setOpen] = React.useState(false);
  /* Laid over a photograph the bar has no ground of its own, so it takes
     one once the page has moved under it. */
  const [scrolled, setScrolled] = React.useState(false);
  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /*
   * The side switch, worked out the same way as the other header's.
   * This one had Industrial painted amber in the markup, so every
   * residential page said you were on the industrial side — and the
   * universal home page, which is on neither, said it too.
   */
  const here = useHere();
  const onSide = str(data.side);
  const side = onSide === "residential" ? 1 : 0;
  const lit = onSide === "residential" || onSide === "industrial";
  const [pressed, setPressed] = React.useState<{
    half: number;
    from: number;
  } | null>(null);
  const took = Boolean(pressed && pressed.from === side);
  const marked = took && pressed ? pressed.half : side;
  const { hold: holdSide, box: sideBox } = useKnob(marked);

  const text = "text-base font-normal capitalize text-white";
  const chevron = <ChevronDown className="h-[18px] w-[18px]" aria-hidden />;

  /* A row of either nav: a link, or a link with its pages under it. */
  const navRow = (item: Record<string, unknown>, className: string) => {
    if (rows(item.links).length > 0) {
      return <NavRow item={item} className={className} chevron={chevron} />;
    }
    const on = onThisPage(item.href, here);
    return (
      <SiteLink
        href={str(item.href)}
        className={className}
        style={on ? hereMark : undefined}
        aria-current={on ? "page" : undefined}
      >
        {str(item.label) || "Menu item"}
        {str(item.kind) === "dropdown" && chevron}
      </SiteLink>
    );
  };

  return (
    <header
      className="nb-res-header relative z-20 bg-[#0f1115]"
      data-open={open}
      data-solid={open || scrolled}
    >
      {/* The phone: a bar of 48 with the plate hanging from it, then the
          whole menu on the dark when the button is pressed. */}
      <div className="@5xl/page:hidden">
        <div className="relative flex h-12 items-start gap-2 border-b border-white/20 px-4">
          <SiteLink
            href="/residential"
            aria-label="Nickel Bros home"
            className="relative z-10 shrink-0"
          >
            {logo?.url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={fileUrl(logo.url)}
                alt="Nickel Bros"
                className="h-auto w-[76px]"
              />
            ) : (
              <span className="flex h-[50px] w-[76px] items-center justify-center bg-white text-[11px] font-extrabold leading-[1.1] text-slate-900">
                NICKEL BROS
              </span>
            )}
          </SiteLink>

          <div className="flex h-full min-w-0 flex-1 items-center justify-end gap-2">
            {(str(data.switchIndustrial) || str(data.switchResidential)) && (
              <span className="flex min-w-0 max-w-[186px] flex-1 overflow-hidden rounded-full border border-white/40">
                {[0, 1].map((half) => (
                  <SiteLink
                    key={half}
                    href={str(
                      half === 0
                        ? data.switchIndustrialHref
                        : data.switchResidentialHref,
                    )}
                    onClick={() => {
                      const to = str(
                        half === 0
                          ? data.switchIndustrialHref
                          : data.switchResidentialHref,
                      );
                      setPressed({ half, from: side });
                      crossing(to, window.location.pathname);
                    }}
                    className={`flex h-9 min-w-0 flex-1 items-center justify-center px-2 text-sm font-medium capitalize leading-5 text-[#171813] ${
                      (lit || took) && marked === half
                        ? "bg-[#ffaf00]"
                        : "bg-white"
                    }`}
                  >
                    {half === 0
                      ? str(data.switchIndustrial) || "Industrial"
                      : str(data.switchResidential) || "Residential"}
                  </SiteLink>
                ))}
              </span>
            )}
            <button
              type="button"
              aria-expanded={open}
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={(e) => {
                e.stopPropagation();
                setOpen((was) => !was);
              }}
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-end text-white"
            >
              {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="flex max-h-[calc(100svh-48px)] flex-col gap-6 overflow-y-auto px-4 py-10">
            {str(data.tagline) && (
              <p className="w-full text-xs font-bold uppercase leading-[18px] tracking-[0.86px] text-white!">
                {str(data.tagline)}
              </p>
            )}
            <nav className="flex flex-col">
              {[...topLinks, ...menu].map((item, index) => (
                <MobileMenuGroup
                  key={index}
                  item={item}
                  onNavigate={() => setOpen(false)}
                />
              ))}
            </nav>
            {str(data.ctaLabel) && (
              <SiteLink
                href={hrefOf(link(data.ctaAction))}
                onClick={() => setOpen(false)}
                className="flex w-full items-center justify-center gap-4 rounded-full bg-[#ffaf00] px-6 py-[14px] text-base font-medium capitalize leading-6 text-[#121212]"
              >
                {str(data.ctaLabel)}
                <ArrowRight aria-hidden className="h-4 w-4" />
              </SiteLink>
            )}
          </div>
        )}
      </div>

      <div className="nb-measure hidden px-6 @2xl/page:px-10 @5xl/page:block">
        <div className="relative">
          <div className="flex items-center justify-between py-3 @5xl/page:contents">
          {/* The mark goes to the front of the whole company, not to
              the front of the half you happen to be standing in. The
              industrial header has always done this; the residential
              one was sending the mark back to its own side, so there
              was no way out of residential except the switch. */}
          <SiteLink href="/" className="contents" aria-label="Nickel Bros home">
          {logo?.url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={fileUrl(logo.url)}
              alt="Nickel Bros"
              className="z-10 h-10 w-auto @5xl/page:absolute @5xl/page:left-0 @5xl/page:top-0 @5xl/page:mb-0 @5xl/page:h-auto @5xl/page:w-[239px]"
            />
          ) : (
            <span className="flex h-10 w-20 items-center bg-white px-3 text-[13px] font-extrabold leading-[1.1] text-slate-900 @5xl/page:absolute @5xl/page:left-0 @5xl/page:top-0 @5xl/page:h-[120px] @5xl/page:w-[239px]">
              NICKEL BROS
            </span>
          )}
          </SiteLink>

          <button
            type="button"
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={(e) => {
              e.stopPropagation();
              setOpen((was) => !was);
            }}
            /* A 24 icon in a 40 box leaves 8 a side; pull it out by that
               much so the icon lands on the content edge. */
            className="-mr-2 inline-flex h-10 w-10 cursor-pointer items-center justify-center text-white @5xl/page:hidden"
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
          </div>

          <div
            className={`${
              open ? "flex" : "hidden"
            } max-h-[calc(100svh-64px)] flex-col gap-2 overflow-y-auto pb-4 @5xl/page:flex @5xl/page:max-h-none @5xl/page:overflow-visible @5xl/page:pb-0 @5xl/page:pl-[260px]`}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-3 border-b border-white/10 py-3 @5xl/page:h-[71px] @5xl/page:flex-nowrap @5xl/page:justify-start @5xl/page:gap-[63px] @5xl/page:py-0">
              {str(data.tagline) && (
                <span className="t-tag font-bold text-white @5xl/page:shrink-0">
                  {str(data.tagline)}
                </span>
              )}

              <div className="flex flex-wrap items-center gap-x-10 gap-y-3 @5xl/page:ml-auto">
                <nav className="flex items-center gap-6">
                  {topLinks.map((item, index) => (
                    <React.Fragment key={index}>
                      {navRow(item, `inline-flex items-center ${text}`)}
                    </React.Fragment>
                  ))}
                </nav>

                {(str(data.switchIndustrial) || str(data.switchResidential)) && (
                  <span
                    ref={holdSide}
                    className="relative inline-flex h-[46px] shrink-0 overflow-hidden rounded-full border border-black/40 bg-white"
                  >
                    <Knob
                      box={sideBox}
                      on={lit || took}
                      style={{ background: AMBER }}
                    />
                    <SiteLink
                      data-half
                      href={str(data.switchIndustrialHref)}
                      className="relative flex items-center px-5 text-base font-medium capitalize text-[#171813]"
                      onClick={() => {
                        setPressed({ half: 0, from: side });
                        crossing(str(data.switchIndustrialHref), window.location.pathname);
                      }}
                    >
                      {str(data.switchIndustrial) || "Industrial"}
                    </SiteLink>
                    <SiteLink
                      data-half
                      href={str(data.switchResidentialHref)}
                      className="relative flex items-center px-5 text-base font-medium capitalize text-[#171813]"
                      onClick={() => {
                        setPressed({ half: 1, from: side });
                        crossing(str(data.switchResidentialHref), window.location.pathname);
                      }}
                    >
                      {str(data.switchResidential) || "Residential"}
                    </SiteLink>
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-white/10 pb-3 @5xl/page:h-[71px] @5xl/page:flex-nowrap @5xl/page:pb-0">
              <nav className="flex flex-wrap items-center gap-x-6 gap-y-1">
                {menu.map((item, index) => (
                  <React.Fragment key={index}>
                    {navRow(
                      item,
                      `inline-flex items-center gap-[10px] ${text} ${itemOutline(
                        index,
                        activeItem,
                      )}`,
                    )}
                  </React.Fragment>
                ))}
              </nav>

              <SiteLink
                href={hrefOf(link(data.ctaAction))}
                className="inline-flex h-14 shrink-0 items-center gap-4 rounded-full bg-[#ffaf00] px-8 text-base font-medium capitalize text-[#121212]"
              >
                {str(data.ctaLabel)}
                <span aria-hidden>→</span>
              </SiteLink>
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


/**
 * One row of the drawer.
 *
 * A single link is a row and nothing more. An item that carries a list
 * folds one open underneath itself, indented and arrowed, the way the
 * drawing has it — rather than opening a second panel on top of the
 * first, which on a phone is a place you cannot get back from.
 */
function DrawerItem({
  item,
  startOpen,
  className,
}: {
  item: Record<string, unknown>;
  startOpen?: boolean;
  className?: string;
}) {
  const links = rows(item.links);
  const folds = str(item.kind) !== "link" && links.length > 0;
  const here = useHere();
  const standing = rowIsHere(item, here);
  /* A folder holding the page being read opens itself, so the row
     that is marked is not hidden behind a closed arrow. */
  const [open, setOpen] = React.useState(
    Boolean(folds && (startOpen || standing))
  );
  const label = str(item.label) || "Menu item";

  if (!folds) {
    return (
      <span
        style={standing ? hereMark : undefined}
        aria-current={standing ? "page" : undefined}
        className={`flex items-center justify-between border-b border-white/15 py-4 text-[18px] font-medium text-white ${className}`}
      >
        {label}
      </span>
    );
  }

  return (
    <div className={`border-b border-white/15 ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((was) => !was)}
        style={standing ? hereMark : undefined}
        className="flex w-full cursor-pointer items-center justify-between py-4 text-left text-[18px] font-medium text-white"
      >
        {label}
        <ChevronDown
          className={`h-5 w-5 shrink-0 transition-transform duration-300 motion-reduce:transition-none ${
            open ? "-rotate-180" : ""
          }`}
          aria-hidden
        />
      </button>

      <Collapse open={open}>
        <div className="flex flex-col pb-2">
          {links.map((entry, index) => {
            const on = onThisPage(entry.href, here);
            return (
              <span
                key={index}
                style={on ? hereMark : undefined}
                aria-current={on ? "page" : undefined}
                className={`flex items-center justify-between py-3 pl-4 text-[18px] ${
                  on ? "font-medium" : "text-white/70"
                }`}
              >
                {str(entry.label) || "Link"}
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
              </span>
            );
          })}
        </div>
      </Collapse>
    </div>
  );
}

/**
 * A row of the header's navigation.
 *
 * A plain row is a link. A row with pages under it is a link too — to
 * the first of them, so the row is never a dead end — and holds the
 * rest in a panel that opens on hover or on keyboard focus.
 */
function NavRow({
  item,
  className,
  chevron,
}: {
  item: Record<string, unknown>;
  className: string;
  chevron: React.ReactNode;
}) {
  const label = str(item.label) || "Menu item";
  const under = rows(item.links);
  const href = str(item.href) || str(under[0]?.href);
  const here = useHere();
  const standing = rowIsHere(item, here);

  if (under.length === 0) {
    return (
      <SiteLink
        href={href}
        className={className}
        style={standing ? hereMark : undefined}
        aria-current={standing ? "page" : undefined}
      >
        {label}
      </SiteLink>
    );
  }

  return (
    <span className="group relative inline-flex">
      <SiteLink
        href={href}
        className={className}
        style={standing ? hereMark : undefined}
        aria-current={standing ? "page" : undefined}
      >
        {label}
        {chevron}
      </SiteLink>

      <span
        className="invisible absolute left-0 top-full z-50 min-w-[232px] translate-y-1 flex-col border border-black/10 bg-white py-2 opacity-0 shadow-[0_18px_40px_rgba(15,17,21,0.18)] transition-[opacity,transform] duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 motion-reduce:transition-none"
      >
        {under.map((row, index) => {
          const on = onThisPage(row.href, here);
          return (
            <SiteLink
              key={index}
              href={str(row.href)}
              style={on ? hereMark : undefined}
              aria-current={on ? "page" : undefined}
              className={`block whitespace-nowrap px-5 py-2.5 text-[15px] hover:bg-[#f5f3ee] ${
                on ? "bg-[#f5f3ee] font-semibold" : "text-[#171813]"
              }`}
            >
              {str(row.label) || "Page"}
            </SiteLink>
          );
        })}
      </span>
    </span>
  );
}

function OneRowHeader({ data, activeItem = null }: SectionProps) {
  const logo = ref(data.logo);
  const logoLight = ref(data.logoLight) ?? logo;
  const menu = rows(data.menu);
  const topLinks = rows(data.topLinks);
  const scrolled = useScrolled();
  const [open, setOpen] = React.useState(false);

  /* Escape closes it, and so does the page growing wide enough to hold
     the row again — otherwise a drawer opened on a phone is still open,
     and still covering things, when the window is pulled out. */
  React.useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 1280) setOpen(false);
    };

    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    const held = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.body.style.overflow = held;
    };
  }, [open]);

  /*
   * The two groups the drawing keeps apart. On a page that opens with a
   * photograph they share one row written over it; on a page that opens
   * with content the header is a white band of two rows, the small
   * links above and the navigation proper below, and then they are the
   * two rows. Which of the two a page gets is decided by the shell —
   * .nb-header-over against .nb-header-stick — so both are written here
   * and the stylesheet shows the pair that belongs.
   */
  const menuLinks = menu.map((item, index) => (
    <NavRow
      key={index}
      item={item}
      className={`inline-flex items-center gap-0.5 whitespace-nowrap text-[15px] font-medium capitalize text-[var(--nb-head-ink)] transition-opacity hover:opacity-70 @7xl/page:text-base ${itemOutline(
        index,
        activeItem,
      )}`}
      chevron={
        <ChevronDown
          className="h-4 w-4 opacity-70 @7xl/page:h-[18px] @7xl/page:w-[18px]"
          aria-hidden
        />
      }
    />
  ));

  const smallLinks = topLinks.map((item, index) => (
    <NavRow
      key={`top-${index}`}
      item={item}
      className="nb-head-small inline-flex items-center gap-0.5 whitespace-nowrap text-[13px] font-medium text-[var(--nb-head-ink)] opacity-60 transition-opacity hover:opacity-100"
      chevron={<ChevronDown className="h-4 w-4 opacity-70" aria-hidden />}
    />
  ));

  /*
   * The row written over a photograph. The drawing gives it the
   * company's own links and nothing else — the navigation proper is
   * the second row's, and a page with no second row keeps it in the
   * drawer, which is where that drawing puts it too.
   */
  const links = smallLinks;

  /*
   * The side switch. Both halves are filled, because this is not a
   * toggle with an off state — it says which of two businesses you
   * are looking at, and the other one is still a real place to go.
   */
  /*
   * Amber marks the half you are reading, not a fixed one. A switch
   * that looks the same on both sides is a switch that looks broken:
   * you press Residential, the page changes under you, and the thing
   * you pressed still says you are somewhere else. Industrial where
   * the header does not say, which is what it was before.
   */
  /*
   * Which half the page belongs to, and "main" for the universal home
   * page, which belongs to neither. Lighting Industrial there said
   * the reader was already on that side, so the link that takes them
   * to it looked like the place they were standing.
   */
  const onSide = str(data.side);
  const onResidential = onSide === "residential";
  const lit = onResidential || onSide === "industrial";
  const switchHalf =
    "relative flex items-center px-[15px] text-[13px] font-medium capitalize @7xl/page:px-5 @7xl/page:text-base";

  /*
   * Amber is one block that slides, not a fill that is put out on one
   * half and lit on the other. Both halves are links, so the slide
   * happens while the next page is on its way: press Residential and
   * the mark is already travelling before the page under it changes.
   */
  const side = onResidential ? 1 : 0;
  /* The half just pressed wins until the page it asks for arrives.
     Both halves are links to separate pages, so the header is built
     again on the other side rather than carried across — left to
     itself the mark could only appear already moved. Sent on its way
     at the press, it travels over the page that is still on screen,
     which is the moment the reader is actually looking at it.

     The press remembers which side it was made from, so once that
     side has changed the note is stale and the header simply tells
     the truth again. */
  const [pressed, setPressed] = React.useState<{
    half: number;
    from: number;
  } | null>(null);
  const press = (half: number) => setPressed({ half, from: side });
  const took = Boolean(pressed && pressed.from === side);
  const marked = took && pressed ? pressed.half : side;
  const { hold: holdSide, box: sideBox } = useKnob(marked);

  const sideSwitch = (str(data.switchIndustrial) ||
    str(data.switchResidential)) && (
    <span
      ref={holdSide}
      className="nb-head-switch relative inline-flex h-9 shrink-0 overflow-hidden rounded-full border border-[var(--nb-head-line)] bg-[var(--nb-head-chip)] @7xl/page:h-[44px]"
    >
      <Knob box={sideBox} on={lit || took} style={{ background: AMBER }} />

      <SiteLink
        data-half
        href={str(data.switchIndustrialHref)}
        className={switchHalf}
        style={{ color: "#171813" }}
        onClick={() => {
          press(0);
          crossing(str(data.switchIndustrialHref), window.location.pathname);
        }}
      >
        {str(data.switchIndustrial) || "Industrial"}
      </SiteLink>
      <SiteLink
        data-half
        href={str(data.switchResidentialHref)}
        className={switchHalf}
        style={{ color: "#171813" }}
        onClick={() => {
          press(1);
          crossing(str(data.switchResidentialHref), window.location.pathname);
        }}
      >
        {str(data.switchResidential) || "Residential"}
      </SiteLink>
    </span>
  );

  return (
    /* The ground is in the stylesheet rather than here, because a
       header laid over the opening photograph has none until the
       photograph has gone by: see .nb-header. */
    <header
      /* The drawer waits off the right-hand edge, and an edge that is
         only visible is an edge the page can be scrolled past. Clipped on
         one axis leaves the other alone, so the logo plate still hangs
         below the band. */
      className="nb-header relative z-50 overflow-x-clip"
      data-scrolled={scrolled || open ? "true" : "false"}
      /* Two rows only where there is something to put in the first
         one. A header with no company links of its own keeps the
         single row it has always had, rather than standing an empty
         band above itself. */
      data-rows={topLinks.length > 0 ? "two" : "one"}
    >
      {/*
        Twelve between the parts on the phone, twenty-eight once there
        is room. At twenty-eight the mark, the switch and the menu need
        377 of a 375-wide screen, so the menu was pushed two pixels off
        the edge and its bars landed seven inside where they belong.
        The switch is pushed right by its own auto margin, so the
        smaller figure is only ever the distance between the switch and
        the menu; everywhere wider nothing moves at all.
      */}
      <div className="nb-head-r1 flex h-[51px] items-center gap-x-3 px-4 nb-measure @2xl/page:gap-x-7 @2xl/page:px-10 @7xl/page:h-[70px] @7xl/page:gap-x-7">
        {/*
         * The logo carries its own white banner, so it sits straight on
         * the dark header. Only the typed fallback needs a box drawn
         * for it, and that box is a stand-in rather than the brand.
         */}
        {logo?.url ? (
          /*
           * Taller than the row and allowed to hang below it, which is
           * how the design has it: the banner reads as a plate fixed to
           * the header rather than as a picture sitting inside it. Only
           * where the row is one row — hanging into a wrapped second one
           * it lands on the tagline.
           */
          <>
            <SiteLink
              href="/"
              aria-label="Nickel Bros home"
              className="nb-head-plate relative z-10 h-[51px] shrink-0 self-start @7xl/page:-mb-5 @7xl/page:h-[72px]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={fileUrl(logo.url)}
                alt="Nickel Bros"
                className="h-full w-auto"
              />
            </SiteLink>
            <SiteLink
              href="/"
              aria-label="Nickel Bros home"
              className="nb-head-plate-light hidden"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={fileUrl(logoLight?.url ?? logo.url)}
                alt="Nickel Bros"
                className="block h-auto w-full"
              />
            </SiteLink>
          </>
        ) : (
          <span className="flex h-[51px] shrink-0 items-center bg-white px-3 text-[13px] font-extrabold leading-[1.1] tracking-tight text-slate-900">
            NICKEL
            <br />
            BROS
          </span>
        )}

        {/* The drawing sets this at the tagline's own size and in full
            white — it is the line that says what the company does, not a
            caption under the mark. It is also 358 wide, so on a narrow
            page it is the first thing to go. */}
        {str(data.tagline) && (
          <span className="hidden t-tag font-bold text-[var(--nb-head-ink)] @3xl/page:block">
            {str(data.tagline)}
          </span>
        )}

        <nav className="nb-head-mixed ml-auto hidden flex-wrap items-center gap-x-6 gap-y-1 @7xl/page:flex">
          {links}
        </nav>

        {/* The same links again, alone, for the band that has a second
            row to put the navigation in. One of the two navs is shown
            and the other is not; see .nb-head-mixed. */}
        <nav className="nb-head-top ml-auto hidden items-center gap-x-8">
          {smallLinks}
        </nav>

        {/* In the row at every width. The drawing keeps it there on a
            phone too, and it is the one control that says which half of
            the business you are reading — not a menu item. */}
        <span className="ml-auto inline-flex @7xl/page:ml-0">{sideSwitch}</span>

        {/* No button in this row. The drawings put it at the right of
            the navigation row, never beside the side switch, and a
            header with only this row carries none at all. */}

        {/* The way in, on a page too narrow for the row. Three rules
            rather than an icon from a set: at this size it is three
            rules either way, and one less thing to load. */}
        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={(e) => {
            e.stopPropagation();
            setOpen((was) => !was);
          }}
          /* The bars are 18 wide in a 40 box, so 11 of padding sits on
             each side of them. Pulling the box out by exactly that much
             puts the bars themselves on the line the logo and every
             section below start from; the tap target keeps its full 40
             and simply reaches into the margin, where nothing else is. */
          className="-mr-[11px] inline-flex h-10 w-10 shrink-0 cursor-pointer flex-col items-center justify-center gap-[5px] @7xl/page:hidden"
        >
          <span
            className={`block h-[1.5px] w-[18px] bg-[var(--nb-head-ink)] transition-transform duration-300 ${
              open ? "translate-y-[6.5px] rotate-45" : ""
            }`}
          />
          <span
            className={`block h-[1.5px] w-[18px] bg-[var(--nb-head-ink)] transition-opacity duration-200 ${
              open ? "opacity-0" : ""
            }`}
          />
          <span
            className={`block h-[1.5px] w-[18px] bg-[var(--nb-head-ink)] transition-transform duration-300 ${
              open ? "-translate-y-[6.5px] -rotate-45" : ""
            }`}
          />
        </button>
      </div>

      {/* The navigation row. Hidden until the stylesheet asks for it,
          which it does on a page whose header is a band of its own
          rather than writing over a photograph. */}
      <div className="nb-head-row2 hidden h-[87px] items-center border-t border-[var(--nb-head-line)] px-4 nb-measure @2xl/page:px-10">
        <nav className="flex items-center gap-x-7">{menuLinks}</nav>
        {/* The plate the drawings put at the right of the second row:
            the same pill the Residential header carries, so the two
            halves of the business ask their question the same way. */}
        {str(data.ctaLabel) && (
          <SiteLink
            href={hrefOf(link(data.ctaAction))}
            className="ml-auto inline-flex h-14 shrink-0 items-center gap-4 rounded-full bg-[#ffaf00] px-8 text-base font-medium capitalize text-[#121212] transition-opacity hover:opacity-85"
          >
            {str(data.ctaLabel)}
            <span aria-hidden>→</span>
          </SiteLink>
        )}
      </div>

      <div
        /* Off to the right and out of the way until it is asked for.
           `visibility` as well as the shift, so nothing in it can be
           tabbed into while it is closed. It takes the whole width, so
           there is no page left showing beside it and nothing for a
           dimming sheet to do. */
        className={`absolute right-0 top-full flex h-[calc(100svh-100%)] w-full flex-col overflow-y-auto border-t border-white/15 px-4 pt-9 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none @7xl/page:hidden ${
          open ? "translate-x-0" : "invisible translate-x-full"
        }`}
        style={{ background: INK }}
      >
        {/* The line the row has no space for. In the drawer it opens the
            menu rather than captions the mark. */}
        {str(data.tagline) && (
          <span className="block text-[13px] font-bold uppercase tracking-[0.06em] text-white">
            {str(data.tagline)}
          </span>
        )}

        {/* The drawing puts the company's own rows first — who we are,
            what is new, how to reach us — and the work below them. They
            are drawn the same way as the rest, so About Us opens on the
            pages under it rather than being a word that does nothing. */}
        <nav className="mt-5 flex flex-col">
          {topLinks.map((item, index) => (
            <DrawerItem
              key={`top-${index}`}
              item={item}
              startOpen={index === 0}
            />
          ))}

          {menu.map((item, index) => (
            <DrawerItem
              key={index}
              item={item}
              className={itemOutline(index, activeItem)}
            />
          ))}
        </nav>
      </div>
    </header>
  );
}

/**
 * How wide the element itself is, rather than the window.
 *
 * The page is a container query, so the window is the wrong thing to ask:
 * inside the editor the preview is narrower than the screen, and a layout
 * that read `innerWidth` would lay itself out for a phone that is not
 * there — or worse, for a desktop in a column 390 wide.
 */
function useNarrow<T extends HTMLElement>(
  ref: React.RefObject<T | null>,
  below: number,
): boolean {
  const [narrow, setNarrow] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const read = () => setNarrow(el.clientWidth < below);
    read();

    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, below]);

  return narrow;
}

/**
 * One column of footer links, folded away on a phone.
 *
 * Four columns of seven links is a screen and a half of scrolling before
 * the addresses, which are the part somebody on a phone came for. The
 * drawing folds them, so the whole foot stays in reach.
 */
function FooterGroup({
  column,
  className,
}: {
  column: Record<string, unknown>;
  className: string;
}) {
  const links = rows(column.links);
  const [open, setOpen] = React.useState(false);

  return (
    <div className={`border-b border-white/15 ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((was) => !was)}
        className="flex w-full cursor-pointer items-center justify-between gap-2 py-4 text-left"
      >
        <span
          className="text-sm font-bold uppercase leading-5 tracking-[2.6px]"
          style={{ color: AMBER }}
        >
          {str(column.title) || "Column"}
        </span>
        <ChevronDown
          className={`h-6 w-6 shrink-0 text-white transition-transform duration-300 motion-reduce:transition-none ${
            open ? "-rotate-180" : ""
          }`}
          aria-hidden
        />
      </button>

      <Collapse open={open}>
        <ul className="space-y-1 pb-4">
          {links.map((entry, index) => (
            <li
              key={index}
              className="text-sm leading-5 text-white/70"
            >
              <SiteLink href={str(entry.href)} className="hover:text-white">
                {str(entry.label) || "Link"}
              </SiteLink>
            </li>
          ))}
        </ul>
      </Collapse>
    </div>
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
  const root = React.useRef<HTMLElement | null>(null);
  const narrow = useNarrow(root, 672);

  /* The number is read aloud and the digits are there to be dialled, so
     the drawing says the spelt-out one louder and leaves the digits
     behind it. */
  const phone = str(data.phone);
  const bracket = phone.indexOf(" (");

  const officeList = offices.length > 0 && (
    <div>
      <span
        className={`block font-bold uppercase ${
          narrow
            ? "text-sm leading-5 tracking-[2.6px]"
            : "text-[13px] tracking-[0.18em]"
        }`}
        style={{ color: AMBER }}
      >
        Office Locations
      </span>
      <ul className={`mt-5 ${narrow ? "space-y-5" : "space-y-6"}`}>
        {offices.map((office, index) => (
          <li
            key={index}
            className={narrow ? "text-sm leading-5" : "text-[15px] leading-[22px]"}
          >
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
  );

  /* The phone's footer is its own drawing: brand, contact, three folded
     groups, the offices left open, and the legal line over the socials
     in two rows of two. */
  if (narrow) {
    const legalType =
      "text-xs font-bold uppercase leading-[18px] tracking-[2.25px] text-white/50";
    return (
      <footer
        ref={root}
        className="flex flex-col gap-8 px-4 pb-6 pt-10"
        style={{ background: "#171813" }}
      >
        <div className="flex flex-col gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/seed/residential/shared/footer-wordmark.svg"
            alt="Nickel Bros"
            className="h-[17.659px] w-[190.96px]"
          />
          <p className="text-sm leading-5 text-white/50">{str(data.tagline)}</p>
        </div>

        <div className="flex flex-col">
          <span className="flex min-h-11 items-center text-lg font-bold leading-[26px] text-white">
            {bracket > 0 ? (
              <>
                {phone.slice(0, bracket)}
                <span className="whitespace-pre text-white/50">
                  {phone.slice(bracket)}
                </span>
              </>
            ) : (
              phone
            )}
          </span>
          <span
            className="flex min-h-11 items-center text-sm leading-5"
            style={{ color: AMBER }}
          >
            {str(data.email)}
          </span>
        </div>

        <div className="border-t border-white/15">
          {columns.map((column, index) => (
            <FooterGroup
              key={index}
              column={column}
              className={itemOutline(index, activeItem)}
            />
          ))}
        </div>

        {officeList}

        <div className="flex flex-col gap-3 border-t border-white/15 pt-6">
          <p className={legalType}>{str(data.legal)}</p>
          <p className="grid grid-cols-2 gap-x-2">
            {social.map((item, index) => (
              <span key={index} className={`py-[13px] ${legalType}`}>
                {str(item.network) || "Network"}
              </span>
            ))}
          </p>
        </div>
      </footer>
    );
  }

  return (
    <footer
      ref={root}
      className="px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-14"
      style={{ background: "#0a0c0f" }}
    >
      <div className="flex flex-wrap items-start justify-between gap-10 border-b border-white/10 pb-10 @2xl/page:gap-6 @2xl/page:pb-8">
        <div>
          <span className="block font-site text-2xl font-semibold tracking-tight text-white">
            NICKEL BROS
          </span>
          <p className="mt-2 max-w-[46ch] text-sm leading-[22px] text-white/55 @2xl/page:t-body">
            {str(data.tagline)}
          </p>
        </div>

        <div className="@2xl/page:text-right">
          <span className="block text-lg font-semibold text-white">
            {bracket > 0 ? (
              <>
                {phone.slice(0, bracket)}
                <span className="text-white/45">{phone.slice(bracket)}</span>
              </>
            ) : (
              phone
            )}
          </span>
          <span className="mt-3 block text-sm" style={{ color: AMBER }}>
            {str(data.email)}
          </span>
        </div>
      </div>

      {narrow ? (
        /* Folded, and the addresses left standing open under them. */
        <div className="mt-2">
          {columns.map((column, index) => (
            <FooterGroup
              key={index}
              column={column}
              className={itemOutline(index, activeItem)}
            />
          ))}
          <div className="pt-8">{officeList}</div>
        </div>
      ) : (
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
                    <SiteLink href={str(entry.href)} className="hover:text-white">
                      {str(entry.label) || "Link"}
                    </SiteLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {officeList}
        </div>
      )}

      <div className="mt-12 border-t border-white/10 pt-7 @2xl/page:flex @2xl/page:flex-wrap @2xl/page:items-center @2xl/page:justify-between @2xl/page:gap-4">
        <p className="text-[13px] uppercase tracking-[0.12em] text-white/45">
          {str(data.legal)}
        </p>
        {/* Two abreast on a phone, which keeps the four of them to two
            rows rather than a ragged wrap. */}
        <p className="mt-8 grid grid-cols-2 gap-y-7 @2xl/page:mt-0 @2xl/page:flex @2xl/page:flex-wrap @2xl/page:items-center @2xl/page:gap-x-7 @2xl/page:gap-y-2">
          {social.map((item, index) => (
            <span
              key={index}
              className="text-[13px] uppercase tracking-[0.12em] text-white/70"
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
      className="grid gap-6 px-4 py-12 @2xl/page:grid-cols-2 @2xl/page:gap-12 nb-measure @2xl/page:px-10 @2xl/page:py-16"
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

  /* The Partnerships drawing runs four of these as full bands of the
     page, turn and turn about between the charcoal and the amber, each
     a fixed height with its words centred in it. Nothing of the block
     it is drawn from survives but the shape: photograph on one side,
     heading, a sentence and a set of points on the other. */
  if (str(data.variant) === "band") {
    const amber = str(data.tone) === "amber";
    const height =
      typeof data.bandHeight === "number" && data.bandHeight > 0
        ? data.bandHeight
        : 500;
    const bullets = rows(data.bullets);

    return (
      <section
        className="nb-measure-split grid @2xl/page:grid-cols-2"
        style={
          {
            background: amber ? "#ffaf00" : "#171813",
            "--nb-audience-ar": `720 / ${height}`,
          } as React.CSSProperties
        }
      >
        <Photo
          image={ref(data.image)}
          minHeight="min-h-[260px]"
          /* Second on a phone, whichever side the drawing gives it
             once there is room for two columns. Every one of these
             bands is drawn with the words first and the photograph
             under them. */
          className={`nb-audience-photo order-2 ${
            first ? "@2xl/page:order-1" : "@2xl/page:order-2"
          }`}
        />

        <div
          className={`order-1 flex flex-col justify-center gap-4 px-4 py-8 nb-measure @2xl/page:px-10 @7xl/page:gap-[25px] @7xl/page:px-[60px] @7xl/page:py-5 ${
            first ? "@2xl/page:order-2" : "@2xl/page:order-1"
          } ${amber ? "" : "border-white/[0.08] @2xl/page:border-b @2xl/page:border-l @2xl/page:border-r"}`}
        >
          <Display
            className={`capitalize font-medium text-[30px] leading-[34px] @2xl/page:text-[40px] @2xl/page:leading-[46px] @7xl/page:text-[48px] @7xl/page:leading-[55px] ${
              amber ? "text-black" : "text-white"
            }`}
          >
            {str(data.heading) || "Untitled heading"}
          </Display>

          <div className="flex flex-col gap-4">
            {str(data.body) && (
              /* The sentence under the heading is set in the body face
                 at the size the drawing gives it, not at the body size
                 this block uses elsewhere. */
              <div
                className={`font-body t-h3 font-medium tracking-[-0.7px] @7xl/page:tracking-[-1px] ${
                  amber ? "text-black" : "text-white"
                }`}
                dangerouslySetInnerHTML={{ __html: str(data.body) }}
              />
            )}

            {bullets.length > 0 && (
              <ul className="flex flex-col gap-3 @7xl/page:gap-4">
                {bullets.map((bullet, index) => (
                  <li
                    key={index}
                    /* The dot sits level with the first line of the
                       point on a phone and in the middle of it once
                       the band is two columns, which is how the two
                       drawings set it. */
                    className={`flex items-start gap-3 @7xl/page:items-center @7xl/page:gap-4 @7xl/page:py-2 ${itemOutline(
                      index,
                      activeItem,
                    )}`}
                  >
                    <span className="flex h-6 w-2 shrink-0 items-center justify-center @7xl/page:h-2">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ background: amber ? "#000000" : AMBER }}
                      />
                    </span>
                    <span
                      className={`min-w-0 flex-1 t-body @7xl/page:leading-[22px] ${
                        amber ? "text-black" : "text-white"
                      }`}
                    >
                      {str(bullet.text)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="nb-measure-split grid @2xl/page:grid-cols-2" style={{ background: INK }}>
      <Photo
        image={ref(data.image)}
        minHeight="min-h-[260px]"
        className={first ? "" : "@2xl/page:order-2"}
      />

      <div
        className={`flex flex-col justify-center gap-4 px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-14 ${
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
      className="px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-14"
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
      className="grid gap-6 px-4 py-12 @2xl/page:grid-cols-2 @2xl/page:gap-12 nb-measure @2xl/page:px-10 @2xl/page:py-16"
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
      className={`gap-6 px-4 py-10 @2xl/page:gap-12 nb-measure @2xl/page:px-10 @2xl/page:py-[50px] ${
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
            stacked ? "mt-5 t-h2 @2xl/page:mt-6" : "mt-3 t-h3 font-medium"
          }`}
        >
          {str(data.heading) || "Untitled heading"}
        </Display>
      </div>

      <div className={`space-y-6 ${stacked ? "mt-3" : ""}`}>
        {str(data.body) && (
          <div
            className={`max-w-[898px] t-lead [&_a]:text-[#ffaf00] ${muted}`}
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
        className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8 px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-16 @7xl/page:py-20"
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

  /* The Residential service pages' closing bar: the same yellow as their
     other panels, a 68px heading with a line under it, and one black
     button at the right, level with the foot of the text. */
  if (
    str(data.background) === "yellow" ||
    str(data.background) === "amber_large"
  ) {
    /* Moving Legacies draws the same bar in the nav amber, with the text in
       charcoal and a charcoal button. */
    const amber = str(data.background) === "amber_large";
    return (
      <section
        /* The button sits level with the foot of the words, which is
           where every drawing of this bar puts it — until one carries a
           sentence under the heading as well, and then the drawing
           centres it on the block instead. */
        className={`flex flex-col items-start gap-6 px-4 py-10 nb-measure @2xl/page:flex-row @2xl/page:flex-wrap @2xl/page:justify-between @2xl/page:gap-x-10 @2xl/page:gap-y-8 @2xl/page:px-10 @2xl/page:py-12 @7xl/page:py-[50px] ${
          str(data.subtext) ? "@2xl/page:items-center" : "@2xl/page:items-end"
        }`}
        style={{ background: amber ? AMBER : "#ffb81c" }}
      >
        {/* The whole line on the phone, so the button drops below it.
            Sharing the row with the button left the heading a column
            about one word wide, and a 36px heading broken into five
            lines is not a heading. */}
        <div
          className={`flex w-full min-w-0 flex-1 flex-col gap-4 @2xl/page:w-auto ${amber ? "" : "@2xl/page:gap-5"}`}
        >
          {/* The six residential bands that draw this shape carry no
              tag, so this line appears only where one has been
              written — the industrial portfolio, so far. */}
          {str(data.eyebrow) && (
            <span
              className={`t-tag font-bold ${amber ? "text-[#252723]" : "text-[#171813]"}`}
            >
              {str(data.eyebrow)}
            </span>
          )}
          <Display
            className={`t-h2 font-medium ${amber ? "text-[#252723]" : "text-[#171813]"}`}
          >
            {str(data.heading) || "Untitled heading"}
          </Display>
          {str(data.subtext) && (
            <p
              className={`max-w-[898px] t-body ${amber ? "text-[#252723]" : "text-black/60"}`}
            >
              {str(data.subtext)}
            </p>
          )}
        </div>
        <Pill
          label={str(data.buttonLabel)}
          action={{ mode: "page", href: str(data.buttonLink) }}
          tone="ink"
          padX={amber ? 6 : 8}
          gap={amber ? 5 : 4}
          className={amber ? "!bg-[#181818]" : "!bg-black"}
        />
      </section>
    );
  }

  /* The yellow band as a division's page draws it: a 68px heading, and a
     solid ink button beside a white one. Chosen by the second button's
     white style, which is the one thing only that drawing has. */
  if (str(data.secondButtonTone) === "white") {
    return (
      <section
        className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8 px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-16"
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
      className="flex flex-wrap items-center justify-between gap-6 px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-12"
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
    /* The Industrial page's reach: the same frame on charcoal, with the
       heading at statement size rather than page size, because the panel
       beside the map is where the claim is made. */
    const dark = str(data.tone) === "ink";

    return (
      <section
        className={`flex flex-col gap-8 px-4 nb-measure @2xl/page:px-10 @7xl/page:gap-[33px] ${
          dark ? "py-12 @7xl/page:py-[50px]" : "py-12 @7xl/page:py-[60px]"
        }`}
        style={{ background: dark ? "#252723" : "#f4f1e9" }}
      >
        <div className="flex flex-col gap-4">
          <span
            className="t-tag font-bold"
            style={{ color: dark ? AMBER : "#121212" }}
          >
            {str(data.eyebrow)}
          </span>
          <Display
            className={`font-medium ${
              dark ? "t-h3 text-[#f4f1e9]" : "t-h2 text-[#121212]"
            }`}
          >
            {str(data.heading) || "Untitled heading"}
          </Display>
        </div>

        <div
          className={`grid gap-6 ${
            dark
              ? "@5xl/page:grid-cols-[minmax(0,840fr)_minmax(0,521fr)] @5xl/page:gap-0"
              : "@5xl/page:grid-cols-[minmax(0,824fr)_minmax(0,536fr)] @7xl/page:gap-10"
          }`}
        >
          <div
            /*
             * The tile takes the map's shape rather than the map being
             * cut to the tile's.
             *
             * The drawing gives an empty 840 by 520 panel, so it says
             * what the space is but nothing about the picture that goes
             * in it — and the one that does has names written on it.
             * Held to 520 it lost the bottom of the map, Idaho with it;
             * fitted inside 520 it would sit between two grey margins.
             * Letting the panel follow the picture costs about fifty
             * pixels of page and keeps both the whole map and the marks
             * standing where they belong, since those are placed as a
             * share of the panel and the panel is now the picture.
             *
             * Only the height is the picture's. With none, the panel
             * keeps the drawing's.
             */
            className={`relative overflow-hidden ${
              map?.url ? "" : "h-[280px] @2xl/page:h-[400px] @7xl/page:h-[520px]"
            }`}
            style={{ background: dark ? "#d9dbd2" : "#dfe5ea" }}
          >
            {map?.url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={fileUrl(map.url)}
                alt={str(data.mapAlt) || map.alt || ""}
                className="block h-auto w-full"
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
            className={`flex flex-col gap-8 p-6 ${
              dark
                ? "justify-center @7xl/page:p-[60px]"
                : "justify-between @7xl/page:p-10"
            }`}
            style={{ background: AMBER }}
          >
            <div className={`flex flex-col ${dark ? "gap-3" : "gap-5"}`}>
              <p
                className={`font-medium ${
                  dark
                    ? "text-[32px] leading-[1.06] text-[#252723] @7xl/page:text-[56px] @7xl/page:leading-[59px]"
                    : "t-h3 text-[#1c1e1a]"
                }`}
              >
                {str(data.lead)}
              </p>
              {str(data.leadNote) && (
                <p className={`t-body ${dark ? "text-black" : "text-black/60"}`}>
                  {str(data.leadNote)}
                </p>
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
      <div className="flex flex-col justify-center gap-5 bg-[#e9edf1] px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-14">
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
 * Residential Listing, so the board fetches them itself rather than being
 * handed a list. The editor sees the same board the visitor does: the shape
 * of this page is the shape of its data, and a sketch of it would be a
 * sketch of the wrong thing.
 */
function ListingsSearch({ data }: SectionProps) {
  const filters = Array.isArray(data.filters)
    ? (data.filters as string[])
    : ["keyword", "region", "price", "bedrooms", "advanced"];

  return (
    <ListingsBoard
      filters={filters}
      sort={str(data.sort) || "newest"}
      perPage={Number(str(data.perPage)) || 10}
      showMap={data.showMap !== false}
      bands={rows(data.bands).map((band) => ({
        label: str(band.label),
        colour: str(band.colour),
        range: str(band.range),
      }))}
      showNew={data.showNew !== false}
      showPdf={data.showPdf !== false}
      showBulkPrint={data.showBulkPrint !== false}
      viewLabel={str(data.viewLabel) || "View"}
      listingPath={LISTING_PATH}
    />
  );
}

/** Where one home lives on the public site. */
const LISTING_PATH = "/homes";

/**
 * A listing's reference number, the one the sales team quotes. There is no
 * column for it, so it travels as a custom field on the listing; a listing
 * without one simply does not show the line, rather than showing a number
 * invented from its slug.
 */
const reference = (home: House) =>
  home.customFields?.find((field) => /^ref/i.test(field.label))?.value ?? "";

/**
 * The wall of homes under the board: the same listings, shown as
 * photographs. Three across at the measure, one across on a phone, and
 * divided by hairlines rather than gaps, so the row reads as one object.
 */
function FeaturedHomes({ data, activeItem = null }: SectionProps) {
  const which = str(data.which) || "featured";
  const count = Number(str(data.count)) || 3;
  const ground = str(data.background) || "bone";
  const dark = ground === "ink";
  const label = str(data.buttonLabel) || "VIEW HOME";

  /* The "New" badge is a fact about the clock, settled when the answer
     lands rather than while rendering. */
  const [homes, setHomes] = React.useState<{
    list: House[];
    fresh: Set<string>;
  }>({ list: [], fresh: new Set() });

  React.useEffect(() => {
    const controller = new AbortController();
    const query: Record<string, string | number> = {
      limit: count,
      sort: "-createdAt",
    };
    if (which === "featured") query.isFeatured = "true";

    api
      .list<House>("/houses", query, controller.signal)
      .then((answer) => {
        const list = answer.data ?? [];
        const since = Date.now() - 14 * 24 * 60 * 60 * 1000;
        setHomes({
          list,
          fresh: new Set(
            list
              .filter((home) => new Date(home.createdAt ?? 0).getTime() > since)
              .map((home) => home._id)
          ),
        });
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, [which, count]);

  const ink = dark ? "text-white" : "text-slate-900";
  const rule = dark ? "border-white/15" : "border-slate-200";

  return (
    <section
      data-nb="featured-homes"
      className="px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-[50px]"
      style={{ background: dark ? INK : lightGround(ground) }}
    >
      <span
        className={`block t-tag font-bold ${dark ? "text-white" : "text-slate-900"}`}
      >
        {str(data.eyebrow) || "FEATURED HOMES"}
      </span>
      <Display className={`mt-4 t-h2 font-medium ${ink}`}>
        {str(data.heading) || "Ready For Delivery To Your Land"}
      </Display>

      <div className={`mt-8 ${HOME_GRID} @2xl/page:mt-10`}>
        {homes.list.length === 0
          ? Array.from({ length: count }).map((_, index) => (
              <div
                key={index}
                className="animate-pulse border"
                style={{ background: "#ffffff", borderColor: "#92918c33" }}
              >
                <span className="block aspect-[442.667/400] bg-slate-200/60" />
                <span className="block h-[263px]" />
              </div>
            ))
          : homes.list.map((home, index) => (
              <div key={home._id} className={itemOutline(index, activeItem)}>
                <HomeCard
                  home={home}
                  href={`${LISTING_PATH}/${home.slug}`}
                  badge={
                    data.showNew !== false && homes.fresh.has(home._id)
                      ? "New"
                      : undefined
                  }
                  showRef={data.showRef !== false}
                  label={label}
                  /* The featured row stands its cards on white. */
                  ground="#ffffff"
                />
              </div>
            ))}
      </div>
    </section>
  );
}

/** The portfolio grid: one card per project, filtered by industry. */
/**
 * One project, as the portfolio draws it: a photograph with the words
 * sitting in a tinted box beneath, boxed on three sides so the picture
 * carries the top edge itself.
 */
function ProjectCard({
  project,
  showSolution,
  linkText,
}: {
  project: Project;
  showSolution: boolean;
  linkText: string;
}) {
  const photo = project.thumbnail?.url || project.heroImage?.url || "";
  const title = localText(project.title);

  /* Client, place and when, in that order, and nothing where one of
     them is missing — a line that starts with a separator reads as a
     mistake rather than as an absence. */
  const meta = [
    project.client,
    project.location,
    project.durationText || (project.year ? String(project.year) : ""),
  ]
    .filter(Boolean)
    .join(" | ");

  const solution = plainText(
    localText(project.solution) || localText(project.excerpt),
  );

  /* Every card has carried a Read More since the portfolio was
     built, and until now it went nowhere. The project page is where
     it goes, and the whole card carries the link, so the photograph
     and the title are as clickable as the words that say so. */
  return (
    <SiteLink
      href={project.slug ? "/industrial/portfolio/" + project.slug : ""}
      className="group flex flex-col"
    >
      {/* The photograph is a shade squarer on the phone — 358 by 240
          rather than 660 by 400 — because a card that narrow with the
          wide crop leaves the words looking stranded. */}
      <div className="relative aspect-[358/240] w-full shrink-0 bg-white/[0.06] @5xl/page:aspect-[660/400]">
        {photo && (
          <img
            src={photo}
            alt={project.thumbnail?.alt || title}
            className="absolute inset-0 h-full w-full object-cover"
            loading="lazy"
          />
        )}
      </div>

      <div className="flex flex-1 flex-col gap-4 border border-white/[0.06] bg-white/[0.05] px-4 pb-2 pt-4 @5xl/page:gap-5 @5xl/page:border-t-0 @5xl/page:px-4 @5xl/page:pb-6 @5xl/page:pt-6">
        <div className="flex flex-col gap-2">
          {meta && (
            <span className="block text-[12px] font-medium uppercase leading-[18px] tracking-[2.25px] text-white/50 @5xl/page:leading-normal @5xl/page:tracking-[3px]">
              {meta}
            </span>
          )}
          <h3 className="font-body text-[22px] font-bold leading-[28px] text-white @5xl/page:text-[28px] @5xl/page:font-semibold @5xl/page:leading-[31px]">
            {title}
          </h3>
        </div>

        <div className="flex flex-1 flex-col justify-between gap-4 @5xl/page:gap-6">
          {showSolution && solution && (
            <div className="flex flex-col gap-2 border-t border-white/10 pt-4">
              <span
                className="text-[12px] font-medium uppercase leading-[18px] tracking-[2.25px] @5xl/page:leading-normal @5xl/page:tracking-[3px]"
                style={{ color: AMBER }}
              >
                Solution
              </span>
              <p className="text-base leading-6 text-white/65 @5xl/page:text-[18px]">
                {solution}
              </p>
            </div>
          )}

          {linkText && (
            /* 44 tall on the phone, which is the drawing's own figure
               and the smallest thing a thumb reliably hits. */
            <span
              className="inline-flex min-h-[44px] items-center gap-2 text-[14px] font-bold uppercase leading-5 tracking-[2.6px] @5xl/page:min-h-0 @5xl/page:text-base @5xl/page:tracking-[3px]"
              style={{ color: "#ffb81c" }}
            >
              {linkText}
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </span>
          )}
        </div>
      </div>
    </SiteLink>
  );
}

function ProjectGrid({ data }: SectionProps) {
  /*
   * The page hands the list over already read. Only the editor, which
   * has no page behind it, goes and asks — and it has to, because the
   * portfolio changes while you are looking at the preview.
   */
  const served = Array.isArray(data.items) ? (data.items as Project[]) : null;
  const { projects: fetched } = useProjects(served === null);
  const all = served ?? fetched;

  const [sector, setSector] = React.useState("");

  const columns =
    str(data.layout) === "list"
      ? "grid-cols-1"
      : str(data.layout) === "three"
        ? "@3xl/page:grid-cols-2 @6xl/page:grid-cols-3"
        : "@3xl/page:grid-cols-2";

  const chosen = React.useMemo(() => {
    const which = str(data.which);
    let list =
      which === "picked"
        ? projectsByIds(all, data.projects)
        : which === "featured"
          ? all.filter((p) => p.isFeatured || p.isFlagship)
          : all.slice();

    const sort = str(data.sort);
    if (sort === "order") list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    else if (sort === "oldest") list.reverse();
    else if (sort === "az")
      list.sort((a, b) =>
        localText(a.title).localeCompare(localText(b.title)),
      );
    else if (sort === "weight")
      list.sort((a, b) => (b.weightTons ?? 0) - (a.weightTons ?? 0));

    if (sector) list = list.filter((p) => p.sector === sector);

    const perPage = str(data.perPage);
    const limit = perPage && perPage !== "all" ? Number(perPage) : 0;
    return limit > 0 ? list.slice(0, limit) : list;
  }, [all, data.which, data.projects, data.sort, data.perPage, sector]);

  /* The sectors the portfolio actually uses, in the order it uses them.
     A fixed list would go stale the first time somebody adds a project
     in an industry nobody thought of. */
  const sectors = React.useMemo(() => {
    const seen: string[] = [];
    all.forEach((p) => {
      const name = (p.sector ?? "").trim();
      if (name && !seen.includes(name)) seen.push(name);
    });
    return seen.sort((one, two) => one.localeCompare(two));
  }, [all]);

  const showFilter = data.showIndustry !== false && sectors.length > 1;

  return (
    <section
      className="flex flex-col gap-6 px-4 py-10 nb-measure @2xl/page:gap-10 @2xl/page:px-10 @2xl/page:py-[50px]"
      style={{ background: INK }}
    >
      {(str(data.eyebrow) || str(data.heading)) && (
        <div className="flex flex-col gap-4">
          {str(data.eyebrow) && <Eyebrow>{str(data.eyebrow)}</Eyebrow>}
          {str(data.heading) && (
            <Display className="t-h2 whitespace-pre-line font-medium capitalize text-white">
              {str(data.heading)}
            </Display>
          )}
        </div>
      )}

      {showFilter && (
        /* On the phone the label sits over a full-width control, which
           is the only way a sixteen-pixel label and a pill both fit
           and stay thumb-sized. From the tablet up they share a line
           at the right, as the wide drawing has them. */
        <div className="flex flex-col items-stretch gap-2 @2xl/page:flex-row @2xl/page:items-center @2xl/page:justify-end @2xl/page:gap-6">
          <span className="text-base leading-6 text-white @2xl/page:leading-[22px]">
            {str(data.filterLabel) || "FILTER BY SECTOR"}
          </span>

          <div className="relative">
            <select
              value={sector}
              onChange={(event) => setSector(event.target.value)}
              aria-label={str(data.filterLabel) || "Filter by sector"}
              className="h-12 w-full cursor-pointer appearance-none rounded-full border border-black/30 bg-white pl-5 pr-12 text-base font-medium capitalize text-[#171813] @2xl/page:w-[180px] @2xl/page:pl-6"
            >
              {data.showAll !== false && <option value="">All Projects</option>}
              {sectors.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#171813] @2xl/page:right-6" />
          </div>
        </div>
      )}

      {chosen.length === 0 ? (
        <p className="py-10 text-center text-base text-white/55">
          {str(data.emptyMessage) || "No projects in this industry yet."}
        </p>
      ) : (
        <div className={`grid gap-4 @2xl/page:gap-10 ${columns}`}>
          {chosen.map((project) => (
            <ProjectCard
              key={project._id}
              project={project}
              showSolution={data.showSolution !== false}
              linkText={str(data.linkText) || "Read More"}
            />
          ))}
        </div>
      )}

      {/* The drawings close the band with a run of other client names
          set against a label, rather than with another three cards. */}
      {str(data.note) && (
        <div className="flex flex-col gap-2 @3xl/page:flex-row @3xl/page:gap-10">
          <span className="shrink-0 font-site text-2xl font-medium text-white @3xl/page:leading-[48px]">
            {str(data.noteLabel) || "Also trusted with"}
          </span>
          <p className="t-body text-white/55 @3xl/page:leading-[48px]">
            {str(data.note)}
          </p>
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Form                                                                */
/* ------------------------------------------------------------------ */

/**
 * Which part of an enquiry a field answers.
 *
 * The inbox keeps a name, an email, a phone number and a company, and
 * everything else as the message. An admin builds the form out of
 * labels rather than out of those four, so the field says which it is
 * by its type where the type is specific enough, and by its label
 * where it is not. A field that matches none of them is not lost: it
 * goes into the message under its own label, which is also what
 * happens to a second field claiming a part already taken.
 */
const leadSlot = (field: Record<string, unknown>) => {
  const type = str(field.type);
  if (type === "email") return "email";
  if (type === "phone") return "phone";

  const label = str(field.label).toLowerCase();
  if (/compan|organi[sz]ation|business/.test(label)) return "company";
  if (/e-?mail/.test(label)) return "email";
  if (/phone|mobile|telephone/.test(label)) return "phone";
  if (/name/.test(label)) return "name";
  return "";
};

/** Which half of the business the enquiry came from. */
const divisionOf = (path: string) =>
  path.startsWith("/residential")
    ? "residential"
    : path.startsWith("/industrial")
      ? "industrial"
      : "both";

/**
 * The purchase offer form: a breadcrumb and heading over a white card of
 * ruled blocks. What each block asks is data, so the editor can add a
 * clause or a line; the answers go to the inbox as one lead.
 */
const OFFER_SEED = "/seed/residential/purchase-offer";

const OFFER_WIDTH: Record<string, string> = {
  half: "basis-full @2xl/page:basis-[calc(50%-12.5px)]",
  third: "basis-full @2xl/page:basis-[calc(33.333%-16.7px)]",
  full: "basis-full",
  wide: "min-w-0 basis-full @2xl/page:basis-[calc(100%-195px)]",
  narrow: "basis-full @2xl/page:w-[170px] @2xl/page:shrink-0 @2xl/page:basis-[170px]",
};

function OfferForm({ data }: SectionProps) {
  const inEditor = useInEditor();
  const crumbs = rows(data.crumbs);
  const blocks = rows(data.blocks);
  const logo = ref(data.logo);

  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [ticks, setTicks] = React.useState<Record<string, boolean>>({});
  const [sending, setSending] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState("");

  const send = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inEditor || sending) return;

    const slots: Record<string, string> = {};
    const lines: string[] = [];
    blocks.forEach((block, b) => {
      rows(block.fields).forEach((field, f) => {
        if (field.officeUse) return;
        const key = `${b}-${f}`;
        const label = str(field.label).replace(/\s+/g, " ").trim() || "Answer";
        if (str(field.type) === "checkbox") {
          if (ticks[key]) lines.push(`${label}: Yes`);
          return;
        }
        const value = (answers[key] ?? "").trim();
        const slot = str(field.sends);
        if (
          (slot === "name" || slot === "email" || slot === "phone") &&
          !slots[slot]
        ) {
          slots[slot] = value;
          return;
        }
        if (value) lines.push(`${label}: ${value}`);
      });
    });

    setSending(true);
    setError("");
    try {
      await api.post("/leads", {
        type: "house_inquiry",
        name: slots.name || "",
        email: slots.email || "",
        phone: slots.phone || "",
        message: ["Purchase offer", ...lines].join("\n"),
        division: "residential",
        pageUrl: window.location.href,
      });
      setSent(true);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "That did not send. Please try again, or email us directly."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      data-tone="cream"
      className="bg-[#f4f1e9] px-4 pb-10 pt-6 nb-measure @2xl/page:pt-8 @2xl/page:px-10 @7xl/page:pb-[50px] @7xl/page:pt-[42px]"
    >
      <div className="mx-auto flex max-w-[643px] flex-col items-center gap-2 text-center @2xl/page:gap-[13px]">
        {crumbs.length > 0 && (
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0 text-sm uppercase @2xl/page:gap-x-[14px] @2xl/page:gap-y-1 leading-[normal] tracking-[1px] text-[#6f6b62]"
          >
            {crumbs.map((crumb, index) => {
              const last = index === crumbs.length - 1;
              const href = hrefOf(link(crumb.action));
              return (
                <React.Fragment key={index}>
                  {index > 0 && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={`${OFFER_SEED}/chevron.svg`} alt="" className="h-[7px] w-[5px]" />
                  )}
                  {href && !last ? (
                    <Link href={href} className="flex min-h-11 items-center leading-5 hover:text-black @2xl/page:min-h-0 @2xl/page:leading-[normal]">
                      {str(crumb.label)}
                    </Link>
                  ) : (
                    <span className={`flex min-h-11 items-center leading-5 @2xl/page:min-h-0 @2xl/page:leading-[normal] ${last ? "text-xs font-semibold text-[#171813] @2xl/page:text-sm @2xl/page:font-bold @2xl/page:text-[#ffaf00]" : ""}`}>
                      {str(crumb.label)}
                    </span>
                  )}
                </React.Fragment>
              );
            })}
          </nav>
        )}
        <Display className="t-h2 font-medium text-black @max-2xl/page:text-[38px]! @max-2xl/page:leading-[38px]!">
          {str(data.heading) || "Untitled heading"}
        </Display>
      </div>

      <form
        onSubmit={send}
        className={`mx-auto mt-6 flex max-w-[1000px] flex-col gap-6 bg-white px-4 py-6 @2xl/page:mt-10 @2xl/page:gap-8 @2xl/page:p-8 ${
          inEditor ? "[&_input]:pointer-events-none" : ""
        }`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#f3f4f6] pb-6">
          {logo?.url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={fileUrl(logo.url)}
              alt={logo.alt ?? ""}
              className="h-[54px] w-[103px] object-contain"
            />
          ) : (
            <span />
          )}
          {str(data.printLabel) && (
            <button
              type="button"
              onClick={() => !inEditor && window.print()}
              className="flex h-[52px] items-center gap-3 rounded-full bg-[#ffb81c] px-4 text-base text-black print:hidden @2xl/page:h-14 @2xl/page:gap-2 @2xl/page:px-6"
            >
              {str(data.printLabel)}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${OFFER_SEED}/printer.svg`} alt="" className="h-[18px] w-[18px] @2xl/page:h-6 @2xl/page:w-6" />
            </button>
          )}
        </div>

        {str(data.title) && (
          <p className="text-xl leading-7 tracking-[0.02em] text-black @2xl/page:text-2xl @2xl/page:leading-normal">{str(data.title)}</p>
        )}

        <div className="flex flex-col gap-6 @2xl/page:gap-10">
          {blocks.map((block, b) => {
            if (str(block.kind) === "notice") {
              return (
                <div
                  key={b}
                  className="rounded-lg bg-[#f9fafb] p-4 text-sm leading-5 tracking-[0.02em] text-black @2xl/page:text-xs @2xl/page:leading-normal [&_p]:mb-4 [&_p:last-child]:mb-0"
                  dangerouslySetInnerHTML={{ __html: str(block.notice) }}
                />
              );
            }
            const fields = rows(block.fields);
            const rules = str(block.rules);
            const divided = Boolean(block.divided);
            return (
              <div
                key={b}
                className={`flex flex-col gap-4 ${
                  b > 0 ? "border-t border-black/10 pt-6 @2xl/page:border-0 @2xl/page:pt-0" : ""
                } ${
                  rules === "both"
                    ? "border-y border-black/10 py-[19px]"
                    : rules === "bottom"
                      ? "border-b border-black/10 pb-[19px]"
                      : ""
                }`}
              >
                {(str(block.heading) || str(block.subheading)) && (
                  <div className="flex flex-col gap-2 tracking-[0.02em] text-black">
                    {str(block.heading) && (
                      <p className="text-base">{str(block.heading)}</p>
                    )}
                    {str(block.subheading) && (
                      <p className="text-xs">{str(block.subheading)}</p>
                    )}
                  </div>
                )}
                <div
                  className={`relative flex flex-wrap items-start gap-y-4 ${
                    divided ? "gap-x-8" : "gap-x-[25px]"
                  }`}
                >
                  {divided && (
                    <span className="absolute inset-y-0 left-1/2 hidden w-px bg-black/10 @2xl/page:block" />
                  )}
                  {fields.map((field, f) => {
                    const key = `${b}-${f}`;
                    const type = str(field.type) || "text";
                    const width = divided && str(field.width) === "half"
                      ? "basis-full @2xl/page:basis-[calc(50%-16px)]"
                      : (OFFER_WIDTH[str(field.width)] ?? OFFER_WIDTH.half);
                    /* Numbering counts the lines, not the narrow Removed boxes beside them. */
                    const number = fields.slice(0, f + 1).filter((x) => str(x.width) === "wide").length;
                    const label = `${block.numbered && str(field.width) === "wide" ? `${number}. ` : ""}${str(field.label)}`;
                    const small = str(field.note);

                    if (type === "checkbox") {
                      return (
                        <label
                          key={f}
                          className="flex min-h-11 w-full items-center justify-between gap-3 text-sm font-semibold leading-5 text-black @2xl/page:min-h-0 @2xl/page:w-auto @2xl/page:items-end @2xl/page:justify-start @2xl/page:gap-1.5 @2xl/page:text-xs @2xl/page:leading-[normal]"
                        >
                          {label}
                          <input
                            type="checkbox"
                            checked={Boolean(ticks[key])}
                            onChange={(e) =>
                              setTicks((all) => ({ ...all, [key]: e.target.checked }))
                            }
                            className="h-5 w-5 shrink-0 rounded-[3px] border border-[#12121299] @2xl/page:mb-[3px] @2xl/page:h-3 @2xl/page:w-3 @2xl/page:border-[#d1d5db]"
                          />
                        </label>
                      );
                    }

                    const office = Boolean(field.officeUse);
                    return (
                      <div
                        key={f}
                        className={`flex flex-col gap-2 @7xl/page:h-[67px] ${width}`}
                      >
                        <span className="text-sm font-semibold leading-5 text-black @2xl/page:text-xs @2xl/page:leading-normal">
                          {label}
                          {small && (
                            <span className="ml-1 @2xl/page:text-[8px]">{small}</span>
                          )}
                          {Boolean(field.required) && (
                            <span className="ml-0.5 text-[#c0392b]" aria-hidden>
                              *
                            </span>
                          )}
                        </span>
                        <span
                          className={`flex h-[50px] items-center gap-2 bg-white p-[14px] @2xl/page:h-12 ${
                            field.boxed
                              ? "rounded-xl border border-[#f3f4f6]"
                              : "border-b border-[#b2b4b3] @2xl/page:border-[#f3f4f6]"
                          } ${office ? "bg-[#f9fafb]" : ""}`}
                        >
                          <input
                            type={
                              type === "email" ? "email" : type === "phone" ? "tel" : "text"
                            }
                            value={answers[key] ?? ""}
                            onChange={(e) =>
                              setAnswers((all) => ({ ...all, [key]: e.target.value }))
                            }
                            required={Boolean(field.required) && !office}
                            disabled={office}
                            placeholder={
                              str(field.placeholder) ||
                              (type === "date" ? "DD/MM/YY" : "Enter")
                            }
                            aria-label={str(field.label)}
                            className="w-full min-w-0 flex-1 bg-transparent text-base text-black outline-none placeholder:text-black/65 @2xl/page:text-xs @2xl/page:placeholder:text-[#b2ada7]"
                          />
                          {type === "date" && (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={`${OFFER_SEED}/calendar.svg`}
                              alt=""
                              className="h-5 w-5 shrink-0"
                            />
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
                {str(block.footnote) && (
                  <p className="text-xs tracking-[0.02em] text-black">
                    {str(block.footnote)}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {sent ? (
          <p className="rounded-lg bg-[#f9fafb] p-4 text-sm text-black" role="status">
            {str(data.successMessage) ||
              "Thank you. Your offer has been sent, and we will be in touch."}
          </p>
        ) : (
          <div className="flex flex-wrap items-center justify-end gap-4 print:hidden">
            {error && (
              <p className="mr-auto text-sm text-[#c0392b]" role="alert">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={sending}
              className="h-14 rounded-full bg-[#171813] px-8 text-base font-medium text-white disabled:opacity-60"
            >
              {sending ? "Sending…" : str(data.submitLabel) || "Submit Offer"}
            </button>
          </div>
        )}
      </form>
    </section>
  );
}

function ContactForm({ data, activeItem = null }: SectionProps) {
  /* In the editor the form is a drawing of a form: the fields are
     there to be pointed at and have their labels changed, not filled
     in, and a click on one has to reach the canvas behind it. */
  const inEditor = useInEditor();
  const fields = rows(data.formFields);
  const dark = str(data.background) === "ink";
  /* The enquiry panel on the Industrial page: the whole band in yellow,
     the heading at page size beside it, and the fields drawn as ruled
     lines rather than boxes. */
  const yellow = str(data.background) === "amber";
  /* The same ruled drawing on the cream ground the Residential pages use:
     a narrower text column, the fields as lines, the button at the right. */
  const cream = str(data.background) === "cream";
  const amber = yellow || cream;
  const split = str(data.columns) !== "stacked";

  const [answers, setAnswers] = React.useState<Record<number, string>>({});
  const [sending, setSending] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState("");

  const answer = (index: number) => answers[index] ?? "";
  const write = (index: number, value: string) =>
    setAnswers((all) => ({ ...all, [index]: value }));

  const send = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inEditor || sending) return;

    /* The four the inbox keeps, and the rest written out under their
       own labels so nothing anybody typed is dropped on the way. */
    const slots: Record<string, string> = {};
    const lines: string[] = [];

    fields.forEach((field, index) => {
      const value = answer(index).trim();
      const slot = leadSlot(field);
      if (slot && !slots[slot]) {
        slots[slot] = value;
        return;
      }
      if (value) lines.push(`${str(field.label) || "Answer"}: ${value}`);
    });

    setSending(true);
    setError("");
    try {
      await api.post("/leads", {
        name: slots.name || "",
        email: slots.email || "",
        phone: slots.phone || "",
        company: slots.company || "",
        message: lines.join("\n"),
        division: divisionOf(window.location.pathname),
        pageUrl: window.location.href,
      });
      setSent(true);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "That did not send. Please try again, or email us directly."
      );
    } finally {
      setSending(false);
    }
  };

  /* The ruled line under every answer, which is the drawing's field:
     no box, no fill, just the rule and what is written above it. */
  const lineClass = (long: boolean, wide = false) =>
    amber
      ? `flex items-center justify-between gap-2 border-b border-black/25 t-body ${
          cream
            ? `mt-1 px-0 py-3 @max-2xl/page:border-black/50 @2xl/page:mt-1.5 @2xl/page:pl-1 @2xl/page:pr-4 ${
                wide && !long ? "@2xl/page:py-4" : "@2xl/page:py-[15px]"
              }`
            : "mt-1.5 py-3.5 pl-1 pr-4"
        } ${
          long
            ? cream
              ? "items-start @max-2xl/page:min-h-[120px] @2xl/page:pb-[74px]!"
              : "pb-10"
            : ""
        }`
      : `mt-1.5 flex items-center justify-between gap-2 border-b pb-1.5 text-[11px] ${
          dark ? "border-white/20" : "border-slate-200"
        } ${long ? "pb-8" : ""}`;

  const inputClass = `w-full min-w-0 appearance-none bg-transparent outline-none ${
    amber
      ? "text-[#171813] placeholder:text-black/40"
      : dark
        ? "text-white placeholder:text-white/35"
        : "text-slate-900 placeholder:text-slate-400"
  } ${inEditor ? "pointer-events-none" : ""}`;

  return (
    <section
      data-tone={cream ? "cream" : undefined}
      className={`px-4 py-10 nb-measure @2xl/page:px-10 ${
        dark || amber ? "" : "bg-white"
      } ${
        cream
          ? "@2xl/page:py-14 @7xl/page:pt-[84px]"
          : amber
            ? "@2xl/page:py-[50px]"
            : "@2xl/page:py-14"
      }`}
      style={
        dark
          ? { background: "#141b2d" }
          : amber
            ? { background: cream ? "#f4f1e9" : AMBER }
            : undefined
      }
    >
      <div
        className={`grid ${cream ? "gap-6" : "gap-8"} ${
          cream
            ? "@5xl/page:grid-cols-[minmax(0,437fr)_minmax(0,899fr)] @7xl/page:gap-6"
            : amber
            ? "@5xl/page:grid-cols-[minmax(0,434fr)_minmax(0,866fr)] @7xl/page:gap-[60px]"
            : split
              ? "@2xl/page:grid-cols-2"
              : ""
        }`}
      >
        <div className={amber ? (cream ? "flex flex-col gap-4" : "flex flex-col gap-5") : ""}>
          <span
            className={
              amber
                ? `t-tag font-bold text-[#171813] ${cream ? "@max-2xl/page:leading-[normal]!" : ""}`
                : `block text-[10px] font-bold uppercase tracking-[0.18em] ${
                    dark ? "text-white/45" : "text-slate-400"
                  }`
            }
          >
            {str(data.eyebrow)}
          </span>
          <Display
            className={
              amber
                ? `t-h2 font-medium text-[#171813] ${
                    cream
                      ? "@max-2xl/page:text-[38px]! @max-2xl/page:leading-[38px]!"
                      : ""
                  }`
                : `mt-2 text-3xl font-extrabold @2xl/page:text-4xl ${
                    dark ? "text-white" : "text-slate-900"
                  }`
            }
          >
            {str(data.heading) || "Untitled heading"}
          </Display>
          <p
            className={
              amber
                ? cream
                  ? "t-body text-[#171813]"
                  : "max-w-[384px] t-body text-black/60 @7xl/page:pt-3"
                : `mt-3 max-w-[46ch] t-body ${
                    dark ? "text-white/60" : "text-slate-600"
                  }`
            }
          >
            {str(data.intro)}
          </p>
        </div>

        {sent ? (
          /* What is left standing once it has gone: the one line the
             page was given to say so, where the fields were. */
          <p
            className={`self-start t-h3 font-medium ${
              amber
                ? "text-[#171813]"
                : dark
                  ? "text-white"
                  : "text-slate-900"
            }`}
            role="status"
          >
            {str(data.successMessage) ||
              "Thank you — your message is with us, and somebody will come back to you."}
          </p>
        ) : (
          <form
            onSubmit={send}
            noValidate={inEditor}
            className={`grid grid-cols-1 @2xl/page:grid-cols-2 ${
              amber
                ? cream
                  ? "gap-x-5 gap-y-6 self-start @2xl/page:gap-y-[30px]"
                  : "gap-x-5 gap-y-6 self-start"
                : "gap-x-4 gap-y-5"
            }`}
          >
            {fields.map((field, index) => {
              const type = str(field.type);
              const long = type === "long";
              const label = str(field.label) || "Untitled field";
              const hint = fieldHint(type, field);
              const required = field.required === true;

              return (
                <label
                  key={index}
                  className={`block ${
                    str(field.width) === "full"
                      ? "@2xl/page:col-span-2"
                      : "@2xl/page:col-span-1"
                  } ${cream && long ? "@2xl/page:mt-2.5" : ""} ${itemOutline(index, activeItem)}`}
                >
                  <span
                    className={
                      amber
                        ? `t-tag block font-bold text-black ${
                            cream
                              ? "@max-2xl/page:leading-[18px]! @max-2xl/page:tracking-[2.25px]!"
                              : ""
                          }`
                        : `block text-[10px] font-bold uppercase tracking-wide ${
                            dark ? "text-white/50" : "text-slate-500"
                          }`
                    }
                  >
                    {label}
                    {required && !cream ? " *" : ""}
                  </span>

                  <span className={lineClass(long, str(field.width) === "full")}>
                    {type === "dropdown" ? (
                      <>
                        <select
                          value={answer(index)}
                          onChange={(e) => write(index, e.target.value)}
                          required={required}
                          tabIndex={inEditor ? -1 : undefined}
                          aria-label={label}
                          className={`${inputClass} ${
                            answer(index)
                              ? ""
                              : amber
                                ? "text-black/40"
                                : dark
                                  ? "text-white/35"
                                  : "text-slate-400"
                          }`}
                        >
                          <option value="">{hint}</option>
                          {rows(field.options).map((option, i) => (
                            <option key={i} value={str(option.label)}>
                              {str(option.label)}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className={`shrink-0 ${
                            amber ? "h-[18px] w-[18px]" : "h-3 w-3"
                          }`}
                        />
                      </>
                    ) : type === "checkboxes" ? (
                      <span className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        {rows(field.options).map((option, i) => {
                          const name = str(option.label);
                          const picked = answer(index)
                            .split(", ")
                            .filter(Boolean);
                          return (
                            <span key={i} className="inline-flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={picked.includes(name)}
                                onChange={(e) =>
                                  write(
                                    index,
                                    (e.target.checked
                                      ? [...picked, name]
                                      : picked.filter((p) => p !== name)
                                    ).join(", ")
                                  )
                                }
                                tabIndex={inEditor ? -1 : undefined}
                                className={inEditor ? "pointer-events-none" : ""}
                              />
                              {name}
                            </span>
                          );
                        })}
                      </span>
                    ) : type === "file" ? (
                      /* An attachment has to be uploaded somewhere, and
                         nothing here uploads one yet, so the field says
                         what it is for rather than pretending to take a
                         file and dropping it. */
                      <span className={amber ? "text-black/40" : "text-inherit"}>
                        {hint}
                      </span>
                    ) : long ? (
                      <textarea
                        value={answer(index)}
                        onChange={(e) => {
                          write(index, e.target.value);
                          /* Grows with what is written rather than
                             scrolling inside one line, which is the
                             drawing's field and not a box. */
                          e.target.style.height = "auto";
                          e.target.style.height = `${e.target.scrollHeight}px`;
                        }}
                        rows={1}
                        required={required}
                        placeholder={hint}
                        tabIndex={inEditor ? -1 : undefined}
                        aria-label={label}
                        className={`${inputClass} resize-none overflow-hidden ${cream ? "@max-2xl/page:min-h-[72px]" : ""}`}
                      />
                    ) : (
                      <input
                        type={
                          type === "email"
                            ? "email"
                            : type === "phone"
                              ? "tel"
                              : "text"
                        }
                        value={answer(index)}
                        onChange={(e) => write(index, e.target.value)}
                        required={required}
                        placeholder={hint}
                        tabIndex={inEditor ? -1 : undefined}
                        aria-label={label}
                        className={inputClass}
                      />
                    )}
                  </span>
                </label>
              );
            })}

            {error && (
              <p
                className={`@2xl/page:col-span-2 t-body ${
                  amber ? "text-[#8c1d18]" : "text-rose-500"
                }`}
                role="alert"
              >
                {error}
              </p>
            )}

            <span
              className={`@2xl/page:col-span-2 ${
                cream
                  ? "flex @2xl/page:-mt-2.5 @2xl/page:justify-end"
                  : amber
                    ? "pt-2"
                    : ""
              }`}
            >
              <button
                type="submit"
                disabled={sending || inEditor}
                className={`rounded-full disabled:opacity-70 ${
                  cream ? "@max-2xl/page:w-full" : ""
                } ${inEditor ? "pointer-events-none" : ""}`}
              >
                {amber ? (
                  <Pill
                    label={
                      sending
                        ? "Sending…"
                        : str(data.submitLabel) || "Send Message"
                    }
                    tone="ink"
                    padX={8}
                    className={
                      cream
                        ? "bg-[#171813]! @max-2xl/page:w-full @max-2xl/page:justify-center"
                        : ""
                    }
                  />
                ) : (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-[11px] font-bold ${
                      dark
                        ? "bg-[#ffaf00] text-slate-900"
                        : "bg-[#141b2d] text-white"
                    }`}
                  >
                    {sending
                      ? "Sending…"
                      : str(data.submitLabel) || "Send Message"}
                    <ArrowRight className="h-3 w-3" />
                  </span>
                )}
              </button>
            </span>
          </form>
        )}
      </div>
    </section>
  );
}

const fieldHint = (type: string, field: Record<string, unknown>) => {
  /* What the field says before anyone types in it. Set per field where it
     is worth saying — "Include country code" asks for something the label
     alone does not — and otherwise left to the type's own wording. */
  const own = str(field.placeholder);
  if (own) return own;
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
 *
 * It is an editing mark, so it is drawn only where there is editing. On
 * the site itself these sections are the project's own page and the
 * outline would be a dashed violet box around every line of it.
 */
function Linked({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const inEditor = useInEditor();

  return (
    <span
      className={`block rounded-[3px] ${
        inEditor
          ? "outline-1 outline-dashed outline-offset-2 outline-violet-400/70"
          : ""
      } ${className}`}
    >
      {children}
    </span>
  );
}

/** The line under a project's name: who it was for, where, and when. */
function projectLine(project: Project | null) {
  if (!project) return "";
  return [
    project.client,
    project.location,
    project.durationText || (project.year ? String(project.year) : ""),
  ]
    .filter(Boolean)
    .join(" | ");
}

function ProjectHero({ data, record }: SectionProps) {
  const project = record?.kind === "project" ? (record.raw as Project) : null;
  /* How much of the photograph is taken away. The drawing dims it by
     thirty, which is what a title written across the sky needs. */
  const overlay = typeof data.overlay === "number" ? data.overlay : 30;
  const cover = project?.heroImage ?? project?.thumbnail ?? null;
  const details = projectLine(project);

  return (
    <section
      className="relative isolate flex min-h-[560px] flex-col justify-end overflow-hidden @7xl/page:min-h-[600px]"
      style={{ background: "#171813" }}
    >
      {cover?.url ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={fileUrl(cover.url)}
          alt=""
          className="absolute inset-0 -z-10 h-full w-full object-cover"
          style={{ opacity: 1 - overlay / 100 }}
        />
      ) : null}

      {/*
        Dark at the foot, nothing at the top. On a desk the drawing
        stops the gradient at 42 per cent, a little under where the
        words begin, so the sky stays a sky and the type still has
        ground. The phone drawing carries it almost the whole way up
        and leans on it less hard, because there the words reach much
        further into the picture.
      */}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,#1c1e1aad_0%,#1c1e1a8f_82%,#1c1e1a00_100%)] @7xl/page:bg-[linear-gradient(to_top,#1c1e1acc_0%,#1c1e1a00_42.218%)]" />

      <div className="flex flex-col gap-6 px-4 pb-10 nb-measure @2xl/page:px-10 @7xl/page:max-w-[860px] @7xl/page:gap-4">
        {data.showSector !== false && (
          <Linked className="w-fit">
            <span className="block text-[12px] font-bold uppercase leading-[18px] tracking-[2.25px] text-[#ffaf00] @7xl/page:text-[11px] @7xl/page:leading-[16.5px] @7xl/page:tracking-[2.42px]">
              {project?.sector || "Sector"}
            </span>
          </Linked>
        )}

        <Linked>
          {/* 38 on the phone and 68 on a desk, both straight from the
              drawings. The shared scale would give 36 here, and a
              title is the one place where two pixels show. */}
          <Display className="font-medium capitalize text-white text-[38px] leading-[38px] @2xl/page:text-[52px] @2xl/page:leading-[54px] @7xl/page:pb-[9px] @7xl/page:text-[68px] @7xl/page:leading-[70.56px]">
            {project ? localText(project.title) : "Project title"}
          </Display>
        </Linked>

        {data.showDetails !== false && (
          <div className="border-t border-white/30 pt-6">
            <Linked className="@7xl/page:max-w-[384px]">
              <span className="block text-base leading-6 text-white/75 @7xl/page:leading-[22px]">
                {details || "Client | Location | Years"}
              </span>
            </Linked>
          </div>
        )}
      </div>
    </section>
  );
}

function ProjectOverview({ data, record }: SectionProps) {
  const project = record?.kind === "project" ? (record.raw as Project) : null;

  /* The short line the admin writes under the title, read here as the
     headline it is, and the long description under it. */
  const headline = plainText(localText(project?.excerpt));
  const body = plainText(localText(project?.body));

  /* A project that carries neither is a project nobody has written an
     overview for, and a band of placeholder type is worse than no
     band. The editor still draws it, because a section you cannot see
     is a section you cannot select. */
  const inEditor = useInEditor();
  if (!inEditor && !headline && !body) return null;

  return (
    <section
      className="flex flex-col gap-8 px-4 py-10 nb-measure @2xl/page:px-10 @7xl/page:py-[50px]"
      style={{ background: "#1e1e1e" }}
    >
      {/* 784 and 576 of a 1360 measure, which add up exactly: the
          drawing leaves nothing between them, and the headline needs
          every pixel of its column to break where it is drawn to. */}
      <div className="flex flex-col items-start gap-4 @5xl/page:flex-row @5xl/page:items-center @5xl/page:justify-between @5xl/page:gap-10 @7xl/page:gap-0">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          {str(data.eyebrow) && (
            <span className="t-tag font-bold text-[#ffaf00]">
              {str(data.eyebrow)}
            </span>
          )}

          {(headline || inEditor) && (
            <Linked>
              <Display className="font-medium capitalize text-white text-[30px] leading-[34px] @2xl/page:text-[44px] @2xl/page:leading-[56px] @7xl/page:text-[56px] @7xl/page:leading-[70.56px]">
                {headline || "A line about what the job was"}
              </Display>
            </Linked>
          )}
        </div>

        {(body || inEditor) && (
          <Linked className="w-full shrink-0 @5xl/page:w-[576px]">
            <p className="text-base leading-6 text-white/80 @7xl/page:text-[18px] @7xl/page:leading-[28px]">
              {body || "Written on the project, in Industrial Portfolio."}
            </p>
          </Linked>
        )}
      </div>
    </section>
  );
}

/**
 * The figures under a project: three assemblies, 2,200 tons each.
 *
 * Read from the project's own custom fields, which is the pair of boxes
 * the Industrial Portfolio form offers, and from `stats` for the
 * records that carry them instead. One row, two hosts: the challenge
 * section draws it under its pair of cards, as the drawing has it, and
 * the stats section draws it alone for a template that wants only this.
 */
function FigureRow({
  project,
  ground,
}: {
  project: Project | null;
  /* What the cells are filled with. The hairlines are the gaps of the
     grid showing through, so each cell has to paint the band's own
     colour back over itself. */
  ground: string;
}) {
  const written =
    project?.customFields?.filter((row) => row.label || row.value) ?? [];

  const figures = written.length
    ? written.map((row) => ({ value: row.value, label: row.label }))
    : (project?.stats ?? []).map((row) => ({
        value: row.value,
        label: localText(row.label),
      }));

  if (!figures.length) return null;

  return (
    <Linked>
      {/* The rules are the grid's own gaps, with the colour behind
          showing through. Borders on the cells would double up wherever
          two of them met, which is every line on the phone, where the
          figures fall into two rows. */}
      <span className="grid grid-cols-2 gap-px border-[0.5px] border-white/30 bg-white/30 @3xl/page:grid-cols-4">
        {figures.slice(0, 4).map((figure, i) => (
          <span
            key={i}
            className="flex flex-col gap-1 py-4 pl-4 pr-3 @7xl/page:min-h-[124px] @7xl/page:justify-center @7xl/page:gap-2 @7xl/page:px-6 @7xl/page:py-5"
            style={{ background: ground }}
          >
            <span className="text-[22px] font-medium leading-8 tracking-[-0.7px] text-white @7xl/page:text-[40px] @7xl/page:leading-[48px] @7xl/page:tracking-[-1px]">
              {figure.value}
            </span>
            <span className="text-[14px] uppercase leading-5 text-white">
              {figure.label}
            </span>
          </span>
        ))}
      </span>
    </Linked>
  );
}

function ProjectChallenge({ data, record }: SectionProps) {
  const project = record?.kind === "project" ? (record.raw as Project) : null;
  const inEditor = useInEditor();

  const challenge = plainText(localText(project?.challenge));
  const solution = plainText(localText(project?.solution));
  const figures = data.showFigures !== false;
  const anyFigure =
    figures &&
    ((project?.customFields?.length ?? 0) > 0 ||
      (project?.stats?.length ?? 0) > 0);

  /* Half the portfolio was written before this page existed and
     carries no challenge or solution. An empty amber card with
     instructions in it is for the admin, not for a visitor. */
  if (!inEditor && !challenge && !solution && !anyFigure) return null;

  const card = (
    label: string,
    body: string,
    tone: "ink" | "amber",
    Glyph: typeof TriangleAlert,
  ) => {
    const amber = tone === "amber";
    return (
      <div
        className="flex flex-1 flex-col gap-4 px-4 py-6 @2xl/page:px-10 @7xl/page:gap-6 @7xl/page:py-[50px]"
        style={{ background: amber ? "#ffb81c" : "#ffffff0d" }}
      >
        {/* A square, not a circle: the chip is the one hard shape on a
            band of soft type, and it is what tells the two cards apart
            before either heading is read. */}
        <span
          className="flex h-14 w-14 shrink-0 items-center justify-center"
          style={{ background: amber ? "#000000" : "#ffb81c" }}
        >
          <Glyph
            className="h-[38px] w-[38px]"
            strokeWidth={1.5}
            style={{ color: amber ? "#ffb81c" : "#000000" }}
          />
        </span>

        <div className="flex flex-col gap-2 @7xl/page:gap-3">
          <h3
            className={`font-body text-[22px] font-medium leading-8 tracking-[-0.7px] @7xl/page:text-[40px] @7xl/page:leading-[48px] @7xl/page:tracking-[-1px] ${
              amber ? "text-black" : "text-white"
            }`}
          >
            {label}
          </h3>
          <Linked>
            <p
              className={`text-base leading-6 @7xl/page:leading-[22px] ${
                amber ? "text-black" : "text-white"
              }`}
            >
              {body || "Written on the project, in Industrial Portfolio."}
            </p>
          </Linked>
        </div>
      </div>
    );
  };

  return (
    <section
      className="flex flex-col gap-4 px-4 py-10 nb-measure @2xl/page:px-10 @7xl/page:gap-[25px] @7xl/page:py-[50px]"
      style={{ background: "#121212" }}
    >
      {(challenge || solution || inEditor) && (
        <div className="flex flex-col gap-4 @3xl/page:flex-row @3xl/page:items-stretch">
          {(challenge || inEditor) &&
            card(
              str(data.challengeLabel) || "The Challenge",
              challenge,
              "ink",
              TriangleAlert,
            )}
          {(solution || inEditor) &&
            card(
              str(data.solutionLabel) || "The Solution",
              solution,
              "amber",
              SquareCheck,
            )}
        </div>
      )}

      {figures && <FigureRow project={project} ground="#121212" />}
    </section>
  );
}

function ProjectStats({ data, record }: SectionProps) {
  const project = record?.kind === "project" ? (record.raw as Project) : null;
  const inEditor = useInEditor();

  if (
    !inEditor &&
    !project?.customFields?.length &&
    !project?.stats?.length
  ) {
    return null;
  }

  const ground = str(data.background) === "amber" ? AMBER : "#121212";

  return (
    <section
      className="px-4 py-10 nb-measure @2xl/page:px-10 @7xl/page:py-[50px]"
      style={{ background: ground }}
    >
      <FigureRow project={project} ground={ground} />
    </section>
  );
}

function ProjectGallery({ data, record }: SectionProps) {
  const project = record?.kind === "project" ? (record.raw as Project) : null;
  const photos = project?.gallery ?? [];
  const three = str(data.columns) === "three";
  const rail = React.useRef<HTMLDivElement | null>(null);
  const [scrollable, setScrollable] = React.useState(false);

  React.useEffect(() => {
    const strip = rail.current;
    if (!strip) return;
    const measure = () =>
      setScrollable(strip.scrollWidth - strip.clientWidth > 4);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(strip);
    return () => watch.disconnect();
  }, [photos.length, three]);

  /* A view at a time, measured rather than assumed: the rail is two
     photographs wide on a desk and one on a phone, and a fixed number
     of pixels would be wrong on both. */
  const slide = (direction: 1 | -1) => {
    const strip = rail.current;
    if (!strip) return;
    strip.scrollBy({ left: direction * strip.clientWidth, behavior: "smooth" });
  };

  const inEditor = useInEditor();
  const shown = photos.length ? photos : [null, null];

  /* Two grey rectangles are not a gallery. The editor keeps them,
     because they are where the photographs will land. */
  if (!inEditor && !photos.length) return null;

  return (
    <section
      /* No padding above: the photographs begin where the band
         before them ends, on the phone drawing as on the desk one. */
      className="flex flex-col gap-4 pb-10 @7xl/page:gap-[43px] @7xl/page:pb-[50px]"
      style={{ background: "#121212" }}
    >
      {/*
        Edge to edge, which is the drawing: the photographs are the
        widest thing on the page and the only part of it that is not
        held inside the measure.
      */}
      <div
        ref={rail}
        className="nb-rail flex snap-x snap-mandatory gap-2 overflow-x-auto @2xl/page:gap-6"
      >
        {shown.map((photo, i) => (
          <span
            key={i}
            /* 340 of a 390 screen, so the next photograph shows at the
               edge and the strip reads as something to push. Two or
               three of them fill the width from the tablet up. */
            className={`block aspect-[340/240] shrink-0 snap-start bg-white/10 @3xl/page:aspect-[708/480] ${
              three
                ? "w-[87%] @3xl/page:w-[calc((100%-3rem)/3)]"
                : "w-[87%] @3xl/page:w-[calc((100%-1.5rem)/2)]"
            }`}
          >
            {photo?.url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={fileUrl(photo.url)}
                alt={photo.alt ?? ""}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            ) : null}
          </span>
        ))}
      </div>

      {data.showArrows !== false && scrollable && (
        <div className="flex items-center gap-2.5 px-4 @2xl/page:gap-[10px] @2xl/page:px-10">
          {([-1, 1] as const).map((direction) => (
            <button
              key={direction}
              type="button"
              onClick={() => slide(direction)}
              aria-label={direction === -1 ? "Previous photos" : "Next photos"}
              className="inline-flex h-14 w-14 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-85"
              style={{ background: AMBER }}
            >
              {direction === -1 ? (
                <ArrowLeft className="h-6 w-6 text-black" />
              ) : (
                <ArrowRight className="h-6 w-6 text-black" />
              )}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

/** A stored button as the home-details sections take it. */
const homeLink = (value: unknown, fallback = ""): { label: string; href: string } => ({
  label: linkLabel(value) || fallback,
  href: hrefOf(link(value)),
});

const houseOf = (record?: ItemRecord | null) =>
  record?.kind === "house" ? (record.raw as House) : null;

function HomeSummary({ data, record }: SectionProps) {
  return (
    <HomeSummaryView
      house={houseOf(record)}
      priceNote={str(data.priceNote)}
      offerForm={homeLink(data.mainButton, "Download Purchase Offer Form")}
      showPrint={data.showPrint !== false}
      showContact={data.showContact !== false}
      contact={homeLink(data.contact, "Contact Us")}
    />
  );
}

const linkLabel = (value: unknown) =>
  value &&
  typeof value === "object" &&
  "label" in (value as Record<string, unknown>)
    ? str((value as Record<string, unknown>).label)
    : "";

function HomeVideo({ data, record }: SectionProps) {
  return (
    <HomeVideoView
      house={houseOf(record)}
      heading={str(data.heading)}
      hideWhenEmpty={data.hideWhenEmpty !== false}
    />
  );
}

function HomeAbout({ data, record }: SectionProps) {
  return (
    <HomeAboutView
      house={houseOf(record)}
      eyebrow={str(data.eyebrow)}
      heading={str(data.heading)}
      floorNote={str(data.floorNote)}
    />
  );
}

function HomeLocation({ data, record }: SectionProps) {
  return (
    <HomeLocationView
      house={houseOf(record)}
      eyebrow={str(data.eyebrow)}
      heading={str(data.heading)}
      directionsLabel={str(data.directionsLabel)}
      showMap={data.showMap !== false}
    />
  );
}

function HomeCta({ data }: SectionProps) {
  return (
    <HomeCtaView
      eyebrow={str(data.eyebrow)}
      heading={str(data.heading)}
      body={str(data.body)}
      primary={homeLink(data.primary)}
      secondary={homeLink(data.secondary)}
      photo={ref(data.image)}
    />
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
/*
 * Industrial, always.
 *
 * This used to open on whichever side had anything in it, which meant a
 * section with one residential quote in it opened on Residential and the
 * page introduced itself as a house-moving company. Industrial is the
 * side the business leads with, so it is the side the switch starts on
 * even when there is nothing behind it yet; an empty side says so in a
 * line, which is a truer thing to show than the wrong door.
 */
const DEFAULT_SIDE = BUSINESS_SIDES[0].value;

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
      className={`@max-2xl/page:block ${itemOutline(index, activeItem)}`}
    >
      <Pill
        label={str(row.label)}
        action={link(row.action)}
        tone={str(row.tone) === "outline" ? "outline" : "amber"}
        padX={lead ? 6 : 8}
        className="@max-2xl/page:w-full @max-2xl/page:justify-center"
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

  /* A service page's opening: 600 tall, the heading and one line under a
     rule at the foot of the photograph, nothing beside them. */
  if (
    str(data.size) === "service" ||
    str(data.size) === "service_short" ||
    str(data.size) === "project" ||
    str(data.size) === "tall" ||
    str(data.size) === "resource" ||
    str(data.size) === "statement" ||
    str(data.size) === "statement_wide"
  ) {
    const short = str(data.size) === "service_short";
    const tall = str(data.size) === "tall";
    const resource = str(data.size) === "resource";
    /* The Resources drawings open at 600 with the fine eyebrow the
       project pages use, the sentence held to 415 under the rule, and
       the block sitting 60 off the foot rather than 40. */
    /* The two service openings — Heavy Lift and Installation, Heavy
       Transport — draw the same block as the Resources pages over a
       wider column: the heading runs to 1112 rather than 880, so a
       line the page itself broke is not broken a second time, and the
       sentence under the rule to 528 rather than 445. */
    const wide = str(data.size) === "statement_wide";
    /* The width the drawing gives that sentence, when the page sets one
       of its own; otherwise the preset's. */
    const leadWidth =
      typeof data.leadWidth === "number" && data.leadWidth > 0
        ? data.leadWidth
        : 0;
    /* And the width of the block the whole opening sits in, where the
       page sets one. The service drawings give it 1112 and Partnerships
       1015, which is where that page puts the rule under the heading
       and the button at the end of the line below it. */
    const blockWidth =
      typeof data.blockWidth === "number" && data.blockWidth > 0
        ? data.blockWidth
        : 0;
    const statement = str(data.size) === "statement" || wide;
    const project = str(data.size) === "project" || tall || resource;
    /* The height each of these is drawn to, against the 1440 the
       drawings are made at. Below that width it stays a floor, as it
       has always been; at and above it the number is read as a shape,
       so the opening grows with the page and the photograph keeps its
       top and bottom. Pinned at 600, a 1920 screen showed three
       quarters of it and a 2560 one barely half. */
    const drawn = short
      ? 500
      : tall || resource
        ? 700
        : str(data.size) === "project"
          ? 659
          : 600;
    return (
      <section
        className={`relative isolate flex min-h-[560px] flex-col justify-end overflow-hidden @2xl/page:min-h-[520px] ${
          short
            ? "@7xl/page:min-h-[500px]"
            : tall || resource
              ? "@7xl/page:min-h-[700px]"
              : project
              ? "@7xl/page:min-h-[659px]"
              : "@7xl/page:min-h-[600px]"
        }`}
        style={
          {
            background: "#171813",
            "--nb-hero-r": String(drawn / 1440),
          } as React.CSSProperties
        }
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
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#1c1e1a]/80 to-[#1c1e1a]/15 to-[42%]" />

        {/* 16 at the edge of the phone, like every other section; the
            40 arrives with the measure. This hero was the one shell the
            sweep missed, and it stood a sixteenth of the screen further
            in than the band below it. */}
        <div
          className={`px-4 pb-10 pt-[120px] nb-measure @2xl/page:px-10 @2xl/page:pb-8 @2xl/page:pt-28 ${
            wide
              ? "@7xl/page:pb-10"
              : statement
                ? "@7xl/page:pb-[60px]"
                : "@7xl/page:pb-10"
          }`}
        >
          <div
            style={
              blockWidth
                ? ({ "--nb-hero-block": `${blockWidth}px` } as React.CSSProperties)
                : undefined
            }
            className={`flex flex-col ${blockWidth ? "nb-hero-block " : ""}${
              tall
                ? "w-full max-w-[1003px] gap-6 @2xl/page:gap-3"
                : resource
                  ? "w-full max-w-[761px] gap-6 @2xl/page:gap-3"
                  : project
                    ? "w-full max-w-[779px] gap-6 @2xl/page:gap-3"
                    : wide
                      ? "w-full max-w-[1112px] gap-[23px]"
                      : statement
                        ? "w-full max-w-[880px] gap-4"
                      : "max-w-[860px] gap-[23px]"
            }`}
          >
            {/* The line over the heading. Every other hero on the site
                draws it; this one never did, because until now no page
                that used it had one to draw. */}
            {str(data.eyebrow) && (
              <span
                className={
                  statement
                    ? "block text-[12px] font-bold uppercase leading-[18px] tracking-[2.25px] @7xl/page:text-[11px] @7xl/page:leading-[16.5px] @7xl/page:tracking-[2.42px]"
                    : "t-tag font-bold"
                }
                style={{ color: AMBER }}
              >
                {str(data.eyebrow)}
              </span>
            )}
            <Display
              data-nb="hero-heading"
              /* The phone drawings set this at 38 over 38 — but only
                 the ones with a tall opening. The service drawings keep
                 the scale's 36, and at 38 the second line of
                 "Expanded Capability" falls to a third. */
              className={`t-h2 block whitespace-pre-line text-white ${
                wide || statement
                  ? ""
                  : "@max-2xl/page:text-[38px]! @max-2xl/page:leading-[38px]!"
              } ${
                tall
                  ? "max-w-[1003px] font-bold"
                  : wide
                    ? "max-w-[1112px] font-medium"
                    : statement
                      ? /* The Resources drawings hug this to the heading, so
                           the cap only stops a long one running the width of
                           the page. 880 clears the longest of them: at 815
                           "Frequently Asked Questions", which measures 865,
                           broke after the first word. */
                        "max-w-[880px] font-medium"
                      : "max-w-[815px] font-medium"
              } ${statement ? "capitalize @7xl/page:pb-[9px]" : ""}`}
            >
              {str(data.heading) || "Untitled heading"}
            </Display>
            {project ? (
              <div
                className={`flex flex-col items-stretch justify-between border-t border-white/30 pt-6 @2xl/page:flex-row @2xl/page:flex-wrap @2xl/page:items-center ${
                  tall ? "gap-x-10 gap-y-6" : "gap-6"
                }`}
              >
                {lead && (
                  <p
                    className={`t-body text-white/70 @2xl/page:text-[#d9d9d9] ${
                      tall
                        ? "max-w-[447px]"
                        : resource
                          ? "max-w-full"
                          : "max-w-[562px]"
                    }`}
                  >
                    {lead}
                  </p>
                )}
                {links.length > 0 && (
                  <div className="flex flex-col gap-3 @2xl/page:flex-row @2xl/page:flex-wrap">
                    {buttons}
                  </div>
                )}
              </div>
            ) : (wide || statement) && lead && links.length > 0 ? (
              /* The Partnerships opening puts a button at the end of
                 the line the sentence is on, which until now only a
                 project page did. Twenty-five over the rule and the
                 two centred on each other is what that drawing gives
                 them, and it is what the project row already does. */
              <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6 border-t border-white/30 pt-6 @7xl/page:pt-[25px]">
                <p
                  style={
                    leadWidth
                      ? ({
                          "--nb-hero-lead": `${leadWidth}px`,
                        } as React.CSSProperties)
                      : undefined
                  }
                  className={`t-body text-white/75 @7xl/page:leading-[22px] ${
                    leadWidth ? "nb-hero-lead" : "@7xl/page:max-w-[528px]"
                  }`}
                >
                  {lead}
                </p>
                <div className="flex flex-wrap gap-3">{buttons}</div>
              </div>
            ) : (
              <>
                {lead && (
                  <p
                    style={
                      leadWidth
                        ? ({
                            "--nb-hero-lead": `${leadWidth}px`,
                          } as React.CSSProperties)
                        : undefined
                    }
                    className={`border-t border-white/30 t-body ${
                      leadWidth ? "nb-hero-lead " : ""
                    }${
                      wide
                        ? `pt-6 text-white/75 ${
                            leadWidth ? "" : "@7xl/page:max-w-[528px] "
                          }@7xl/page:pt-[25px] @7xl/page:leading-[22px]`
                        : statement
                          ? /* 445, the width of the sentence's own box in
                               the drawings, not the column it sits in. */
                            `pt-6 text-white/75 ${
                              leadWidth ? "" : "@7xl/page:max-w-[445px] "
                            }@7xl/page:leading-[22px]`
                          : "pt-6 text-white"
                    }`}
                  >
                    {lead}
                  </p>
                )}
                {links.length > 0 && (
                  <div className="flex flex-wrap gap-3">{buttons}</div>
                )}
              </>
            )}
          </div>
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

      <div className="px-4 pb-8 pt-28 nb-measure @2xl/page:px-10 @2xl/page:pb-10 @2xl/page:pt-44">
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
              medium ? "t-h2 max-w-[820px]" : "t-h2 max-w-[17ch]"
            }`}
          >
            {str(data.heading) || "Untitled heading"}
          </Display>
        </span>

        {lead ? (
          /* The rule is the drawing's: a hairline across the foot of the
             photograph, with the sentence and the buttons hung from it. */
          <div className="mt-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-5 border-t border-white/30 pt-6 @2xl/page:mt-8 @2xl/page:max-w-[860px]">
            {/* 311 wide, which is where the drawing breaks the line. */}
            <p className="max-w-[311px] whitespace-pre-line t-body text-white">
              {lead}
            </p>
            <div className="flex flex-wrap gap-3">{buttons}</div>
          </div>
        ) : (
        <div className="mt-7 flex flex-wrap items-end justify-between gap-5 @2xl/page:mt-6">
          <div className="flex flex-wrap gap-3">{buttons}</div>

          {(note || tail) && (
            <p data-nb="hero-note" className="t-h4 font-semibold text-white">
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
     chevron on it would promise something that is not there. Several
     stay open at once: the drawing shows two of them open side by side,
     and closing one to read the next makes a story you cannot follow. */
  /* Null until somebody presses one: on a phone the drawing has the
     first card open, because there is one card on screen at a time down
     here and a row of shut cards says only that there are seven years,
     not what happened in any of them. Derived rather than set from an
     effect, so there is no second render to wait through. */
  const [open, setOpen] = React.useState<Set<number> | null>(null);
  const narrow = useNarrow(railRef, 672);
  const shown = open ?? (narrow ? new Set([0]) : new Set<number>());

  const ink = light ? "text-slate-900" : "text-white";
  const hairline = light ? "#0f111526" : "#ffffff26";

  return (
    <section
      className="overflow-x-clip pb-9 pt-10 @2xl/page:pb-[25px] @2xl/page:pt-[50px]"
      style={{ background: light ? lightGround(data.background) : INK }}
      data-nb="timeline"
    >
      {/* The drawing stands the button under the heading on a phone and
          beside it at the measure, which is the difference between a
          heading that has room for company and one that does not. */}
      <div className="flex flex-col items-start gap-6 px-4 nb-measure @2xl/page:flex-row @2xl/page:flex-wrap @2xl/page:items-center @2xl/page:justify-between @2xl/page:gap-5 @2xl/page:px-10">
        {/* No heading and no button: the row runs straight on from a
            heading section above it, and only the arrows are left. */}
        {str(data.heading) && (
          <Display
            className={`t-h2 font-medium ${ink}`}
            data-nb="reveal"
          >
            {str(data.heading)}
          </Display>
        )}
        {/*
          * The one thing on this section the drawing does not draw.
          *
          * Seven milestones in a row that is four wide: without a control
          * the last three are unreachable on a desktop with a plain mouse,
          * because a vertical wheel does not move a horizontal rail. They
          * sit in the heading row rather than under the cards so the
          * section keeps the height it is drawn at.
          */}
        <div className="ml-auto flex items-center gap-3">
          <RailArrows
            railRef={railRef}
            at={rail.at}
            className="hidden @2xl/page:flex"
          />
          <Pill
            label={str(data.buttonLabel)}
            action={link(data.buttonAction)}
            tone="amber"
          />
        </div>
      </div>

      {milestones.length > 0 && (
        <>
          {/* The row runs past the edge on purpose: a timeline that ends at
              the margin looks finished, and this one carries on. */}
          <div
            ref={railRef}
            onScroll={rail.onScroll}
            data-nb="rail"
            className="nb-rail mt-5 flex items-start gap-[30px] overflow-x-auto px-4 nb-measure @2xl/page:mt-9 @2xl/page:gap-6 @2xl/page:px-10 @7xl/page:mt-[50px] @7xl/page:gap-[25px]"
          >
            {milestones.map((row, index) => {
              const photo = ref(row.image);
              const body = str(row.body);
              const isOpen = shown.has(index);

              return (
                <article
                  key={index}
                  className={`w-[277px] shrink-0 @2xl/page:w-[330px] @7xl/page:w-[391px] ${itemOutline(
                    index,
                    activeItem,
                  )}`}
                >
                  <div
                    className={`relative h-[184px] overflow-hidden @7xl/page:h-[254px] ${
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
                      margin on each side. Amber, as the drawing draws it:
                      the line and the dots on it are one mark, and a grey
                      line with amber dots reads as a table rule instead. */}
                  <div
                    className="relative mt-[26px] -mx-3 h-px @2xl/page:mt-7 @7xl/page:mt-[70px]"
                    style={{ background: AMBER }}
                  >
                    <span
                      className="absolute -top-[4px] left-3 h-2 w-2 rounded-full"
                      style={{ background: AMBER }}
                    />
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 @7xl/page:mt-[19px]">
                    {/* The h3: 32 on 48 at the measure, which is what the
                        drawing sets a year at. */}
                    <Display className={`t-year font-medium ${ink}`}>
                      {str(row.year) || "Year"}
                    </Display>
                    {/* Amber at two thirds: the number is a place in the row,
                        not a thing to read before the year beside it. */}
                    {/* Not on a phone: the drawing leaves the year to
                        stand on its own there, and a counter beside it in
                        a 277-wide card is one mark too many. */}
                    <span
                      className="hidden text-xs font-bold tabular-nums tracking-[0.1875em] @2xl/page:block @7xl/page:text-base"
                      style={{ color: `${AMBER}a3` }}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  {body ? (
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpen(() => {
                          const next = new Set(shown);
                          if (!next.delete(index)) next.add(index);
                          return next;
                        });
                      }}
                      className={`mt-2 flex w-full cursor-pointer items-center justify-between gap-2 border-b-0 pb-0 text-left @2xl/page:mt-4 @2xl/page:border-b @2xl/page:pb-[11px] ${
                        light ? "border-slate-900/15" : "border-white/15"
                      }`}
                      style={{ borderColor: hairline }}
                    >
                      <span
                        className={`text-[18px] font-semibold leading-[25px] @7xl/page:text-xl @7xl/page:leading-[1.4] ${ink}`}
                      >
                        {str(row.title)}
                      </span>
                      {/* Amber on a phone, where it is the only mark on a
                          card that says there is more under it. */}
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-[#ffaf00] transition-transform @7xl/page:h-6 @7xl/page:w-6 ${
                          light ? "@2xl/page:text-slate-900" : "@2xl/page:text-white"
                        } ${isOpen ? "rotate-180" : ""}`}
                      />
                    </button>
                  ) : (
                    <p
                      className={`mt-2 text-[18px] font-semibold leading-[25px] @2xl/page:mt-4 @7xl/page:text-xl @7xl/page:leading-[1.4] ${ink}`}
                    >
                      {str(row.title)}
                    </p>
                  )}

                  {body && (
                    <Collapse open={isOpen}>
                      <p
                        className={`mt-3 text-base leading-6 @7xl/page:mt-2 @7xl/page:text-sm @7xl/page:leading-[22px] ${
                          light ? "text-slate-900/70" : "text-white/70"
                        }`}
                      >
                        {body}
                      </p>
                    </Collapse>
                  )}
                </article>
              );
            })}
          </div>

          {/* At the measure the pair sits up in the heading row. Here
              there is no room up there, and the drawing puts one arrow
              under the row instead. */}
          <div className="mt-[26px] px-4 nb-measure @2xl/page:hidden">
            <RailArrows railRef={railRef} at={rail.at} forwardOnly />
          </div>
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
  const root = React.useRef<HTMLElement | null>(null);

  /*
   * On a phone there is no hover, so there is no second state to reach
   * and nothing to reach it with. The drawing stops pretending: both
   * halves are laid out at once, the photograph with the name on it and
   * the amber block under it with what that side actually does. One
   * panel is then a photograph and a card, stacked, and the two panels
   * stack in turn.
   */
  const narrow = useNarrow(root, 672);

  return (
    /* Clipped, because on the site these arrive from their own sides and
       a panel that is briefly off the edge would otherwise give the whole
       page a horizontal scrollbar. */
    <section
      ref={root}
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

        if (narrow) {
          return (
            <div
              key={index}
              data-nb="panel"
              className={itemOutline(index, activeItem)}
            >
              <div className="relative h-[311px] overflow-hidden">
                {photo?.url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={fileUrl(photo.url)}
                    alt={photo.alt ?? ""}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 bg-white/[0.06]" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                <div className="absolute inset-x-4 bottom-[22px]">
                  <Display className="t-h2 font-medium text-white">
                    {str(row.title) || "Panel title"}
                  </Display>
                  {body && (
                    <p className="mt-1 text-[20px] leading-[32px] text-white">
                      {body}
                    </p>
                  )}
                </div>
              </div>

              {(hotHeading || hotBody || label) && (
                <div
                  className="px-4 py-9 text-[#171813]"
                  style={{ background: AMBER }}
                >
                  {hotHeading && (
                    <p className="text-[22px] font-medium leading-[32px]">
                      {hotHeading}
                    </p>
                  )}
                  {hotBody && <p className="mt-4 t-body">{hotBody}</p>}
                  {label && (
                    <Pill
                      label={label}
                      action={link(row.action)}
                      tone="ink"
                      className="mt-4 h-[50px] w-full justify-center py-0"
                    />
                  )}
                </div>
              )}
            </div>
          );
        }

        return (
          <div
            key={index}
            data-nb="panel"
            className={`nb-panel ${
              tall ? "" : "nb-panel-short"
            } relative isolate flex flex-col justify-end overflow-hidden px-4 py-8 @2xl/page:px-10 @2xl/page:py-10 @6xl/page:p-[60px] ${itemOutline(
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

  const [side, setSide] = React.useState(DEFAULT_SIDE);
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
      className="grid gap-8 px-4 py-12 @2xl/page:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)] @2xl/page:items-center @2xl/page:gap-10 nb-measure @2xl/page:px-10 @2xl/page:py-[50px] @7xl/page:grid-cols-[minmax(0,482fr)_minmax(0,878fr)] @7xl/page:gap-0"
      style={{ background: light ? lightGround(data.background) : INK }}
    >
      <div>
        <span className={`block t-tag font-bold ${ink}`}>
          {str(data.eyebrow)}
        </span>
        <Display className={`mt-4 max-w-[12ch] t-h2 font-medium ${ink}`}>
          {str(data.heading) || "Untitled heading"}
        </Display>

        {sides && (
          <div className="mt-9">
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
        className={`relative border-t pt-8 @7xl/page:pb-[30px] @7xl/page:pt-[39px] ${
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
            <figcaption className={`mt-8 t-tag font-bold ${muted}`}>
              {str(current.attribution)}
            </figcaption>
          )}
        </div>

        {shown.length > 1 && (
          <div className="mt-8 flex items-center gap-2">
            {shown.map((_, index) => (
              <button
                key={index}
                type="button"
                aria-label={`Quote ${index + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setPicked(index);
                }}
                className="h-1 w-7 cursor-pointer rounded-full transition-colors"
                style={{
                  background:
                    index === currentIndex
                      ? AMBER
                      : light
                        ? "#17181333"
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

  /* Two across is the Residential service pages': a pair that fills the
     width exactly, edge to edge, with the arrows under the left one. */
  const pair = str(data.layout) === "pair";

  return (
    <section
      className={`overflow-hidden pb-10 ${
        framed ? "@2xl/page:pb-11" : "@2xl/page:pb-[50px]"
      }`}
      style={{
        background: light
          ? pair && str(data.background) !== "white"
            ? "#f4f1e9"
            : lightGround(data.background)
          : INK,
      }}
      data-nb="photo-row"
    >
      <div
        ref={railRef}
        onScroll={rail.onScroll}
        data-nb="rail"
        className={`nb-rail flex overflow-x-auto ${
          pair
            ? "gap-2 @2xl/page:gap-5"
            : framed
              ? "gap-5 px-4 nb-measure @2xl/page:px-10"
              : "justify-end-safe gap-[15px] @2xl/page:gap-2"
        }`}
      >
        {photos.map((row, index) => {
          const photo = ref(row.image);
          return (
            <figure
              key={index}
              /*
               * The drawing's two shapes, at the row's height: a wide
               * lead photograph at 1080 by 543 and a narrower one after
               * it at 801. The pictures are cropped into those rather
               * than the shapes being fitted to the pictures — the
               * photographs arrive at whatever proportions they were
               * shot at, and a row that took each at its own width came
               * out a third narrower than the drawing, which is what
               * left it stopping short of the edge instead of running
               * past it.
               *
               * The pair is wider than the page at every width, so the
               * row always begins at the left edge and always has
               * somewhere to travel when an arrow is pressed.
               */
              className={`relative shrink-0 ${
                pair
                  ? "h-[240px] w-[340px] @2xl/page:aspect-[768/521] @2xl/page:h-auto @2xl/page:w-[calc((100%-20px)/2)]"
                  : framed
                  ? "h-[220px] aspect-[768/521] @2xl/page:h-[340px] @5xl/page:h-[440px] @7xl/page:h-[604px]"
                  : `h-[298px] @2xl/page:h-[340px] @5xl/page:h-[440px] @7xl/page:h-[543px] ${
                      index === 0
                        ? "aspect-[340/298] @2xl/page:aspect-[1080/543]"
                        : "aspect-[252/298] @2xl/page:aspect-[801/543]"
                    }`
              } ${itemOutline(index, activeItem)}`}
            >
              {photo?.url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={fileUrl(photo.url)}
                  alt={photo.alt ?? str(row.caption)}
                  className={
                    framed || pair
                      ? "absolute inset-0 h-full w-full object-cover"
                      : "block h-full w-full object-cover"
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
          className={`px-4 nb-measure @2xl/page:px-10 ${
            pair ? "mt-4 @max-2xl/page:[&_button]:h-14 @max-2xl/page:[&_button]:w-14 @2xl/page:mt-6 @7xl/page:mt-[43px]" : "mt-5"
          }`}
        />
      )}
    </section>
  );
}

/**
 * An answer with the references the drawings set inside it.
 *
 * Written as `[Health & Safety](/industrial/health-and-safety)` in the
 * answer itself, because that is where the sentence puts it — a separate
 * "link" field beside the answer would land the words at the end of the
 * paragraph rather than inside the sentence they belong to. Anything
 * that is not a reference comes through as it was typed.
 */
function withRefs(text: string): React.ReactNode {
  if (!text.includes("](")) return text;

  const parts: React.ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let at = 0;
  let found: RegExpExecArray | null;

  while ((found = pattern.exec(text))) {
    if (found.index > at) parts.push(text.slice(at, found.index));
    parts.push(
      <SiteLink
        key={found.index}
        href={found[2]}
        className="font-medium text-[#ffaf00] underline underline-offset-4"
      >
        {found[1]}
      </SiteLink>,
    );
    at = found.index + found[0].length;
  }
  if (at < text.length) parts.push(text.slice(at));
  return parts;
}

function FaqAccordion({ data, activeItem = null }: SectionProps) {
  const light = !str(data.background) || isLight(data.background);
  const questions = rows(data.questions);
  const res = str(data.layout) === "residential";
  /* The Resources pages give the heading a wider column than the front
     page does, because the question that titles them is a sentence
     rather than three words. */
  const wide = str(data.layout) === "resource";
  const sides = data.showSides !== false && !res && !wide;

  const [side, setSide] = React.useState(DEFAULT_SIDE);

  /* Several answers open at once, as the design shows them. An accordion
     that closes the last answer to show the next makes comparing two of
     them a chore, and these are the questions people compare. */
  const [closed, setClosed] = React.useState<Set<number>>(() =>
    /* The Residential page keeps one answer open at a time, the first. */
    res ? new Set(questions.map((_, i) => i).slice(1)) : new Set(),
  );

  const shown = sides
    ? questions.filter((q) => (str(q.side) || BUSINESS_SIDES[0].value) === side)
    : questions;

  const fromPanel = questions[activeItem ?? -1];
  const ink = res ? "text-[#171813]" : light ? "text-slate-900" : "text-white";
  const muted = res
    ? "text-black/60"
    : light
      ? "text-slate-900/55"
      : "text-white/55";
  const rule = res
    ? "border-black/15"
    : light
      ? "border-slate-900/15"
      : "border-white/15";

  return (
    <section
      className={`grid gap-8 px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-[50px] ${
        res
          ? "@2xl/page:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] @2xl/page:gap-10 @7xl/page:grid-cols-[541px_minmax(0,1fr)]"
          : wide
            ? "@2xl/page:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] @2xl/page:gap-10 @7xl/page:grid-cols-[minmax(0,597fr)_minmax(0,763fr)] @7xl/page:gap-0"
            : "@2xl/page:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)] @2xl/page:gap-14 @7xl/page:grid-cols-[minmax(0,477fr)_minmax(0,883fr)] @7xl/page:gap-0"
      }`}
      style={{
        background: res ? "#ffffff" : light ? lightGround(data.background) : INK,
      }}
    >
      <div className={res ? "@2xl/page:sticky @2xl/page:top-24 @2xl/page:self-start" : ""}>
        <span
          className={`block t-tag font-bold ${res ? ink : muted}`}
        >
          {str(data.eyebrow)}
        </span>
        <Display
          className={`mt-4 t-h2 font-medium ${res || wide ? "max-w-[597px]" : "max-w-[11ch]"} ${ink}`}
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
                    if (res) {
                      /* Opening one closes the rest; closing the open one
                         leaves them all folded. */
                      const all = new Set(questions.map((_, i) => i));
                      if (prev.has(index)) all.delete(index);
                      return all;
                    }
                    const next = new Set(prev);
                    if (next.has(index)) next.delete(index);
                    else next.add(index);
                    return next;
                  });
                }}
                className={`flex w-full items-center justify-between gap-6 py-4 text-left ${
                  res ? "@2xl/page:py-6" : "@2xl/page:py-[27px]"
                } ${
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

              {answer && (
                <Collapse open={isOpen}>
                  <p
                    className={`t-body pb-7 ${
                      res ? "max-w-[672px]" : wide ? "max-w-[723px]" : "max-w-[68ch]"
                    } ${muted}`}
                  >
                    {withRefs(answer)}
                  </p>
                </Collapse>
              )}
            </div>
          );
        })}

        {!res && str(data.buttonLabel) && (
          <div className={`border-t pt-8 ${rule}`}>
            <Pill
              label={str(data.buttonLabel)}
              action={link(data.buttonAction)}
              tone={light ? "outlineDark" : "outline"}
            />
          </div>
        )}
      </div>
    </section>
  );
}

function Newsletter({ data }: SectionProps) {
  /* In the editor the rule is a drawing of a field: there to be
     pointed at and relabelled, not typed into. */
  const inEditor = useInEditor();
  const tone = str(data.background) || "amber";
  const ground = tone === "ink" ? INK : tone === "bone" ? BONE : AMBER;
  const dark = tone === "ink";

  const ink = dark ? "text-white" : "text-slate-900";
  const muted = dark ? "text-white/60" : "text-slate-900/70";

  const [email, setEmail] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [error, setError] = React.useState("");

  const send = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inEditor || sending) return;

    setSending(true);
    setError("");
    try {
      await api.post("/subscribers", {
        email: email.trim(),
        source: "website",
      });
      setDone(true);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "That did not go through. Please try again."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      className="grid gap-8 px-4 py-12 @2xl/page:grid-cols-2 @2xl/page:gap-10 nb-measure @2xl/page:px-10 @2xl/page:py-[50px]"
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
      {done ? (
        <p
          className={`flex items-center t-h3 font-medium ${ink}`}
          role="status"
        >
          You&rsquo;re on the list — thank you.
        </p>
      ) : (
        <form onSubmit={send} className="flex flex-col justify-center gap-4">
          <span
            className={`flex h-[58px] items-center border-b text-base ${
              dark ? "border-white/30" : "border-slate-900/30"
            }`}
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={str(data.placeholder) || "Email address"}
              aria-label={str(data.placeholder) || "Email address"}
              tabIndex={inEditor ? -1 : undefined}
              className={`w-full bg-transparent outline-none ${
                dark
                  ? "text-white placeholder:text-white/50"
                  : "text-slate-900 placeholder:text-slate-900/50"
              } ${inEditor ? "pointer-events-none" : ""}`}
            />
          </span>
          {error && (
            <p
              className={`t-body ${dark ? "text-rose-300" : "text-[#8c1d18]"}`}
              role="alert"
            >
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={sending || inEditor}
            className={`self-end rounded-full disabled:opacity-70 ${
              inEditor ? "pointer-events-none" : ""
            }`}
          >
            <Pill
              label={
                sending ? "Signing up…" : str(data.buttonLabel) || "Subscribe"
              }
              tone={dark ? "amber" : "ink"}
            />
          </button>
        </form>
      )}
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
      className="nb-measure px-4 py-10 @2xl/page:px-10 @2xl/page:py-16"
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
function CardLink({
  label,
  action,
  className = "",
}: {
  label: string;
  action?: LinkValue;
  className?: string;
}) {
  if (!label) return null;
  return (
    <SiteLink
      href={action ? hrefOf(action) : ""}
      className={`inline-flex items-center gap-2 text-base font-medium ${className}`}
    >
      {label}
      <ArrowRight className="h-4 w-4" />
    </SiteLink>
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
                    action={link(row.action)}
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
    <section className="bg-white px-4 py-10 nb-measure @2xl/page:px-10 @7xl/page:py-20">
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
                        action={link(row.action)}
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
  /* The Industrial page's four capabilities: charcoal, four across, and
     a title with nothing under it but the link. */
  const dark = str(data.tone) === "ink";
  const four = str(data.columns) === "four";
  const three = str(data.columns) === "three";
  const button = str(data.buttonLabel);

  /* The Residential how-it-works run: a plain heading with a sentence
     under it, a yellow button, and photo cards with a cream panel. */
  const steps = str(data.style) === "steps";
  const yellow = str(data.buttonTone) === "yellow";

  return (
    <section
      className={`px-4 pb-10 nb-measure @2xl/page:px-6 @2xl/page:pb-12 @5xl/page:px-10 ${
        dark ? "" : "bg-white"
      } ${
        headed
          ? `pt-10 @2xl/page:pt-12 ${
              dark || steps
                ? "@7xl/page:py-[50px]"
                : "@7xl/page:py-[60px]"
            }`
          : "pt-0 @7xl/page:pb-16"
      }`}
      style={dark ? { background: "#181a16" } : undefined}
    >
      <div className={`flex flex-col ${steps ? "gap-6 @2xl/page:gap-8" : "gap-10"}`}>
        <div
          className={`gap-6 @5xl/page:flex-row @5xl/page:items-end @5xl/page:justify-between ${
            headed ? "flex flex-col" : "hidden"
          }`}
        >
          <div
            className={`flex flex-col ${
              steps ? "max-w-[865px] gap-2.5" : "gap-5"
            }`}
          >
            {(!steps || str(data.eyebrow)) && (
              <span
                className="t-tag font-bold"
                style={{ color: dark ? AMBER : "#171813" }}
              >
                {str(data.eyebrow)}
              </span>
            )}
            <Display
              className={`t-h2 font-medium ${
                dark ? "text-white" : "text-[#121212]"
              }`}
            >
              {str(data.heading) || "Untitled heading"}
            </Display>
            {str(data.subheading) && (
              <p
                className={
                  steps
                    ? "t-body text-black/80"
                    : `t-h3 font-medium ${
                        dark ? "text-white/75" : "text-[#121212]/60"
                      }`
                }
              >
                {str(data.subheading)}
              </p>
            )}
          </div>
          {button && (
            <div className="shrink-0">
              <Pill
                label={button}
                action={link(data.buttonAction)}
                tone={
                  yellow ? "yellow" : dark ? "outlineSoft" : "outlineDark"
                }
                padX={yellow ? 7 : 6}
              />
            </div>
          )}
        </div>

        {/* The cards in a row are as tall as the tallest, and each one's
            link sits under its own text, not at the foot of the card — the
            drawing leaves the shorter card's spare room at the bottom. */}
        <div
          className={`grid @2xl/page:grid-cols-2 ${
            four
              ? "gap-4 @5xl/page:grid-cols-4"
              : three
                ? "gap-4 @5xl/page:grid-cols-3 @7xl/page:gap-y-8"
                : "gap-6 @7xl/page:gap-y-10"
          }`}
        >
          {cards.map((row, index) => {
            const photo = ref(row.image);
            const note = str(row.body);
            return (
              <article
                key={index}
                className={`flex flex-col overflow-hidden ${
                  dark
                    ? ""
                    : steps
                      ? "border border-black/10"
                      : "border border-[#92918c]/20"
                } ${itemOutline(index, activeItem)}`}
              >
                <div
                  className={`relative shrink-0 ${
                    dark ? "bg-white/[0.06]" : "bg-slate-900/10"
                  } ${
                    four
                      ? "aspect-[358/240] @2xl/page:aspect-[328/293]"
                      : `${steps ? "h-[280px]" : "h-[240px]"} @2xl/page:h-[280px] ${
                          steps
                            ? "@7xl/page:h-[400px]"
                            : story
                              ? "@7xl/page:h-[393px]"
                              : "@7xl/page:h-[350px]"
                        }`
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

                <div
                  className={`flex grow flex-col ${
                    dark
                      ? "gap-2 border-b border-l border-r border-white/[0.06] bg-white/[0.04] px-4 pb-2 pt-4 @2xl/page:gap-5 @2xl/page:pb-6 @2xl/page:pt-6"
                      : steps
                        ? "gap-6 bg-[#faf7ee] px-4 pb-6 pt-4 @2xl/page:p-6 @7xl/page:h-[184px] @7xl/page:grow-0"
                        : "gap-6 p-6"
                  }`}
                >
                  <div className="flex flex-col gap-4">
                    <h3
                      className={`font-medium ${
                        dark
                          ? "text-lg font-bold leading-[26px] text-white @2xl/page:text-2xl @2xl/page:font-semibold @2xl/page:leading-[31px]"
                          : steps
                            ? "border-b border-black/[0.12] pb-4 text-lg font-semibold leading-[26px] text-[#171714] @2xl/page:text-2xl @2xl/page:leading-7"
                            : story
                            ? "border-b border-black/10 pb-6 text-2xl font-semibold leading-10 tracking-[-1px] text-[#171813] @7xl/page:pb-4"
                            : "t-h3 border-b border-black/10 pb-6 text-[#171813]"
                      }`}
                    >
                      {str(row.title) || "Title"}
                    </h3>
                    {note && (
                      <p
                        className={`t-body ${
                          dark
                            ? "text-white/75"
                            : steps
                              ? "text-[#6f6b62]"
                              : story
                                ? "text-[#171813]/90"
                                : "text-[#171813]"
                        }`}
                      >
                        {note}
                      </p>
                    )}
                  </div>
                  {!story && !steps && (
                    <SiteLink
                      href={hrefOf(link(row.action))}
                      className={`t-tag inline-flex items-center gap-2 font-bold ${
                        dark ? "pt-3" : ""
                      }`}
                      style={{ color: dark ? AMBER : "#171813" }}
                    >
                      {str(row.linkLabel) || "Learn more"}
                      <ArrowRight className="h-4 w-4" />
                    </SiteLink>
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
  const dark = bg === "ink" || bg === "charcoal";
  const tight = str(data.bottomSpace) === "tight";
  /* The service band: fifty above and below rather than a hundred, the
     line under the heading running the whole measure instead of
     stopping at 821, and twenty-four under the eyebrow against twenty
     under the heading. That is how Heavy Lift and Installation sets
     the three bands it repeats. */
  const band = str(data.variant) === "band";
  const headingTags = rows(data.tags);

  /* A page title: centred on white with a rule under it. */
  if (str(data.align) === "center") {
    return (
      <section
        className="flex flex-col items-center gap-4 border-b border-black/[0.16] bg-white px-4 pb-10 pt-10 text-center @2xl/page:gap-[13px] @2xl/page:px-6 @2xl/page:pt-8 nb-measure @2xl/page:px-10 @7xl/page:pb-[50px] @7xl/page:pt-[47px]"
      >
        <Display className="t-h2 whitespace-pre-line font-medium text-black">
          {str(data.heading) || "Untitled heading"}
        </Display>
        {str(data.subheading) && (
          <p className="max-w-[553px] text-base leading-6 text-[#121212]/80 @2xl/page:text-xl @2xl/page:leading-[30px]">
            {str(data.subheading)}
          </p>
        )}
      </section>
    );
  }

  return (
    <section
      className={`px-4 pt-10 nb-measure @2xl/page:px-10 @2xl/page:pt-12 ${
        band
          ? "pb-10 @7xl/page:pb-[50px] @7xl/page:pt-[50px]"
          : dark
            ? "pb-6 @7xl/page:pb-6 @7xl/page:pt-[100px]"
            : tight
              ? "pb-8 @7xl/page:pb-12 @7xl/page:pt-16"
              : "pb-8 @7xl/page:pb-10 @7xl/page:pt-[80px]"
      }`}
      style={{
        background:
          bg === "charcoal"
            ? "#171813"
            : dark
              ? "#1c1e1a"
              : bg === "white"
                ? "#ffffff"
                : "#f4f1e9",
      }}
    >
      <div className={`flex flex-col ${band ? "gap-5" : "gap-4"}`}>
        <div className={band ? "flex flex-col gap-6" : "contents"}>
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
        </div>
        {headingTags.length > 0 && (
          /* The row of categories under a band heading, as the
             Partnerships drawing sets it: pills at 56 with a half-white
             hairline, 16 between them, and 40 under the heading — the
             20 this band already leaves, and 20 more. */
          <div className="mt-1 flex flex-wrap gap-2 @2xl/page:gap-4 @7xl/page:mt-5">
            {headingTags.map((tag, index) => {
              const label = str(tag.label);
              const href = hrefOf(link(tag.href));
              const shape =
                "inline-flex h-14 items-center rounded-full border border-white/50 px-6 text-base font-medium capitalize leading-[1.5] text-white transition-colors hover:border-white hover:bg-white/10";
              return href ? (
                <SiteLink key={index} href={href} className={shape}>
                  {label}
                </SiteLink>
              ) : (
                <span key={index} className={shape}>
                  {label}
                </span>
              );
            })}
          </div>
        )}
        {str(data.subheading) && (
          <p
            className={
              band
                ? "t-body text-white/75"
                : `max-w-[821px] text-xl leading-[30px] ${
                    dark ? "text-white/70" : "text-black/70"
                  }`
            }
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
      className="flex flex-col gap-10 px-4 py-10 nb-measure @2xl/page:px-10 @7xl/page:py-[100px]"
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
      className="flex flex-col gap-10 px-4 py-10 nb-measure @2xl/page:px-10 @7xl/page:py-[100px]"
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
      className="flex flex-col gap-10 px-4 py-10 nb-measure @2xl/page:px-10 @7xl/page:py-[100px]"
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

/**
 * A project told in one band: its name, a few lines and a button, with
 * the figures that size it laid out in a ruled strip underneath.
 */
function ProjectSpotlight({ data, activeItem = null }: SectionProps) {
  const figures = rows(data.figures);

  return (
    <section
      className="px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-12 @7xl/page:py-[50px]"
      style={{ background: "#f4f1e9" }}
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4 @2xl/page:gap-6 @5xl/page:flex-row @5xl/page:items-center @5xl/page:gap-[54px]">
          <div className="flex min-w-0 flex-col gap-5 @5xl/page:flex-1">
            {str(data.eyebrow) && (
              <span className="t-tag font-bold text-[#171813]">
                {str(data.eyebrow)}
              </span>
            )}
            <Display className="t-h2 font-medium @2xl/page:whitespace-pre-line text-[#171813]">
              {str(data.heading) || "Untitled heading"}
            </Display>
          </div>
          <div
            className={`flex flex-col gap-4 @5xl/page:shrink-0 ${
              str(data.bodyWidth) === "narrow"
                ? "@5xl/page:w-[462px]"
                : "@5xl/page:w-[577px]"
            }`}
          >
            {str(data.body) && (
              <p className="max-w-[576px] t-body text-black/60">
                {str(data.body)}
              </p>
            )}
            {str(data.buttonLabel) && (
              <div className="@max-2xl/page:pt-2">
                <Pill
                  label={str(data.buttonLabel)}
                  action={link(data.buttonAction)}
                  tone="yellow"
                  padX={7}
                />
              </div>
            )}
          </div>
        </div>

        {figures.length > 0 && (
          <div className="grid grid-cols-2 @5xl/page:grid-cols-4">
            {figures.map((row, index) => (
              <div
                key={index}
                className={`flex flex-col border-y-[0.5px] border-l-[0.5px] border-black/30 py-4 pl-4 pr-3 gap-1 @2xl/page:p-5 @2xl/page:gap-2 ${itemOutline(index, activeItem)}`}
              >
                <span className="text-sm leading-5 text-black @2xl/page:leading-[normal]">
                  {str(row.label)}
                </span>
                <span className="text-[22px] font-medium leading-8 tracking-[-0.7px] text-black @2xl/page:text-[26px] @2xl/page:leading-10 @2xl/page:tracking-[-1px] @7xl/page:text-[32px] @7xl/page:leading-[48px]">
                  {str(row.value)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * A photograph on one half and a yellow panel on the other, holding a
 * heading, a line, a short checklist and the button that follows from it.
 */
/** A still from a film, a play button, and a row of figures under it. */
function FilmStats({ data, activeItem = null }: SectionProps) {
  const stats = rows(data.stats);
  const href = hrefOf(link(data.playAction));

  return (
    <section id="film" className="bg-[#171813]">
      <div className="flex flex-col overflow-hidden bg-[#1c1e1a] @7xl/page:h-[665px]">
        <div className="relative h-[320px] bg-[#1c1e1a] @2xl/page:h-[440px] @7xl/page:h-[504px]">
          <Cover image={ref(data.image)} />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0a0e0b]/0 from-[40%] to-[#0a0e0b]/75" />
          <div className="absolute inset-0 flex items-end justify-between p-4 @2xl/page:p-10">
            <div className="flex flex-col gap-1 @2xl/page:gap-4">
              {str(data.kicker) && (
                <span className="t-tag font-bold text-[#ffaf00]">
                  {str(data.kicker)}
                </span>
              )}
              <p className="text-[22px] font-medium leading-8 tracking-[-0.7px] text-white @2xl/page:text-2xl @2xl/page:leading-9 @2xl/page:tracking-[-1px] @7xl/page:text-[32px] @7xl/page:leading-[48px]">
                {str(data.title)}
              </p>
            </div>
            {str(data.durationLabel) && (
              <span className="flex items-center gap-2 text-[13px] leading-[20.8px] text-[#cbcabf]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/seed/residential/project/icon-clock.svg"
                  alt=""
                  className="h-4 w-4"
                />
                {str(data.durationLabel)}
              </span>
            )}
          </div>
          <SiteLink
            href={href}
            aria-label="Play the film"
            className="absolute left-1/2 top-1/2 flex h-[72px] w-[72px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#ffaf00] shadow-[0_0_0_10.5px_rgba(255,255,255,0.15)] @2xl/page:h-24 @2xl/page:w-24 @2xl/page:shadow-[0_0_0_14px_rgba(255,255,255,0.15)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/seed/residential/project/icon-play.svg"
              alt=""
              className="h-[30px] w-[30px] @2xl/page:h-10 @2xl/page:w-10"
            />
          </SiteLink>
        </div>

        <div className="order-first grid grid-cols-2 border border-white/[0.16] @2xl/page:order-none @2xl/page:gap-y-8 @2xl/page:border-0 @2xl/page:px-10 @2xl/page:py-8 @5xl/page:flex @5xl/page:h-[161px] @5xl/page:items-center @5xl/page:gap-10 @5xl/page:py-0">
          {stats.map((stat, index) => (
            <React.Fragment key={index}>
              {index > 0 && (
                <span
                  aria-hidden
                  className="hidden h-full w-px shrink-0 bg-white/20 @5xl/page:block"
                />
              )}
              <div
                className={`flex min-w-0 flex-1 flex-col gap-1 py-4 pl-4 pr-3 @2xl/page:gap-4 @2xl/page:p-0 ${index % 2 === 1 ? "border-l border-white/[0.16] @2xl/page:border-0" : ""} ${index >= 2 ? "border-t border-white/[0.16] @2xl/page:border-0" : ""} ${itemOutline(
                  index,
                  activeItem,
                )}`}
              >
                <span className="text-base uppercase leading-6 text-[#ffaf00] @2xl/page:leading-[22px] @2xl/page:tracking-[0.04em]">
                  {str(stat.label)}
                </span>
                <span className="text-[22px] font-medium leading-8 tracking-[-0.7px] text-white @2xl/page:text-2xl @2xl/page:leading-9 @2xl/page:tracking-[-1px] @7xl/page:text-[32px] @7xl/page:leading-[48px]">
                  {str(stat.value)}
                </span>
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}

/** A panel of text beside a photograph, in one of three moods. */
function StorySplit({ data, activeItem = null }: SectionProps) {
  const tone = str(data.tone) || "cream";
  const first = imageFirst(data);
  const chips = rows(data.chips).filter((c) => str(c.label));
  const route = rows(data.route).filter((c) => str(c.label));
  const ink = tone === "ink";

  const ground = tone === "sage" ? "#d9ddd2" : ink ? "#1c1e1a" : "#f4f1e9";

  return (
    <section className="nb-measure-split grid @2xl/page:grid-cols-2 @7xl/page:h-[527px]">
      <div
        className={`flex flex-col justify-center px-4 py-8 nb-measure @2xl/page:px-10 @2xl/page:py-12 @7xl/page:p-[60px] ${
          tone === "cream" ? "gap-4 @2xl/page:gap-[30px]" : "gap-4 @2xl/page:gap-14"
        } ${first ? "@2xl/page:order-2" : ""}`}
        style={{ background: ground }}
      >
        {tone === "cream" ? (
          <>
            <div className="flex flex-col gap-4">
              <Display className="t-h2 whitespace-pre-line font-medium text-[#121212]">
                {str(data.heading) || "Untitled heading"}
              </Display>
              {chips.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {chips.map((chip, i) => (
                    <span
                      key={i}
                      className="rounded-[30px] border border-[#171813]/10 bg-[#f5ebd4] px-4 py-2 t-body text-[#121212]"
                    >
                      {str(chip.label)}
                    </span>
                  ))}
                </div>
              )}
            </div>
            {str(data.body) && (
              <p className="max-w-[575px] text-base leading-6 text-[#121212]/80 @2xl/page:text-xl @2xl/page:leading-[30px]">
                {str(data.body)}
              </p>
            )}
          </>
        ) : (
          <>
            <div className={`flex flex-col ${ink ? "gap-4" : "gap-4 @2xl/page:gap-5"}`}>
              <Display
                className={`t-h2 whitespace-pre-line font-medium ${
                  ink ? "text-white" : "text-[#121212]"
                }`}
              >
                {str(data.heading) || "Untitled heading"}
              </Display>
              {str(data.body) && (
                <p
                  className={`${
                    ink
                      ? "t-body text-white/80"
                      : "text-base leading-6 text-[#121212]/80 @2xl/page:text-xl @2xl/page:leading-[30px]"
                  }`}
                >
                  {str(data.body)}
                </p>
              )}
            </div>

            {tone === "sage" && route.length > 0 && (
              <div className="flex flex-col pt-2 @2xl/page:hidden">
                {route.map((stop, i) => {
                  const end = i === 0 || i === route.length - 1;
                  return (
                    <React.Fragment key={i}>
                      <div
                        className={`flex items-center gap-3 ${itemOutline(i, activeItem)}`}
                      >
                        <span
                          aria-hidden
                          className={`h-5 w-5 shrink-0 rounded-full border border-[#121212] ${
                            end ? "bg-[#252723]" : "border-2 bg-transparent"
                          }`}
                        />
                        <span className="t-body text-[#121212]">
                          {str(stop.label)}
                        </span>
                      </div>
                      {i < route.length - 1 && (
                        <span
                          aria-hidden
                          className="relative ml-[10px] block h-7 w-px bg-[#121212] after:absolute after:-left-[3px] after:bottom-0 after:h-[7px] after:w-[7px] after:rotate-45 after:border-b after:border-r after:border-[#121212]"
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            )}

            {tone === "sage" && route.length > 0 && (
              <div className="hidden gap-2 @2xl/page:flex">
                {route.map((stop, i) => {
                  const end = i === 0 || i === route.length - 1;
                  return (
                    <div
                      key={i}
                      className={`flex min-w-0 flex-col gap-2 ${
                        i === route.length - 1 ? "" : "flex-1"
                      } ${itemOutline(i, activeItem)}`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden
                          className={`h-5 w-5 shrink-0 rounded-full border border-[#121212] ${
                            end ? "bg-[#252723]" : "border-2 bg-transparent"
                          }`}
                        />
                        {i < route.length - 1 && (
                          <span
                            aria-hidden
                            className="relative h-px flex-1 bg-[#121212] after:absolute after:-top-[3px] after:right-0 after:h-[7px] after:w-[7px] after:rotate-45 after:border-r after:border-t after:border-[#121212]"
                          />
                        )}
                      </div>
                      <span className="t-body text-[#121212] @2xl/page:whitespace-nowrap">
                        {str(stop.label)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {ink && (
              <div className="flex items-center gap-2 pt-2 @2xl/page:flex-wrap @2xl/page:gap-4 @2xl/page:pt-0 @5xl/page:flex-nowrap">
                <div className="flex min-w-0 flex-1 flex-col bg-white/5 px-3 py-4 text-white @2xl/page:gap-2 @2xl/page:p-6">
                  <span className="t-tag min-h-9 font-bold opacity-40 @2xl/page:min-h-0">
                    {str(data.beforeLabel)}
                  </span>
                  <Display className="t-h2 font-medium @max-2xl/page:text-[30px]! @max-2xl/page:leading-[34px]!">
                    {str(data.beforeValue)}
                  </Display>
                </div>
                <span className="text-[32px] font-medium leading-8 tracking-[-1px] text-[#ffaf00] @2xl/page:leading-[48px]">
                  →
                </span>
                <div className="flex min-w-0 flex-1 flex-col bg-[#ffaf00] px-3 py-4 text-[#121212] @2xl/page:gap-2 @2xl/page:p-6">
                  <span className="t-tag min-h-9 font-bold @2xl/page:min-h-0">{str(data.afterLabel)}</span>
                  <Display className="t-h2 font-medium @max-2xl/page:text-[30px]! @max-2xl/page:leading-[34px]!">
                    {str(data.afterValue)}
                  </Display>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <Photo
        image={ref(data.image)}
        minHeight="min-h-[260px]"
        className={first ? "@2xl/page:order-1" : ""}
      />
    </section>
  );
}

/** A full-width photograph under a dark wash with a centred call to action. */
function PhotoCta({ data }: SectionProps) {
  return (
    <section className="relative isolate flex min-h-[420px] items-center justify-center overflow-hidden bg-[#171813] px-4 py-10 @2xl/page:px-6 @2xl/page:py-16 @7xl/page:h-[587px]">
      <Cover image={ref(data.image)} />
      <div className="absolute inset-0 bg-black/[0.56]" />
      <div className="relative flex w-full max-w-[822px] flex-col items-center gap-10 text-center text-white">
        <div className="flex flex-col gap-6">
          <Display className="t-h2 whitespace-pre-line font-medium">
            {str(data.heading) || "Untitled heading"}
          </Display>
          {str(data.body) && <p className="t-body">{str(data.body)}</p>}
        </div>
        <Pill
          label={str(data.buttonLabel)}
          action={link(data.buttonAction)}
          tone="amber"
          padX={6}
          gap={5}
        />
      </div>
    </section>
  );
}

/** A dialable number from how it is written: vanity letters become keypad digits. */
const phoneDigits = (value: string) =>
  value
    .replace(/\(.*?\)/g, "")
    .replace(/[a-z]/gi, (c) => "22233344455566677778889999"[c.toUpperCase().charCodeAt(0) - 65])
    .replace(/[^\d+]/g, "");

/** Yellow panel of phone numbers and an address, with a photograph beside it. */
function ContactPanel({ data, activeItem = null }: SectionProps) {
  const lines = rows(data.lines);
  const photo = <Cover image={ref(data.image)} />;
  /* The Industrial drawing sets this panel on black: the rows stack
     flush against each other, the first one on yellow and the last on a
     wash of it, and the rules between them are white rather than black.
     The Residential drawing puts the same rows on yellow, spaced. */
  const ink = str(data.tone) === "ink";

  return (
    <section
      className={`flex flex-col @5xl/page:flex-row ${
        imageFirst(data) ? "@5xl/page:flex-row-reverse" : ""
      }`}
    >
      <div
        /* Half the page each on black, which is how that drawing cuts
           it; left to itself the text side takes the wider share. */
        className={`flex flex-1 flex-col justify-center gap-6 px-4 py-10 @2xl/page:p-10 ${
          ink
            ? "bg-[#121212] @5xl/page:basis-1/2 @7xl/page:px-10 @7xl/page:py-[60px]"
            : "bg-[#ffaf00] @2xl/page:gap-10 @7xl/page:p-[60px]"
        }`}
      >
        <Display
          className={`t-h2 font-medium ${ink ? "text-white" : "text-[#171813]"}`}
        >
          {str(data.heading) || "Untitled heading"}
        </Display>
        <ul className={`flex flex-col ${ink ? "" : "@2xl/page:gap-4"}`}>
          {lines.map((line, index) => {
            const email = str(line.kind) === "email";
            const value = str(line.value);
            const big = line.featured === true;
            const icon = ref(line.icon);
            return (
              <li
                key={index}
                className={`${
                  ink
                    ? big
                      ? "bg-[#ffb81c] px-5 py-4 @7xl/page:h-[94px]"
                      : email
                        ? "bg-[#ffaf00]/[0.14] px-5 py-4"
                        : "border-b border-white/[0.08] px-5 py-5"
                    : "border-b border-black/20 py-4 @2xl/page:py-0 @2xl/page:pb-5"
                } ${itemOutline(index, activeItem)}`}
              >
                <SiteLink
                  href={
                    value
                      ? email
                        ? `mailto:${value}`
                        : `tel:${phoneDigits(value)}`
                      : ""
                  }
                  className={`flex items-center gap-4 ${
                    ink && email ? "justify-start" : "justify-between"
                  }`}
                >
                  {/* On black the email row leads with its icon; every
                      other row keeps it at the far right. */}
                  {ink && email && icon?.url && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={fileUrl(icon.url)}
                      alt=""
                      className="h-6 w-6 shrink-0"
                    />
                  )}
                  <span
                    className={`flex min-w-0 flex-col ${ink && !big ? "gap-1" : "gap-1"}`}
                  >
                    <span
                      className={`t-body ${
                        ink
                          ? big
                            ? "text-[#121212]"
                            : "text-white/70"
                          : "text-[#171813]/70"
                      }`}
                    >
                      {str(line.label)}
                    </span>
                    <span
                      className={
                        big
                          ? `font-site text-[22px] font-medium leading-7 @2xl/page:text-2xl @2xl/page:leading-8 @7xl/page:text-[32px] @7xl/page:leading-[56px] ${
                              ink ? "text-[#121212]" : "text-[#121212]"
                            }`
                          : `break-words font-site ${
                              ink
                                ? "text-xl font-medium leading-6 text-white"
                                : "text-lg font-bold leading-[26px] text-[#171813] @2xl/page:text-xl @2xl/page:font-semibold @2xl/page:leading-7"
                            }`
                      }
                    >
                      {value}
                    </span>
                  </span>
                  {!(ink && email) && icon?.url && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={fileUrl(icon.url)}
                      alt=""
                      className="h-6 w-6 shrink-0"
                    />
                  )}
                </SiteLink>
              </li>
            );
          })}
        </ul>
      </div>
      <div
        className={`relative min-h-[280px] flex-1 overflow-hidden @2xl/page:min-h-[320px] ${
          ink
            ? "bg-[#121212] @5xl/page:basis-1/2 @7xl/page:min-h-[664px]"
            : "bg-[#ffaf00] @7xl/page:min-h-[706px]"
        }`}
      >
        {photo}
      </div>
    </section>
  );
}

/** A centred heading over cards of a photo, a name and a few facts each. */
function SpotlightCards({ data, activeItem = null }: SectionProps) {
  const cards = rows(data.cards);
  return (
    <section className="flex flex-col items-center gap-6 bg-white px-4 py-10 nb-measure @2xl/page:gap-10 @2xl/page:px-10 @7xl/page:py-[50px]">
      <Display className="t-h2 text-center font-medium text-[#121212]">
        {str(data.heading) || "Untitled heading"}
      </Display>
      <div className="grid w-full gap-4 @2xl/page:grid-cols-2 @2xl/page:gap-6 @5xl/page:grid-cols-3">
        {cards.map((card, index) => {
          const image = ref(card.image);
          const facts = rows(card.facts);
          return (
            <article
              key={index}
              className={`flex flex-col overflow-hidden border border-[#92918c] bg-[#faf7ee] ${itemOutline(
                index,
                activeItem,
              )}`}
            >
              <Photo image={image} minHeight="min-h-[240px] @2xl/page:min-h-[220px] @7xl/page:h-[300px]" />
              <div className="flex flex-1 flex-col gap-4 px-4 py-5 @2xl/page:gap-3 @2xl/page:px-6 @2xl/page:pb-[12px] @2xl/page:pt-6">
                <div className="flex flex-col gap-1 @2xl/page:gap-2">
                  {str(card.eyebrow) && (
                    <span className="text-xs font-medium uppercase leading-[18px] tracking-[2.25px] text-[#252723] @2xl/page:text-[10px] @2xl/page:leading-[14px] @2xl/page:tracking-[2px]">
                      {str(card.eyebrow)}
                    </span>
                  )}
                  <span className="text-[22px] font-semibold leading-8 tracking-[-0.7px] text-[#121212] @2xl/page:text-[28px] @2xl/page:leading-[30px] @2xl/page:tracking-[-1px]">
                    {str(card.title)}
                  </span>
                </div>
                <div className="flex flex-col gap-4 @2xl/page:gap-3 @2xl/page:border-t @2xl/page:border-[#eee] @2xl/page:py-3">
                  {facts.map((fact, i) => (
                    <div
                      key={i}
                      className={`flex flex-col gap-1 border-t border-[#eee] pt-3 @2xl/page:border-t-0 @2xl/page:pt-0 ${
                        i < facts.length - 1 ? "@2xl/page:border-b" : ""
                      } ${i === 0 && facts.length > 1 ? "@2xl/page:pb-1.5" : ""}`}
                    >
                      <span className="t-body text-[#121212]/70">
                        {str(fact.label)}
                      </span>
                      <span className="text-lg font-bold leading-[26px] text-[#121212] @2xl/page:text-xl @2xl/page:font-semibold @2xl/page:leading-7">
                        {str(fact.value)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/** A dark band with a featured story; several stories make a slider. */
function FeaturedMoves({ data, activeItem = null }: SectionProps) {
  const slides = rows(data.slides);
  const [picked, setPicked] = React.useState(0);
  const current = Math.min(activeItem ?? picked, Math.max(slides.length - 1, 0));
  const slide = slides[current] ?? {};

  return (
    <section className="bg-black px-4 py-10 nb-measure @2xl/page:px-10 @7xl/page:flex @7xl/page:min-h-[665px] @7xl/page:items-center @7xl/page:py-[25px]">
      <div className="grid w-full items-center gap-6 @2xl/page:gap-8 @5xl/page:grid-cols-[minmax(0,1fr)_minmax(0,760px)] @5xl/page:gap-0">
        <div className="flex flex-col gap-6 @2xl/page:gap-10 @2xl/page:p-6 @7xl/page:gap-[41px] @7xl/page:p-[60px]">
          <div className="flex flex-col gap-4">
            {str(data.eyebrow) && (
              <span className="t-tag font-bold text-white">
                {str(data.eyebrow)}
              </span>
            )}
            <Display className="whitespace-pre-line t-h2 font-medium text-white">
              {str(slide.heading) || "Untitled heading"}
            </Display>
            {str(slide.body) && (
              <p className="text-base leading-6 text-white/80 @2xl/page:text-xl @2xl/page:leading-[30px]">
                {str(slide.body)}
              </p>
            )}
          </div>
          <div>
            <Pill
              label={str(slide.buttonLabel)}
              action={link(slide.action)}
              tone="amber"
              padX={6}
              gap={5}
            />
          </div>
          {slides.length > 1 && (
            <div className="flex gap-2.5">
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Story ${i + 1}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setPicked(i);
                  }}
                  className={`h-[13px] rounded-full border-2 border-[#ffaf00] ${
                    i === current ? "w-[13px] bg-[#ffaf00]" : "w-3"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
        <div
          className={`relative order-first h-60 w-full border-[6px] border-[#ffaf00] bg-[#171813] @2xl/page:h-auto @2xl/page:aspect-[760/521] @5xl/page:order-last ${itemOutline(
            current,
            activeItem,
          )}`}
        >
          <Cover image={ref(slide.image)} />
        </div>
      </div>
    </section>
  );
}

/** Photo cards for each move, with two filters and a Load more button. */
function LegacyGrid({ data, activeItem = null }: SectionProps) {
  const moves = rows(data.moves);
  const step = Number(str(data.perPage)) || 3;
  const [shown, setShown] = React.useState(step);
  const [type, setType] = React.useState("");
  const [place, setPlace] = React.useState("");
  const [openMenu, setOpenMenu] = React.useState<"type" | "place" | null>(null);

  const options = (field: string) =>
    Array.from(new Set(moves.map((m) => str(m[field])).filter(Boolean)));

  const visible = moves.filter(
    (m) =>
      (!type || str(m.moveType) === type) &&
      (!place || str(m.location) === place),
  );

  const filters = [
    { id: "type" as const, label: str(data.typeLabel), field: "moveType", value: type, set: setType },
    { id: "place" as const, label: str(data.locationLabel), field: "location", value: place, set: setPlace },
  ].filter((f) => f.label && options(f.field).length > 0);

  return (
    <section className="bg-white px-4 py-10 nb-measure @2xl/page:py-12 @2xl/page:px-10 @7xl/page:py-[60px]">
      <div className="flex flex-col gap-6 @2xl/page:gap-10">
        <div className="flex flex-col gap-6 @2xl/page:gap-4 @5xl/page:flex-row @5xl/page:items-center @5xl/page:justify-between">
          <div className="flex flex-col gap-4">
            {str(data.eyebrow) && (
              <span className="t-tag font-bold text-[#121212]">
                {str(data.eyebrow)}
              </span>
            )}
            <Display className="t-h2 whitespace-pre-line font-medium text-[#121212]">
              {str(data.heading) || "Untitled heading"}
            </Display>
          </div>
          {filters.length > 0 && (
            <div className="flex flex-wrap gap-2 @2xl/page:gap-3">
              {filters.map((f) => (
                <div key={f.id} className="relative">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenMenu(openMenu === f.id ? null : f.id);
                    }}
                    className="flex h-[50px] cursor-pointer items-center gap-3 rounded-full @2xl/page:gap-4 border border-[#121212]/50 px-6 @2xl/page:h-14 text-base font-medium text-[#121212]"
                  >
                    {f.value || f.label}
                    <span aria-hidden className="text-xs">▾</span>
                  </button>
                  {openMenu === f.id && (
                    <ul className="absolute right-0 z-20 mt-2 min-w-full whitespace-nowrap border border-black/15 bg-white py-2 shadow-lg">
                      {["", ...options(f.field)].map((option) => (
                        <li key={option || "all"}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              f.set(option);
                              setShown(step);
                              setOpenMenu(null);
                            }}
                            className="block w-full px-5 py-2 text-left text-base hover:bg-[#f4f1e9]"
                          >
                            {option || `All ${f.label.toLowerCase()}`}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col items-center gap-6 @2xl/page:gap-10">
          <div className="grid w-full gap-4 @2xl/page:gap-6 @2xl/page:grid-cols-2 @5xl/page:grid-cols-3">
            {visible.slice(0, shown).map((move) => {
              const index = moves.indexOf(move);
              const href = hrefOf(link(move.action));
              const card = (
                <>
                  <div className="relative h-[320px] shrink-0 bg-[#171813] @2xl/page:h-[300px] @7xl/page:h-[422px]">
                    <Cover image={ref(move.image)} />
                    {move.spotlight === true && (
                      <span className="absolute left-6 top-6 rounded-[30px] border border-white/10 bg-[#ffaf00] px-4 py-2 text-base font-medium leading-6 text-black">
                        Spotlight
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 items-center px-4 py-5 @2xl/page:px-6 @2xl/page:py-4">
                    <p className="text-lg font-semibold leading-[26px] text-[#121212] @2xl/page:text-xl @2xl/page:leading-7">
                      {str(move.title) || "Move"}
                    </p>
                  </div>
                </>
              );
              const cls = `flex flex-col overflow-hidden border border-[#92918c] bg-[#f4f1e9] @7xl/page:h-[505px] ${itemOutline(index, activeItem)}`;
              return href ? (
                <a key={index} href={href} className={cls}>
                  {card}
                </a>
              ) : (
                <div key={index} className={cls}>
                  {card}
                </div>
              );
            })}
          </div>

          {visible.length === 0 && (
            <p className="t-body text-black/60">No moves match those filters.</p>
          )}

          {visible.length > shown && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShown((n) => n + step);
              }}
              className={`flex h-14 cursor-pointer items-center gap-5 rounded-full px-6 text-base font-medium ${
                str(data.loadMoreStyle) === "outline"
                  ? "border border-[#181818] text-[#181818]"
                  : "bg-[#ffaf00] text-black"
              }`}
            >
              {str(data.loadMoreLabel) || "Load More Moves"}
              {str(data.loadMoreStyle) !== "outline" && (
                <span aria-hidden>→</span>
              )}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/** A heading and paragraph beside a pair of photo cards. */
function IntroCards({ data, activeItem = null }: SectionProps) {
  const cards = rows(data.cards);

  return (
    <section className="bg-white px-4 py-10 nb-measure @2xl/page:px-10 @2xl/page:py-12 @7xl/page:py-[50px]">
      <div className="grid gap-6 @2xl/page:gap-8 @5xl/page:grid-cols-[457px_minmax(0,1fr)] @7xl/page:gap-10">
        <div className="flex flex-col gap-4 @2xl/page:gap-2">
          {str(data.eyebrow) && (
            <span className="t-tag font-bold text-[#ffaf00]">
              {str(data.eyebrow)}
            </span>
          )}
          <Display className="whitespace-pre-line text-[30px] font-medium leading-[34px] text-[#121212] @2xl/page:text-[40px] @2xl/page:leading-[1.1] @7xl/page:text-[58px] @7xl/page:leading-[70.56px]">
            {str(data.heading) || "Untitled heading"}
          </Display>
          {str(data.body) && (
            <p className="t-body text-black/70">{str(data.body)}</p>
          )}
        </div>

        <div className="grid gap-4 @2xl/page:grid-cols-2 @7xl/page:grid-cols-[409px_409px]">
          {cards.map((card, index) => (
            <article
              key={index}
              className={`flex flex-col overflow-hidden border border-black/10 ${itemOutline(
                index,
                activeItem,
              )}`}
            >
              <div className="relative h-[280px] bg-[#171813] @2xl/page:h-[220px] @7xl/page:h-[279px]">
                <Cover image={ref(card.image)} />
              </div>
              <div className="flex flex-col gap-4 bg-[#faf7ee] px-4 pb-6 pt-4 @2xl/page:p-6 @7xl/page:h-[171px]">
                <p className="border-b border-black/[0.12] pb-4 text-lg font-semibold leading-[26px] text-[#171714] @2xl/page:text-2xl @2xl/page:leading-7">
                  {str(card.title) || "Card title"}
                </p>
                <p className="t-body text-[#6f6b62]">{str(card.body)}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ChecklistPanel({ data, activeItem = null }: SectionProps) {
  const image = ref(data.image);
  const items = rows(data.items);

  return (
    <section className="grid @2xl/page:grid-cols-2 @7xl/page:min-h-[832px]">
      <div className="relative order-last min-h-[260px] bg-[#171813] @2xl/page:order-none @2xl/page:min-h-0">
        <Cover image={image} />
      </div>
      <div className="flex flex-col gap-4 bg-[#ffb81c] px-4 py-8 @2xl/page:gap-5 @2xl/page:px-10 @2xl/page:py-12 @7xl/page:py-[50px]">
        <div className="flex flex-col gap-4 @2xl/page:gap-2.5">
          <Display className="t-h2 @2xl/page:whitespace-pre-line font-medium text-black">
            {str(data.heading) || "Untitled heading"}
          </Display>
          {str(data.body) && (
            <p className="max-w-[486px] t-body @2xl/page:pt-3 text-black/60">
              {str(data.body)}
            </p>
          )}
        </div>

        {items.length > 0 && (
          <ul className="flex flex-col gap-3 @2xl/page:gap-4">
            {items.map((row, index) => (
              <li
                key={index}
                className={`flex items-start gap-2 border-b border-black/10 pb-3 @2xl/page:items-center @2xl/page:pb-4 ${itemOutline(index, activeItem)}`}
              >
                <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-black @2xl/page:mt-0" />
                <span className="t-body font-medium text-black/80">
                  {str(row.text)}
                </span>
              </li>
            ))}
          </ul>
        )}

        {str(data.buttonLabel) && (
          <div className="@max-2xl/page:pt-2">
            <Pill
              label={str(data.buttonLabel)}
              action={link(data.buttonAction)}
              tone="ink"
              className="!bg-black"
              padX={7}
            />
          </div>
        )}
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
  project_spotlight: ProjectSpotlight,
  checklist_panel: ChecklistPanel,
  intro_cards: IntroCards,
  featured_moves: FeaturedMoves,
  film_stats: FilmStats,
  story_split: StorySplit,
  photo_cta: PhotoCta,
  contact_panel: ContactPanel,
  spotlight_cards: SpotlightCards,
  offer_form: OfferForm,
  legacy_grid: LegacyGrid,

  listings_search: ListingsSearch,
  featured_homes: FeaturedHomes,
  project_grid: ProjectGrid,
  project_hero: ProjectHero,
  project_overview: ProjectOverview,
  project_challenge: ProjectChallenge,
  project_stats: ProjectStats,
  project_gallery: ProjectGallery,
  home_summary: HomeSummary,
  home_video: HomeVideo,
  home_about: HomeAbout,
  home_location: HomeLocation,
  home_cta: HomeCta,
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
