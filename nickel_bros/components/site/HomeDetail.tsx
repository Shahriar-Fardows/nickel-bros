"use client";

import React, { useEffect, useState } from "react";
import { MapPin, Printer, X } from "lucide-react";

import { fileUrl } from "@/lib/api";
import { FileRef, House, formatMoney, text as localText } from "@/lib/types";

/**
 * The home-details page, drawn from one house.
 *
 * Each export is one section of the page, and each takes the house it is
 * drawn for (or none, in the editor with nothing to preview, where the
 * placeholders stand in). The words that are the same on every home —
 * headings, button labels, the price note — arrive as props from the
 * stored section; everything about the house itself comes off the record.
 */

const CREAM = "#f7f4ee";
const AMBER = "#ffaf00";
const GOLD = "#ffb81c";
const INK = "#171813";
const MUTED = "#6f6b62";

type Link = { label: string; href: string };

const plain = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

const where = (house: House | null) =>
  [house?.currentLocation?.city, house?.currentLocation?.province]
    .filter(Boolean)
    .join(", ");

/** "Ref" is stored as a custom field, since it is the office's own number. */
const refOf = (house: House | null) =>
  house?.customFields?.find((f) => /^ref/i.test(f.label))?.value ?? "";

const STATUS: Record<string, string> = {
  available: "Available",
  reserved: "Reserved",
  sold: "Sold",
  moved: "Moved",
};

const tagsOf = (house: House | null): string[] => {
  if (!house) return [];
  const banner =
    typeof house.bannerTag === "string"
      ? house.bannerTag
      : (house.bannerTag as { label?: string } | undefined)?.label;
  return [banner, ...(house.tags ?? [])].filter((t): t is string => !!t).slice(0, 3);
};

function Button({
  link,
  tone,
  children,
}: {
  link?: Link;
  tone: "amber" | "ink";
  children?: React.ReactNode;
}) {
  if (!link?.label) return null;
  const cls = `flex h-[52px] w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold @2xl/page:h-14 ${
    tone === "amber" ? "bg-[#ffaf00] text-[#171813]" : "bg-[#171813] text-white"
  }`;
  return link.href ? (
    <a href={link.href} className={cls}>
      {children}
      {link.label}
    </a>
  ) : (
    <span className={cls}>
      {children}
      {link.label}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Gallery                                                              */
/* ------------------------------------------------------------------ */

function Lightbox({
  photos,
  start,
  onClose,
}: {
  photos: FileRef[];
  start: number;
  onClose: () => void;
}) {
  const [current, setCurrent] = useState(start);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setCurrent((i) => (i + 1) % photos.length);
      if (e.key === "ArrowLeft")
        setCurrent((i) => (i - 1 + photos.length) % photos.length);
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [photos.length, onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Images"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-full w-full max-w-[1360px] flex-col gap-4 overflow-y-auto overflow-x-hidden bg-white p-4 @2xl/page:flex-row-reverse @2xl/page:gap-6 @2xl/page:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#171813]"
        >
          <X className="h-6 w-6" />
        </button>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={fileUrl(photos[current].url)}
          alt={photos[current].alt ?? ""}
          className="aspect-[4/3] w-full min-w-0 object-cover @2xl/page:aspect-auto @2xl/page:min-h-0 @2xl/page:w-auto @2xl/page:flex-1"
        />

        <div className="flex gap-2 @2xl/page:grid @2xl/page:w-[420px] @2xl/page:shrink-0 @2xl/page:grid-cols-2 @2xl/page:content-start @2xl/page:gap-4 @2xl/page:overflow-y-auto">
          {photos.map((photo, i) => (
            <button
              key={`${photo.url}-${i}`}
              type="button"
              onClick={() => setCurrent(i)}
              aria-label={`Photo ${i + 1}`}
              className={`block aspect-[4/3] min-w-0 flex-1 border-2 @2xl/page:flex-none ${
                i === current ? "border-[#ffaf00]" : "border-transparent"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={fileUrl(photo.url)}
                alt=""
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Gallery({ photos }: { photos: FileRef[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const shown = photos.filter((p) => p?.url);
  const extra = shown.length - 5;

  const tile = (i: number, cls: string) => (
    <button
      key={i}
      type="button"
      onClick={() => shown[i] && setOpen(i)}
      disabled={!shown[i]}
      aria-label={`Open photo ${i + 1}`}
      className={`relative block overflow-hidden bg-black/10 ${cls}`}
    >
      {shown[i] && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={fileUrl(shown[i].url)}
          alt={shown[i].alt ?? ""}
          className="h-full w-full object-cover"
        />
      )}
    </button>
  );

  return (
    <>
      {/* Phones: one main photo, then three across, the last one the rest. */}
      <div className="grid gap-2 @2xl/page:hidden">
        {tile(0, "h-[320px] w-full")}
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((i) => (
            <span key={i} className="relative block">
              {tile(i, "h-[100px] w-full")}
              {i === 3 && shown.length > 4 && (
                <button
                  type="button"
                  onClick={() => setOpen(3)}
                  className="absolute inset-0 flex items-center justify-center bg-black/50 text-lg font-semibold text-white"
                >
                  +{shown.length - 3}
                </button>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* Desktop: a large photo and a two-by-two beside it. */}
      <div className="hidden gap-4 @2xl/page:grid @2xl/page:grid-cols-2">
        {tile(0, "h-[646px] w-full")}
        <div className="relative grid grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => tile(i, "h-[315px] w-full"))}
          {shown.length > 1 && (
            <button
              type="button"
              onClick={() => setOpen(0)}
              className="absolute bottom-4 right-4 rounded-full bg-black/50 px-4 py-2 text-sm font-semibold text-white backdrop-blur"
            >
              {extra > 0 ? `+${extra}` : "Gallery"}
            </button>
          )}
        </div>
      </div>

      {open !== null && shown.length > 0 && (
        <Lightbox photos={shown} start={open} onClose={() => setOpen(null)} />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Summary: gallery, name, facts, price                                  */
/* ------------------------------------------------------------------ */

const Fact = ({ label, value }: { label: string; value?: React.ReactNode }) => (
  <div className="border-[0.5px] border-black/30 p-4 @2xl/page:p-5">
    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6f6b62]">
      {label}
    </p>
    <p className="mt-1 text-base font-medium leading-[22px] text-[#171813]">
      {value || "—"}
    </p>
  </div>
);

export function HomeSummaryView({
  house,
  priceNote,
  offerForm,
  showPrint,
  showContact,
  contact,
}: {
  house: House | null;
  priceNote?: string;
  offerForm?: Link;
  showPrint?: boolean;
  showContact?: boolean;
  contact?: Link;
}) {
  const photos = house?.gallery?.length
    ? house.gallery
    : house?.thumbnail
      ? [house.thumbnail]
      : [];
  const tags = tagsOf(house);
  const note = priceNote || (house?.priceNote ? localText(house.priceNote) : "");
  const specs = house?.specs ?? {};

  return (
    <section
      className="px-4 py-6 @2xl/page:px-5 @2xl/page:py-5"
      style={{ background: CREAM, color: INK }}
    >
      <Gallery photos={photos} />

      <div className="mt-4 grid gap-4 @2xl/page:mt-4 @2xl/page:grid-cols-[1.45fr_1fr]">
        <div className="bg-white px-4 py-6 @2xl/page:px-10 @2xl/page:py-[60px]">
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-black/10 bg-[#ffb81c]/10 px-[18px] py-[10px] text-xs font-semibold"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
          <h1 className="mt-5 text-[34px] font-extrabold leading-[38px] tracking-tight @2xl/page:text-[58px] @2xl/page:leading-[70px]">
            {house ? localText(house.title) : "Listing name"}
          </h1>
          {house?.excerpt && localText(house.excerpt) && (
            <p className="mt-3 text-base leading-6 text-[#171813]/80">
              {plain(localText(house.excerpt))}
            </p>
          )}
          {where(house) && (
            <p className="mt-5 flex items-center gap-2 border-y border-black/10 py-4 text-sm font-medium">
              <MapPin className="h-6 w-6 shrink-0" />
              {where(house)}
            </p>
          )}

          <div className="mt-5 grid grid-cols-2 @2xl/page:grid-cols-3">
            <Fact label="Status" value={house && (
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#3f9a5b]" />
                {STATUS[house.houseStatus] ?? house.houseStatus}
              </span>
            )} />
            <Fact label="Ref #" value={refOf(house)} />
            <Fact label="Region" value={house?.region} />
            <Fact label="Local office" value={house?.localOffice} />
            <Fact label="Style" value={specs.style} />
            <Fact
              label="Square footage"
              value={house?.squareFeet ? `${house.squareFeet.toLocaleString("en-CA")} sq ft` : ""}
            />
            <Fact label="Bedrooms" value={house?.bedrooms} />
            <Fact label="Bathrooms" value={house?.bathrooms} />
            <Fact label="Built" value={house?.yearBuilt} />
          </div>
        </div>

        <div className="bg-white px-4 py-6 @2xl/page:px-10 @2xl/page:py-[60px]">
          <p
            className="text-xs font-semibold uppercase tracking-[0.18em]"
            style={{ color: MUTED }}
          >
            Asking Price
          </p>
          <p className="mt-2 text-[40px] font-extrabold leading-[1.1] @2xl/page:text-[58px]">
            {house ? formatMoney(house.price, house.currency) : "$—"}{" "}
            <span className="text-base font-semibold" style={{ color: MUTED }}>
              {house?.currency || "CAD"}
            </span>
          </p>
          {note && (
            <p className="mt-4 bg-[#ffaf00]/10 p-4 text-sm leading-5" style={{ color: MUTED }}>
              {note}
            </p>
          )}
          <div className="mt-6 grid gap-3">
            <Button link={offerForm} tone="amber" />
            {showPrint !== false && (
              <button
                type="button"
                onClick={() => window.print()}
                className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#171813] text-[15px] font-semibold text-white @2xl/page:h-14"
              >
                <Printer className="h-5 w-5" /> Print Listing
              </button>
            )}
          </div>
          {showContact !== false && (
            <p className="mt-6 border-t border-black/10 pt-4 text-center text-xl" style={{ color: MUTED }}>
              {contact?.href ? <a href={contact.href}>{contact.label || "Contact Us"}</a> : contact?.label || "Contact Us"}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Video                                                                */
/* ------------------------------------------------------------------ */

/** A watch-page address turned into the one a frame may show. */
const embedUrl = (url: string): string => {
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return "";
};

export function HomeVideoView({
  house,
  heading,
  hideWhenEmpty,
}: {
  house: House | null;
  heading?: string;
  hideWhenEmpty?: boolean;
}) {
  const url = house?.videoUrl ?? "";
  if (hideWhenEmpty !== false && house && !url) return null;
  const embed = url ? embedUrl(url) : "";

  return (
    <section className="px-4 pb-6 @2xl/page:px-5 @2xl/page:pb-5" style={{ background: CREAM }}>
      <div className="flex h-[260px] items-center justify-center overflow-hidden bg-[#d9d9d9] @2xl/page:h-[600px]">
        {embed ? (
          <iframe
            src={embed}
            title={heading || "House video"}
            className="h-full w-full"
            allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        ) : url ? (
          <video src={fileUrl(url)} controls className="h-full w-full object-cover" />
        ) : (
          <span className="text-2xl font-semibold uppercase tracking-wide text-black/60">
            {heading || "House Video"}
          </span>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* About the home                                                       */
/* ------------------------------------------------------------------ */

export function HomeAboutView({
  house,
  eyebrow,
  heading,
  floorNote,
}: {
  house: House | null;
  eyebrow?: string;
  heading?: string;
  floorNote?: string;
}) {
  const specs = house?.specs ?? {};
  const body = house?.description ? localText(house.description) : "";
  const photo = house?.gallery?.[1] ?? house?.gallery?.[0] ?? house?.thumbnail;
  const ref = refOf(house);

  return (
    <section className="grid @2xl/page:grid-cols-[718px_1fr]" style={{ background: CREAM, color: INK }}>
      <div className="bg-white px-4 py-8 @2xl/page:px-10 @2xl/page:py-[60px]">
        <p className="text-xs font-bold uppercase tracking-[0.2em]" style={{ color: AMBER }}>
          {eyebrow || "The Home"}
        </p>
        <h2 className="mt-2 text-[34px] font-extrabold leading-[38px] tracking-tight @2xl/page:text-[58px] @2xl/page:leading-[64px]">
          {heading || "About the Home"}
        </h2>
        {body ? (
          <div
            className="mt-4 text-base leading-[22px] text-[#171813]/80 [&_p+p]:mt-3 [&_a]:underline"
            dangerouslySetInnerHTML={{ __html: body }}
          />
        ) : (
          <p className="mt-4 text-base text-black/40">
            The description written on the listing.
          </p>
        )}

        <div className="mt-6 flex items-center justify-between">
          <h3 className="text-lg font-bold">Listing Details</h3>
          {ref && (
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: MUTED }}>
              Ref {ref}
            </span>
          )}
        </div>
        <div className="mt-3 grid grid-cols-2 @2xl/page:grid-cols-3">
          <Fact label="Dimensions" value={specs.dimensions} />
          <Fact label="Style" value={specs.style} />
          <Fact label="Bedrooms" value={house?.bedrooms} />
          <Fact label="Heat type" value={specs.heatType} />
          <Fact label="Roof" value={specs.roof} />
          <Fact label="Exterior" value={specs.exterior} />
          <Fact label="Bathrooms" value={house?.bathrooms} />
          <Fact label="Floors" value={specs.floors} />
          <Fact label="Windows" value={specs.windows} />
        </div>

        {floorNote && (
          <p className="mt-4 flex items-center gap-4 bg-[#181818] p-4 text-sm leading-5 text-white">
            <svg viewBox="0 0 46 46" className="h-[46px] w-[46px] shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <rect x="5" y="5" width="36" height="36" />
              <path d="M5 20h16V5M21 41V28h20M30 28V20" />
            </svg>
            {floorNote}
          </p>
        )}
      </div>

      <div className="min-h-[320px] bg-black/10 @2xl/page:min-h-full">
        {photo?.url && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={fileUrl(photo.url)} alt="" className="h-full min-h-[320px] w-full object-cover" />
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Location                                                             */
/* ------------------------------------------------------------------ */

export function HomeLocationView({
  house,
  eyebrow,
  heading,
  directionsLabel,
  showMap,
}: {
  house: House | null;
  eyebrow?: string;
  heading?: string;
  directionsLabel?: string;
  showMap?: boolean;
}) {
  const loc = house?.currentLocation;
  const place = [loc?.line1, loc?.city, loc?.province, loc?.country]
    .filter(Boolean)
    .join(", ");
  const query =
    loc?.lat != null && loc?.lng != null ? `${loc.lat},${loc.lng}` : place;

  return (
    <section className="px-4 py-10 @2xl/page:px-5 @2xl/page:py-[60px]" style={{ background: CREAM, color: INK }}>
      <div className="flex flex-col gap-4 @2xl/page:flex-row @2xl/page:items-end @2xl/page:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em]" style={{ color: AMBER }}>
            {eyebrow || "Where it stands"}
          </p>
          <h2 className="mt-2 text-[40px] font-extrabold leading-[44px] tracking-tight @2xl/page:text-[68px] @2xl/page:leading-[72px]">
            {heading || "Home Location"}
          </h2>
        </div>
        {query && (
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-12 w-fit items-center rounded-full px-6 text-sm font-semibold"
            style={{ background: GOLD }}
          >
            {directionsLabel || "Get Directions"}
          </a>
        )}
      </div>

      {place && (
        <p className="mt-4 flex items-center gap-2 text-sm font-medium">
          <MapPin className="h-5 w-5" /> {place}
        </p>
      )}

      {showMap !== false && (
        <div className="mt-6 h-[320px] overflow-hidden bg-[#e8eef3] @2xl/page:h-[528px]">
          {query ? (
            <iframe
              title="Map"
              loading="lazy"
              className="h-full w-full border-0"
              src={`https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=11&output=embed`}
            />
          ) : (
            <span className="flex h-full items-center justify-center text-sm text-black/40">
              No location on this listing
            </span>
          )}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Closing band                                                         */
/* ------------------------------------------------------------------ */

export function HomeCtaView({
  eyebrow,
  heading,
  body,
  primary,
  secondary,
  photo,
}: {
  eyebrow?: string;
  heading?: string;
  body?: string;
  primary?: Link;
  secondary?: Link;
  photo?: FileRef | null;
}) {
  const btn = (l: Link | undefined, dark: boolean) => {
    if (!l?.label) return null;
    const cls = `inline-flex h-12 items-center justify-center rounded-full px-6 text-sm font-semibold ${
      dark ? "bg-[#171813] text-white" : "border border-[#171813] text-[#171813]"
    }`;
    return l.href ? (
      <a href={l.href} className={cls}>
        {l.label}
      </a>
    ) : (
      <span className={cls}>{l.label}</span>
    );
  };

  return (
    <section className="grid @2xl/page:grid-cols-2" style={{ background: CREAM }}>
      <div className="h-[260px] bg-black/10 @2xl/page:h-[528px]">
        {photo?.url && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={fileUrl(photo.url)} alt={photo.alt ?? ""} className="h-full w-full object-cover" />
        )}
      </div>
      <div className="flex flex-col justify-center gap-4 px-4 py-8 @2xl/page:px-[60px] @2xl/page:py-10" style={{ background: GOLD, color: INK }}>
        {eyebrow && <p className="text-xs font-bold uppercase tracking-[0.2em]">{eyebrow}</p>}
        <h2 className="whitespace-pre-line text-[34px] font-extrabold leading-[38px] tracking-tight @2xl/page:text-[68px] @2xl/page:leading-[70px]">
          {heading}
        </h2>
        {body && <p className="text-base leading-6">{body}</p>}
        <div className="flex flex-wrap gap-3 pt-2">
          {btn(primary, true)}
          {btn(secondary, false)}
        </div>
      </div>
    </section>
  );
}
